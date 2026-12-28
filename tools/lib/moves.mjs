// Does water move the way it did? Compares random floods of two versions (flood.mjs) by what can be measured.
// Single runs differ, so a gap only counts when it is far beyond what chance does between runs of one version.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { ROOT, run } from './util.mjs';
import { step } from './metrics.mjs';

export const RUNS = 8;
// Measured on 24 runs of every room, dealt out at random into two halves of 8: in 400 such checks of all rooms, no gap
// above 3 % was more than 5.6 times its noise, and one check in twenty reached 4.
const NOISE = 6, LEAST = 0.03;
const tool = path.join(ROOT, 'tools/lib/flood.mjs');
const stamp = createHash('sha1').update(fs.readFileSync(tool)).digest('hex').slice(0, 10);

// keep: this version does not change any more, so once is enough.
export const floods = (dir, room, runs, { keep = false } = {}) => step('floods', async (s) => {
  const file = path.join(dir, `floods-${stamp}-${runs}`, `${room}.json`);
  s.cached = keep && fs.existsSync(file);
  if (s.cached) return JSON.parse(fs.readFileSync(file, 'utf8'));
  const { code, text } = await run(process.execPath, [tool, room, dir, String(runs)], { timeout: 400000 });
  let found; try { found = JSON.parse(text.trim().split('\n').at(-1)); } catch { throw new Error(`the random floods stopped (code ${code}): ${text.trim().slice(0, 400)}`); }
  if (keep) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(found)); }
  return found;
}, room, { version: keep ? 'base' : 'now', runs });

const mean = (a) => a.reduce((p, q) => p + q, 0) / a.length;
const spread = (a) => { const m = mean(a); return a.reduce((p, q) => p + (q - m) ** 2, 0) / (a.length - 1); };

// far: what differs too much, in words. closest: what came nearest to that.
export function gaps(was, now) {
  const far = []; let most = 0, closest = 'no gap';
  for (const k of new Set([...was, ...now].flatMap(Object.keys))) {
    const [a, b] = [was, now].map((rows) => rows.map((r) => r[k]).filter(Number.isFinite));
    if (Math.min(a.length, b.length) < 4) { if (Math.abs(a.length - b.length) > 4) far.push(`${k} can be measured in ${b.length} runs, before in ${a.length}`); continue; }
    const p = mean(a), q = mean(b), gap = Math.abs(q - p), noise = Math.sqrt(spread(a) / a.length + spread(b) / b.length);
    const times = gap / Math.max(noise, 1e-9), part = gap / Math.max(Math.abs(p), 1e-9), text = `${k} ${p.toPrecision(3)} -> ${q.toPrecision(3)}`;
    if (part < LEAST) continue;
    if (times > NOISE) far.push(text); if (times > most) { most = times; closest = `${text}, ${times.toFixed(1)} times the noise, ${NOISE} are too many`; }
  }
  return { far, closest };
}
