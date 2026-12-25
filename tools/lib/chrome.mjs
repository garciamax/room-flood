// A headless Chrome on a built copy of the game, driven over its debugging port. No dependencies.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

export const CHROME = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && fs.existsSync(p));
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', json: 'application/json', gltf: 'model/gltf+json', wasm: 'application/wasm' };
// However a tool ends, its browsers end with it.
const running = new Map(), stopAll = () => { for (const [c, profile] of running) { c.kill('SIGKILL'); try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* the system clears it */ } } running.clear(); };
process.on('exit', stopAll); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGALRM']) process.on(s, () => process.exit(130));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Serves a folder, remembering how much was sent and what was missing.
export async function serve(dir) {
  const stats = { bytes: 0, missing: [] };
  const server = http.createServer((q, r) => {
    const name = decodeURIComponent(new URL(q.url, 'http://x').pathname), file = path.join(dir, name.endsWith('/') ? `${name}index.html` : name);
    if (!file.startsWith(dir) || !fs.existsSync(file)) { stats.missing.push(name); r.writeHead(404).end(); return; }
    const body = fs.readFileSync(file); stats.bytes += body.length;
    r.writeHead(200, { 'content-type': TYPES[path.extname(file).slice(1)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${server.address().port}/`, stats, close: () => { server.closeAllConnections(); server.close(); } };
}

export async function openPage(url, { width = 800, height = 500, mobile = false, inject = '', limit = 90000 } = {}) {
  if (!CHROME) throw new Error('Google Chrome was not found. Set CHROME to its path.');
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'room-flood-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), '--enable-gpu', '--no-first-run', '--mute-audio', 'about:blank'], { stdio: 'ignore' }); running.set(chrome, profile);
  const errors = [], waiting = new Map(); let id = 0, ws, closed = false;
  const close = async () => {
    if (closed) return; closed = true; clearTimeout(timer); for (const w of waiting.values()) w({ error: { message: 'the browser was closed' } }); ws?.close();
    const gone = new Promise((r) => chrome.once('exit', r)); chrome.kill('SIGKILL'); await Promise.race([gone, sleep(2000)]);
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { /* the system clears it */ } running.delete(chrome);
  };
  const timer = setTimeout(() => { errors.push(`gave up after ${limit / 1000} s`); close(); }, limit);
  try {
    let port, tab;
    for (let i = 0; i < 150 && !port; i++) { await sleep(100); try { port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { /* not up yet */ } }
    for (let i = 0; i < 50 && !tab; i++) { try { tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch { /* not up yet */ } if (!tab) await sleep(100); }
    if (!tab) throw new Error('Chrome did not start');
    ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r, x) => { ws.onopen = r; ws.onerror = x; });
    ws.onmessage = (m) => {
      const d = JSON.parse(m.data);
      if (d.id) { waiting.get(d.id)?.(d); waiting.delete(d.id); }
      else if (d.method === 'Runtime.exceptionThrown') errors.push(`exception: ${(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text).slice(0, 400)}`);
      else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(`console: ${d.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 400)}`);
      else if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error' && d.params.entry.source !== 'network') errors.push(`browser: ${d.params.entry.text.slice(0, 400)}`);
    };
    ws.onclose = () => { if (!closed) { errors.push('the browser or its tab crashed'); close(); } };
    const send = (method, params = {}) => new Promise((r) => { if (closed) return r({ error: { message: 'the browser was closed' } }); waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const evaluate = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.error) throw new Error(errors.at(-1) ?? r.error.message);
      if (r.result.exceptionDetails) throw new Error((r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text).slice(0, 400));
      return r.result.result.value;
    };
    const resize = (w, h, m = mobile) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: m });
    const touchable = () => send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await send('Runtime.enable'); await send('Page.enable'); await send('Log.enable'); await resize(width, height);
    if (mobile) await touchable();
    if (inject) await send('Page.addScriptToEvaluateOnNewDocument', { source: inject });
    await send('Page.navigate', { url });
    const until = async (test, ms = 30000) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) if (await evaluate(test).catch((e) => { if (closed) throw e; })) return true; return false; };
    const screenshot = async () => Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64');
    const reload = () => send('Page.reload');
    // A finger: down at the first point, along the others, up at the last.
    const finger = async (points, ms = 30) => {
      const at = ([x, y]) => [{ x, y }]; await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(points[0]) });
      for (const p of points.slice(1)) { await sleep(ms); await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(p) }); }
      return () => send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    return { evaluate, until, resize, screenshot, reload, touchable, finger, errors, close };
  } catch (e) { await close(); throw e; }
}
