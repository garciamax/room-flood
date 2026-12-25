// Small things every tool needs.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const OUT = path.join(ROOT, '.check');                      // pictures and the report, emptied at every run
// Builds and earlier versions. Not under node_modules: Vite leaves import(`./rooms/${id}/build.js`) alone there.
const mark = createHash('sha1').update(ROOT).digest('hex').slice(0, 8);
export const CACHE = path.join(fs.realpathSync(os.tmpdir()), 'room-flood', mark);
export const { LAYOUTS, layoutOf } = await import(path.join(ROOT, 'src/layouts.js'));
export const ROOMS = Object.keys(LAYOUTS);
export const { PROPS } = await import(path.join(ROOT, 'src/props.js')).catch((e) => {
  console.log(`FAIL  props\n      - src/props.js or a file in src/props cannot be read: ${e.message}`);
  console.log('      - They have to work without the page: what a prop needs from it comes in through K, see src/kit.js');
  process.exit(1);
});

// Collects what one job found. `check` records a pass or a failure, `note` is only information.
export class Findings {
  constructor(job) { this.job = job; this.passed = 0; this.fails = []; this.notes = {}; }
  check(ok, message) { if (ok) this.passed++; else this.fails.push(message); return ok; }
  note(key, value) { this.notes[key] = value; }
}

export const round = (v, n = 2) => Number(v.toFixed(n));

// Runs jobs side by side, at most `width` at once, and returns their results in order.
export async function pool(jobs, width) {
  const out = []; let next = 0;
  await Promise.all(Array.from({ length: Math.min(width, jobs.length) }, async () => { while (next < jobs.length) { const i = next++; out[i] = await jobs[i](); } }));
  return out;
}

export const run = (cmd, args, { cwd = ROOT, timeout = 120000 } = {}) => new Promise((resolve) => {
  const p = spawn(cmd, args, { cwd, timeout }); let text = '';
  p.stdout.on('data', (d) => { text += d; }); p.stderr.on('data', (d) => { text += d; });
  p.on('error', (e) => resolve({ code: 1, text: e.message })); p.on('close', (code) => resolve({ code: code ?? 1, text }));
});

export const pickRooms = (names) => {
  const bad = names.filter((n) => !ROOMS.includes(n));
  if (bad.length) { console.error(`Unknown room: ${bad.join(', ')}. Rooms: ${ROOMS.join(', ')}`); process.exit(2); }
  return names.length ? names : ROOMS;
};
