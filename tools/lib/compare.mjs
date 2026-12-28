// Compares pictures in the browser and lays them out on one sheet.
//   strict: against the live version. Both draw the same moments (T.freeze and T.thaw in inpage.js), so hardly any
//           pixel may differ. Whether things still move the same is not for pictures to say: see moves.mjs.
//   drift:  against the pictures the user approved. Shrunk first and with more room, so it survives another
//           graphics chip, but small changes that each pass the strict test still add up to a failure.
import fs from 'node:fs';
import path from 'node:path';
import { OUT, ROOT } from './util.mjs';
import { serve, openPage } from './chrome.mjs';
import { step } from './metrics.mjs';

export const APPROVED = path.join(ROOT, 'tools/approved');
export const STRICT = 0.1;                                        // percent of pixels that may differ by more than 2 of 255 steps in some colour
// Percent of full brightness. mean: pixel by pixel. patch: the same in the worst of 10 x 10 patches. tone: the average colour.
// Measured by changing only the random seed: dry mean up to 1.3 and patch 12.4 (spray in the mine), wet tone 4.9. A shared change of
// 5 % in brightness gives a dry tone of 1.5. Waves never fall the same way twice once anything changes, so pictures with water are
// only held to their colour.
export const DRIFT = { dry: { mean: 1.5, patch: 13, tone: 1.5 }, wet: { tone: 5.5 } };
const WET = ['flood', 'full', 'under'];
export const drifted = (view, q) => Object.entries(DRIFT[WET.includes(view) ? 'wet' : 'dry']).filter(([k, limit]) => q[k] > limit).map(([k]) => `${k} ${q[k].toFixed(1)}`);

const PAGE = `
  const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
  const pixels = (i, w, h) => { const c = new OffscreenCanvas(w, h), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; };
  window.strict = async (a, b) => { const [p, q] = await Promise.all([load(a), load(b)]); if (p.width !== q.width || p.height !== q.height) return 100; const x = pixels(p, p.width, p.height), y = pixels(q, p.width, p.height); let n = 0; for (let i = 0; i < x.length; i += 4) if (Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2])) > 2) n++; return (n / (x.length / 4)) * 100; };
  window.drift = async (a, b) => { const [p, q] = await Promise.all([load(a), load(b)]), W = 160, H = 100, x = pixels(p, W, H), y = pixels(q, W, H), cell = new Float64Array(100), tone = [0, 0, 0]; let sum = 0;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const o = (j * W + i) * 4, d = (Math.abs(x[o] - y[o]) + Math.abs(x[o + 1] - y[o + 1]) + Math.abs(x[o + 2] - y[o + 2])) / 7.65; sum += d; for (let k = 0; k < 3; k++) tone[k] += (x[o + k] - y[o + k]) / 2.55; cell[((j / 10) | 0) * 10 + ((i / 16) | 0)] += d / 160; } return { mean: sum / (W * H), patch: Math.max(...cell), tone: Math.max(...tone.map(Math.abs)) / (W * H) }; };
  window.small = async (a) => { const i = await load(a), c = document.createElement('canvas'); c.width = 400; c.height = 250; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, 400, 250); return c.toDataURL('image/webp', 0.85); };
  window.sheet = async (rows, w, h) => { const cols = Math.max(...rows.map((r) => r.length)), c = document.createElement('canvas'); c.width = cols * w; c.height = rows.length * (h + 18); const g = c.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height); g.font = '13px sans-serif'; g.fillStyle = '#fff';
    for (const [j, row] of rows.entries()) for (const [i, [text, src]] of row.entries()) { const m = src && await load(src).catch(() => null); if (m) { const k = Math.min(w / m.width, h / m.height); g.drawImage(m, i * w + (w - m.width * k) / 2, j * (h + 18) + 18, m.width * k, m.height * k); } g.fillText(m ? text : text + ': MISSING', i * w + 4, j * (h + 18) + 13); } return c.toDataURL('image/png'); };`;

// A page that can see everything in .check and the approved pictures (copied to .check/approved).
export const desk = () => step('open desk', async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'desk.html'), '<!doctype html><title>desk</title>'); if (fs.existsSync(APPROVED)) fs.cpSync(APPROVED, path.join(OUT, 'approved'), { recursive: true });
  const server = await serve(OUT), page = await openPage(`${server.url}desk.html`, { inject: PAGE }); await page.until(`document.title === 'desk'`);
  const call = (f, ...a) => page.evaluate(`${f}(${a.map((v) => JSON.stringify(v)).join(',')})`), has = (f) => fs.existsSync(path.join(OUT, f));
  return {
    strict: (a, b) => call('strict', a, b), drift: (a, b) => call('drift', a, b), has,
    small: async (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, Buffer.from((await call('small', from)).split(',')[1], 'base64')); },
    sheet: (file, rows, w = 400, h = 250) => step('sheet', async () => { fs.writeFileSync(path.join(OUT, file), Buffer.from((await call('sheet', rows, w, h)).split(',')[1], 'base64')); }, file),
    close: async () => { await page.close(); server.close(); fs.rmSync(path.join(OUT, 'desk.html'), { force: true }); },
  };
});
