// Measures every run of every tool: how long it took, each step in it, and how it ended.
// One JSON file per run in .metrics of the main checkout, shared by all worktrees. README.md says what is in one.
// Whatever package.json starts as `node tools/<name>.mjs` is recorded by itself, as soon as it imports lib/util.mjs.
// A run is saved when its process ends, also after a failure or Ctrl-C. Measuring never makes a tool fail.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AsyncLocalStorage } from 'node:async_hooks';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const VERSION = 1, ms = (v) => Math.round(v * 10) / 10, now = () => performance.now();
const git = (...a) => {
  try {
    return execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch { return null; }
};

export function metricsDir() {
  if (process.env.METRICS_DIR) return path.resolve(ROOT, process.env.METRICS_DIR);
  const common = git('rev-parse', '--git-common-dir');
  return path.join(common ? path.dirname(path.resolve(ROOT, common)) : ROOT, '.metrics');
}
// One step to a line. The folder hides itself from git: npm run ship wants a clean tree.
export function saveRun(record) {
  const dir = metricsDir(), { steps, ...head } = record; fs.mkdirSync(dir, { recursive: true });
  const ignore = path.join(dir, '.gitignore'); if (!fs.existsSync(ignore)) fs.writeFileSync(ignore, '*\n');
  const lines = steps.map((s) => `  ${JSON.stringify(s)}`).join(',\n');
  const text = `${JSON.stringify(head, null, 1).slice(0, -2)},\n "steps": [\n${lines}\n ]\n}\n`;
  // Under another name first, so that nobody reads half a file.
  const file = path.join(dir, `${record.id}.json`), part = `${file}.part`;
  fs.writeFileSync(part, text); fs.renameSync(part, file);
}

const within = new AsyncLocalStorage(), steps = [], open = new Set(), told = {};
const tool = path.basename(process.argv[1] ?? '', '.mjs');
const recording = (() => {
  try {
    const { scripts } = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    return scripts[tool] === `node tools/${tool}.mjs`;
  } catch { return false; }
})();

// Facts about the whole run, beside those that every run has.
export const tell = (facts) => { Object.assign(told, facts); };

// What a job found, if it is Findings or looks like it.
export function outcome(s, found) {
  if (typeof found?.error === 'string') { s.ok = false; s.error = found.error.slice(0, 300); }
  if (!Array.isArray(found?.fails)) return;
  s.ok = !found.fails.length; s.passed = found.passed; s.failed = found.fails.length;
  if (found.fails.length && !s.error) s.error = String(found.fails[0]).slice(0, 300);
}

// Runs fn and returns what it returns. name: what kind of step. of: which room, prop, picture... more: other facts.
// Steps started inside fn know that it is their parent. fn gets the step and can add to it: s.cached = true.
export function step(name, fn, of, more) {
  if (!recording) return fn({});
  const s = { id: steps.length + 1, parent: within.getStore()?.id ?? null, name, of, at: ms(now()), ms: null, ok: true, ...more };
  steps.push(s); open.add(s); const t0 = now();
  const end = () => { s.ms = ms(now() - t0); open.delete(s); };
  const fail = (e) => { s.ok = false; s.error = String(e?.message ?? e).slice(0, 300); end(); };
  const done = (v) => { outcome(s, v); end(); return v; };
  return within.run(s, () => {
    let v; try { v = fn(s); } catch (e) { fail(e); throw e; }
    if (typeof v?.then !== 'function') return done(v);
    return v.then(done, (e) => { fail(e); throw e; });
  });
}

if (recording) {
  const started = new Date(performance.timeOrigin), id = `${started.toISOString().replace(/[:.]/g, '-')}-${tool}-${process.pid}`;
  const dirty = git('status', '--porcelain'), record = {
    version: VERSION, id, tool, args: process.argv.slice(2), parent: process.env.METRICS_PARENT ?? null,
    started: started.toISOString(), ms: null, code: null, ok: null,
    commit: git('rev-parse', 'HEAD'), branch: git('rev-parse', '--abbrev-ref', 'HEAD'), dirty: dirty === null ? null : !!dirty,
    checkout: path.basename(ROOT), ci: !!process.env.CI,
    machine: { system: `${os.platform()} ${os.arch()}`, cpu: os.cpus()[0]?.model ?? null, cores: os.availableParallelism(), load: ms(os.loadavg()[0]), node: process.version },
  };
  process.env.METRICS_PARENT = id;                   // for tools that this one starts
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(130));
  process.on('exit', (code) => {
    // The process ended in the middle of these: how they would have gone nobody knows.
    for (const s of open) { s.ms = ms(now() - s.at); if (s.ok) s.ok = null; s.unfinished = true; }
    try { saveRun({ ...record, ms: ms(now()), code, ok: code === 0, ...told, steps }); } catch (e) { console.error(`The measurements of this run could not be saved: ${e.message}`); }
  });
}
