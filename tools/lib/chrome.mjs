// A shared headless Chrome on built copies of the game, driven over its debugging port. No dependencies.
// Each openPage gets its own isolated browser context and tab, avoiding dozens of cold browser launches.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { step } from './metrics.mjs';

export const CHROME = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && fs.existsSync(p));
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', json: 'application/json', gltf: 'model/gltf+json', wasm: 'application/wasm' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// One shared Chrome process per tool run; however a tool ends, its browser ends with it.
let shared = null;
const stopAll = () => {
  const b = shared; shared = null;
  if (!b) return;
  try { b.ws?.close(); } catch { /* ignore */ }
  try { b.chrome?.kill('SIGKILL'); } catch { /* ignore */ }
  try { if (b.profile) fs.rmSync(b.profile, { recursive: true, force: true }); } catch { /* the system clears it */ }
};
process.on('exit', stopAll); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGALRM']) process.on(s, () => process.exit(130));
export const closeBrowser = stopAll;

const CRASH = /browser or its tab crashed|non-101 status code|Chrome exited|Chrome did not open a tab|ECONNRESET|ECONNREFUSED|socket hang up/i;
export const isChromeCrash = (msg) => CRASH.test(String(msg ?? ''));
const isCrashResult = (r) => Array.isArray(r?.fails) && r.fails.some(isChromeCrash) && !r.fails.some((m) => /gave up after/i.test(m));

// Retries a browser job once when Chrome or its tab crashes, restarting Chrome if its socket wedged.
export async function retryBrowser(fn, onRetry = () => {}) {
  try {
    const r = await fn();
    if (!isCrashResult(r)) return r;
  } catch (e) {
    if (!isChromeCrash(e?.message)) throw e;
  }
  onRetry();
  await sleep(500);
  if (shared?.ready) {
    const b = await shared.ready.catch(() => null);
    const ok = b && !(await b.send('Browser.getVersion')).error;
    if (!ok) stopAll();
  }
  return fn();
}

async function getBrowser() {
  if (shared?.ready) return shared.ready;
  if (!CHROME) throw new Error('Google Chrome was not found. Set CHROME to its path.');
  const state = { chrome: null, profile: '', ws: null, ready: null }; shared = state;
  state.ready = step('start chrome', async () => {
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'room-flood-')); state.profile = profile;
    const chrome = spawn(CHROME, [
      '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
      ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), '--enable-gpu',
      '--no-first-run', '--mute-audio', '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank',
    ], { stdio: 'ignore' });
    state.chrome = chrome;
    chrome.once('exit', () => { if (shared === state) shared = null; });
    let port, browserPath;
    for (let i = 0; i < 150 && !port; i++) {
      await sleep(100);
      try { [port, browserPath] = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').trim().split('\n'); } catch { /* not up yet */ }
    }
    if (!port || !browserPath) { stopAll(); throw new Error('Chrome did not start'); }
    const ws = new WebSocket(`ws://127.0.0.1:${port}${browserPath}`), waiting = new Map(); let id = 0; state.ws = ws;
    await new Promise((r, x) => { ws.onopen = r; ws.onerror = x; });
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { waiting.get(d.id)?.(d); waiting.delete(d.id); } };
    ws.onclose = () => { for (const w of waiting.values()) w({ error: { message: 'Chrome exited' } }); waiting.clear(); if (shared === state) shared = null; };
    const send = (method, params = {}) => new Promise((r) => {
      if (ws.readyState !== 1) return r({ error: { message: 'Chrome exited' } });
      waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params }));
    });
    return { port, send };
  });
  try { return await state.ready; } catch (e) { if (shared === state) stopAll(); throw e; }
}

// Serves a folder, remembering how much was sent and what was missing.
export function chromeVersion() {
  try { return execFileSync(CHROME, ['--version'], { encoding: 'utf8' }); } catch { return ''; }
}

export async function serve(dir) {
  const stats = { bytes: 0, missing: [], served: new Set() };
  const server = http.createServer((q, r) => {
    const name = decodeURIComponent(new URL(q.url, 'http://x').pathname), file = path.join(dir, name.endsWith('/') ? `${name}index.html` : name);
    if (!file.startsWith(dir) || !fs.existsSync(file)) { stats.missing.push(name); r.writeHead(404).end(); return; }
    const body = fs.readFileSync(file); stats.bytes += body.length; stats.served.add(path.relative(dir, file));
    r.writeHead(200, { 'content-type': TYPES[path.extname(file).slice(1)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${server.address().port}/`, stats, close: () => { server.closeAllConnections(); server.close(); } };
}

export async function openPage(url, { width = 800, height = 500, mobile = false, inject = '', limit = 90000 } = {}) {
  const browser = await getBrowser();
  const ctx = await browser.send('Target.createBrowserContext');
  const browserContextId = ctx.result?.browserContextId;
  const created = await browser.send('Target.createTarget', { url: 'about:blank', ...(browserContextId ? { browserContextId } : {}) });
  const targetId = created.result?.targetId;
  if (!targetId) throw new Error(created.error?.message ?? 'Chrome did not open a tab');

  const errors = [], waiting = new Map(); let id = 0, ws, closed = false;
  const close = async () => {
    if (closed) return; closed = true; clearTimeout(timer);
    for (const w of waiting.values()) w({ error: { message: 'the browser was closed' } }); waiting.clear();
    try { ws?.close(); } catch { /* ignore */ }
    await browser.send('Target.closeTarget', { targetId }).catch(() => {});
    if (browserContextId) await browser.send('Target.disposeBrowserContext', { browserContextId }).catch(() => {});
  };
  const timer = setTimeout(() => { errors.push(`gave up after ${limit / 1000} s`); close(); }, limit);
  try {
    ws = new WebSocket(`ws://127.0.0.1:${browser.port}/devtools/page/${targetId}`);
    await new Promise((r, x) => { ws.onopen = r; ws.onerror = x; });
    ws.onmessage = (m) => {
      const d = JSON.parse(m.data);
      if (d.id) { waiting.get(d.id)?.(d); waiting.delete(d.id); }
      else if (d.method === 'Runtime.exceptionThrown') errors.push(`exception: ${(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text).slice(0, 400)}`);
      else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(`console: ${d.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 400)}`);
      else if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error' && d.params.entry.source !== 'network') errors.push(`browser: ${d.params.entry.text.slice(0, 400)}`);
    };
    ws.onclose = () => { if (!closed) { errors.push('the browser or its tab crashed'); close(); } };
    const send = (method, params = {}) => new Promise((r) => { if (closed || ws.readyState !== 1) return r({ error: { message: 'the browser was closed' } }); waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const evaluate = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.error) throw new Error(errors.at(-1) ?? r.error.message);
      if (r.result.exceptionDetails) throw new Error((r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text).slice(0, 400));
      return r.result.result.value;
    };
    const resize = (w, h, m = mobile) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: m });
    const touchable = () => send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await send('Runtime.enable'); await send('Page.enable'); await send('Log.enable'); await send('Network.enable');
    await send('Network.setCacheDisabled', { cacheDisabled: true });
    await resize(width, height);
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
    // A real click and a real key: only these may take the mouse.
    const click = async (x, y) => { for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); };
    const key = (code, way) => send('Input.dispatchKeyEvent', { type: way === 'down' ? 'rawKeyDown' : 'keyUp', code, key: code, windowsVirtualKeyCode: { Tab: 9 }[code] });
    return { click, key, evaluate, until, resize, screenshot, reload, touchable, finger, errors, close };
  } catch (e) { await close(); throw e; }
}
