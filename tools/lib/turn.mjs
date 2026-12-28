// One heavy check at a time across all worktrees of this repo, so parallel agents do not overload the machine.
// Waits its turn in a queue instead of failing, and clears a lock left behind by a killed process.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT } from './util.mjs';
import { step } from './metrics.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };

function lockPath() {
  const common = execFileSync('git', ['rev-parse', '--git-common-dir'], { cwd: ROOT, encoding: 'utf8' }).trim();
  return path.join(path.resolve(ROOT, common), 'room-flood-check.lock');
}

function readHolder(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}

function tryTake(file, info) {
  try {
    const fd = fs.openSync(file, 'wx');
    try { fs.writeSync(fd, JSON.stringify(info)); } finally { fs.closeSync(fd); }
    return true;
  } catch (e) {
    if (e.code !== 'EEXIST') throw e;
    return false;
  }
}

export async function waitTurn() {
  const file = lockPath();
  const info = { pid: process.pid, checkout: path.basename(ROOT), at: Date.now() };
  const release = () => {
    try { if (readHolder(file)?.pid === process.pid) fs.rmSync(file, { force: true }); } catch { /* gone */ }
  };
  const take = () => {
    if (tryTake(file, info)) { process.on('exit', release); return true; }
    const h = readHolder(file);
    if (h?.pid === process.pid) return true;
    const stale = h?.pid ? !alive(h.pid) : Date.now() - (fs.statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? 0) > 2000;
    if (stale) { try { fs.rmSync(file, { force: true }); } catch { /* raced */ } return tryTake(file, info) && (process.on('exit', release), true); }
    return false;
  };
  if (take()) return release;
  await step('wait for turn', async (s) => {
    let shown = null;
    while (!take()) {
      const h = readHolder(file);
      if (h?.pid && h.pid !== shown) {
        shown = h.pid; s.holder = `${h.checkout} (pid ${h.pid})`;
        console.log(`WAIT  another check is running in ${h.checkout} (pid ${h.pid}); waiting for a turn...`);
      }
      await sleep(1000);
    }
  });
  return release;
}
