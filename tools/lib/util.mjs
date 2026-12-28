// Small things every tool needs.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import './metrics.mjs';                                          // measures the tool that is running

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export let OUT = path.resolve(ROOT, process.env.CHECK_OUT || '.check');   // pictures and the report
export const setOut = (dir) => { OUT = path.resolve(ROOT, dir); };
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

export const run = (cmd, args, { cwd = ROOT, timeout = 120000, env = process.env } = {}) => new Promise((resolve) => {
  const p = spawn(cmd, args, { cwd, timeout, env }); let text = '';
  p.stdout.on('data', (d) => { text += d; }); p.stderr.on('data', (d) => { text += d; });
  p.on('error', (e) => resolve({ code: 1, text: e.message })); p.on('close', (code) => resolve({ code: code ?? 1, text }));
});

export const pickRooms = (names) => {
  const bad = names.filter((n) => !ROOMS.includes(n));
  if (bad.length) { console.error(`Unknown room: ${bad.join(', ')}. Rooms: ${ROOMS.join(', ')}`); process.exit(2); }
  return names.length ? names : ROOMS;
};

// Hash of game source and assets, so approve --allow knows nothing changed since the last check.
export function treeHash() {
  const h = createHash('sha1');
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (e.name.startsWith('.')) continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else { h.update(path.relative(ROOT, p)).update('\0').update(fs.readFileSync(p)).update('\0'); }
    }
  };
  walk(path.join(ROOT, 'src')); walk(path.join(ROOT, 'public/assets'));
  for (const f of ['index.html', 'tools/prop-sizes.json', 'tools/limits.json']) {
    const p = path.join(ROOT, f); if (fs.existsSync(p)) h.update(f).update('\0').update(fs.readFileSync(p)).update('\0');
  }
  return h.digest('hex').slice(0, 16);
}

// Prevents two checks in the same output folder from wiping each other's files or overloading the machine.
export function acquireLock(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, '.lock');
  if (fs.existsSync(file)) {
    const pid = Number(fs.readFileSync(file, 'utf8').trim());
    if (pid && pid !== process.pid) {
      let alive = false; try { process.kill(pid, 0); alive = true; } catch { /* gone */ }
      if (alive) { console.error(`FAIL  another check (pid ${pid}) is already using ${path.relative(ROOT, dir) || '.'}. Wait for it, or pass --out <dir>.`); process.exit(1); }
    }
  }
  fs.writeFileSync(file, String(process.pid));
  const drop = () => { try { if (fs.existsSync(file) && fs.readFileSync(file, 'utf8').trim() === String(process.pid)) fs.rmSync(file, { force: true }); } catch { /* ok */ } };
  process.on('exit', drop);
  return drop;
}
