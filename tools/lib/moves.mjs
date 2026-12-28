// Does water move the way it did? Compares random floods of two versions (flood.mjs) by what can be measured.
// Single runs differ, so a gap only counts when it is far beyond what chance does between runs of one version.
import path from 'node:path';
import { ROOT } from './util.mjs';
import { needs, reuse } from './reuse.mjs';
import { step } from './metrics.mjs';

export const RUNS = 8;
// Measured on 24 runs of every room, dealt out at random into two halves of 8: in 400 such checks of all rooms, no gap
// above 3 % was more than 5.6 times its noise, and one check in twenty reached 4.
const NOISE = 6, LEAST = 0.03;
const tool = 'tools/lib/flood.mjs';

const how = (dir, room, runs) => ({ kind: 'floods', args: [runs], tools: [tool], dir, room });
// Do both versions have the same of everything a flood depends on? Then they need not run.
export const alike = async (dir, room) => (await needs(how(dir, room, RUNS))).key === (await needs(how(ROOT, room, RUNS))).key;

// version: only for the measurements. After a release, what was "now" before it is the same as "base".
export const floods = (dir, room, runs, version = 'now') => step('floods', (s) => reuse(s, how(dir, room, runs), async (watch) => {
  const { code, text } = await watch.node([path.join(ROOT, tool), room, dir, String(runs)], { timeout: 400000 });
  try { return JSON.parse(text.trim().split('\n').at(-1)); } catch { throw new Error(`the random floods stopped (code ${code}): ${text.trim().slice(0, 400)}`); }
}), room, { version, runs });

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
