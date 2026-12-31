// The simulations have no chance and no clock in them: the same files give the same result. So a result is kept, and
// taken again as long as nothing it depends on has changed. Only good results are kept, never a failure.
// What a result depends on is worked out here from the imports. Of the parts that only fill a list, others do not count:
//   rooms     the layouts of other rooms
//   props     those that neither the room nor any code it runs names, and their sizes
//   liquids   in headless runs only the liquids poured (and the room's own) count; in the browser other names and order count too
// Every real run is watched (loads.mjs, or what the page asked for). One that reads a file not listed here is not kept,
// and the check fails: a wrong list cannot go unnoticed.
// Kept beside the git data, so all worktrees share them. npm run check -- --fresh takes none of them.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { ROOT, LAYOUTS, run } from './util.mjs';

const HERE = ['tools/lib/reuse.mjs', 'tools/lib/loads.mjs'], DAYS = 30;
const sha = (...parts) => { const h = createHash('sha1'); for (const p of parts) h.update(p).update('\0'); return h.digest('hex'); };
const store = () => {
  const common = execFileSync('git', ['rev-parse', '--git-common-dir'], { cwd: ROOT, encoding: 'utf8' }).trim();
  return process.env.REUSE_DIR ?? path.join(path.resolve(ROOT, common), 'room-flood-results');
};
let folder; const at = (key) => path.join(folder ??= store(), `${key}.json`);
const filesAt = (key) => path.join(folder ??= store(), key);

// wrong: what the check has to report. fresh: take nothing that was kept.
export const wrong = [], used = { again: 0, run: 0 };
let fresh = false; export const takeNothing = () => { fresh = true; };

const isFile = (f) => { try { return fs.statSync(f).isFile(); } catch { return false; } };
// The files a file names. Tools name those of the game from the project folder, or with src('game.js').
function named(dir, f, text) {
  const out = [];
  for (const [, call, name] of text.matchAll(/(\bsrc\()?['"`]([\w./-]+\.(?:js|mjs|json|css))['"`]/g)) {
    const to = name.startsWith('.') ? path.join(path.dirname(f), name)
      : call ? path.join('src', name) : name.startsWith('/') ? name.slice(1) : /^(src|tools)\//.test(name) ? name : null;
    if (to && !to.startsWith('..') && isFile(path.join(dir, to))) out.push(to);
  }
  return out;
}
const words = (text) => [...text.matchAll(/['"`]([\w-]+)['"`]/g)].map((m) => m[1]);
const strings = (v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);
const propOf = (f) => /^src\/props\/([^/]+)\.js$/.exec(f)?.[1];
const layoutOf = (f) => /^src\/rooms\/([^/]+)\/layout\.js$/.exec(f)?.[1];

// The lists without what does not count. Written in another way than now, they count whole.
const lines = (text, drop) => text.split('\n').filter((l) => !drop(l)).join('\n');
const imported = (l) => /^import (\w+) from '\.\/(?:rooms\/(\w+)\/layout|props\/(\w+))\.js';$/.exec(l);
const otherRooms = (text, room) => lines(text, (l) => {
  const id = imported(l)?.[1] ?? /^ {2}(\w+),$/.exec(l)?.[1]; return id && id !== room && id !== 'lab';
});
function otherProps(text, props) {
  const m = /export const PROPS = \{([\s\S]*?)\};/.exec(text), keys = m?.[1].split(/[,\s]+/).filter(Boolean);
  if (!keys?.every((k) => /^\w+$/.test(k))) return text;
  const rest = text.replace(m[0], `PROPS ${keys.filter((k) => props.has(k)).join()}`);
  return lines(rest, (l) => { const id = imported(l)?.[1]; return id && !props.has(id); });
}
async function otherLiquids(file, text, liquids, page) {
  const block = /export const LIQUIDS = \[[\s\S]*?\n\];/; if (!block.test(text)) return text;
  const { LIQUIDS } = await import(`file://${file}?${sha(text)}`);
  if (liquids === 'all') return text.replace(block, () => JSON.stringify(LIQUIDS));
  const kept = page
    ? LIQUIDS.map((l) => (liquids.includes(l.id) ? l : [l.id, l.name, l.swatch]))
    : LIQUIDS.filter((l) => liquids.includes(l.id));
  return text.replace(block, () => JSON.stringify(kept));
}

const seen = new Map();
function assetHash(f) {
  const { size, mtimeMs } = fs.statSync(f), was = seen.get(f); if (was?.size === size && was.mtimeMs === mtimeMs) return was.hash;
  const hash = sha(fs.readFileSync(f)); seen.set(f, { size, mtimeMs, hash }); return hash;
}

// kind and args: what is run. tools: with which files. dir: on which version of the game. room: where, or 'lab' with
// these props. liquids: which are poured. page: the whole game with its pictures, not only what moves.
export async function needs({ kind, args = [], tools, dir = ROOT, room, props = [], liquids = ['water'], page = null }) {
  const text = new Map(), has = new Set(['crate', ...props]), waiting = new Map(), todo = [], others = [];
  const all = new Set(fs.readdirSync(path.join(dir, 'src/props')).map((f) => f.slice(0, -3)));
  const want = (f, from) => {
    if (layoutOf(f) && layoutOf(f) !== room) { others.push(f); return; }
    const p = propOf(f); if (p && from === 'src/props.js' && !has.has(p)) { waiting.set(p, f); return; }
    todo.push([f, f.startsWith('tools/') ? ROOT : dir]);
  };
  const use = (names) => { for (const n of names) if (all.has(n)) { has.add(n); if (waiting.has(n)) { todo.push([waiting.get(n), dir]); waiting.delete(n); } } };
  const layouts = dir === ROOT ? LAYOUTS : (await import(path.join(dir, 'src/layouts.js'))).LAYOUTS;
  const ownLiq = layouts[room]?.LIQUID?.id;
  const usedLiquids = liquids === 'all' ? 'all' : [...new Set([...liquids, ...(ownLiq ? [ownLiq] : [])])];
  use(strings(layouts[room] ?? {}));
  for (const f of [...HERE, ...tools]) want(f);
  if (page) { for (const f of ['src/start.js', 'src/style.css', room === 'lab' ? 'src/lab/build.js' : `src/rooms/${room}/build.js`]) want(f); }
  while (todo.length) {
    const [f, from] = todo.pop(); if (text.has(f)) continue;
    const t = fs.readFileSync(path.join(from, f), 'utf8'); text.set(f, t);
    if (f.endsWith('.json') || HERE.includes(f)) continue;
    if (f !== 'src/props.js') use(words(t));
    for (const g of named(from, f, t)) want(g, f);
  }
  // Loaded along with the lists, but only for what does not count.
  const aside = new Set(); others.push(...waiting.values());
  while (others.length) {
    const f = others.pop(); if (text.has(f) || aside.has(f)) continue; aside.add(f);
    others.push(...named(dir, f, fs.readFileSync(path.join(dir, f), 'utf8')));
  }
  // Tools read the lists of the version they belong to, also when they run another one. What only fills those lists
  // (rooms and props that are newer, and what these import) does not count either. Whole paths, so that the same file
  // of the version that runs is still noticed.
  const ours = new Set();
  if (dir !== ROOT) {
    const lists = ['src/layouts.js', 'src/props.js'].flatMap((f) => named(ROOT, f, fs.readFileSync(path.join(ROOT, f), 'utf8')));
    const next = lists.filter((f) => layoutOf(f) || propOf(f));
    while (next.length) {
      const f = next.pop(), full = path.join(ROOT, f); if (ours.has(full)) continue; ours.add(full);
      next.push(...named(ROOT, f, fs.readFileSync(full, 'utf8')));
    }
  }
  const parts = [kind, JSON.stringify(args), process.version, process.arch, os.platform()];
  const whole = (f, from = ROOT) => parts.push(f, isFile(path.join(from, f)) ? fs.readFileSync(path.join(from, f)) : '');
  whole('package.json'); whole('package-lock.json');
  for (const f of [...text.keys()].sort()) {
    const t = text.get(f);
    parts.push(f, f === 'src/layouts.js' ? otherRooms(t, room) : f === 'src/props.js' ? otherProps(t, has)
      : f === 'src/liquids.js' ? await otherLiquids(path.join(dir, f), t, usedLiquids, page)
        : f === 'tools/prop-sizes.json' ? '' : t);
  }
  const own = path.join(dir, 'tools/prop-sizes.json'), sizes = JSON.parse(fs.readFileSync(isFile(own) ? own : path.join(ROOT, 'tools/prop-sizes.json'), 'utf8'));
  parts.push(JSON.stringify([...has].sort().map((p) => [p, sizes[p]])));
  const assets = new Set();
  if (page) {
    parts.push(page, os.release()); whole('index.html', dir); whole('vite.config.js', dir);
    const said = new Set([...text.values()].flatMap(words)), pub = path.join(dir, 'public/assets');
    for (const e of fs.readdirSync(pub, { withFileTypes: true })) {
      if (!e.isDirectory()) { assets.add(e.name); continue; }
      if (e.name !== 'rooms') for (const n of fs.readdirSync(path.join(pub, e.name))) if (said.has(n) || said.has(n.split('.')[0])) assets.add(path.join(e.name, n));
    }
    for (const a of [...assets].sort()) {
      const full = path.join(pub, a), list = isFile(full) ? [''] : fs.readdirSync(full, { recursive: true }).sort();
      for (const f of list) if (isFile(path.join(full, f))) parts.push(`${a}/${f}`, assetHash(path.join(full, f)));
    }
  }
  // Was this file expected? Either it is in the key, or it is known not to matter.
  const known = (full) => {
    if (ours.has(full)) return true;
    const f = [dir, ROOT].map((d) => path.relative(d, full)).find((r) => !r.startsWith('..')); if (!f) return false;
    if (f.startsWith('public/assets/')) {
      const a = f.slice(14); return a.startsWith('rooms/') || assets.has(a) || assets.has(a.split('/').slice(0, 2).join('/'));
    }
    return text.has(f) || aside.has(f) || ['package.json', 'tools/prop-sizes.json'].includes(f);
  };
  return { key: sha(...parts), known, files: [...text.keys()], props: has };
}

let tidy = false;
function keep(key, record, files) {
  const file = at(key), part = `${file}.${process.pid}`; fs.mkdirSync(folder, { recursive: true });
  if (files) {
    const names = files.list(record.result), dir = filesAt(key), tmp = `${dir}.${process.pid}`;
    fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
    for (const n of names) fs.copyFileSync(path.join(files.dir, n), path.join(tmp, n));
    fs.rmSync(dir, { recursive: true, force: true }); fs.renameSync(tmp, dir);
  }
  fs.writeFileSync(part, JSON.stringify(record)); fs.renameSync(part, file);
  if (tidy) return; tidy = true;
  for (const n of fs.readdirSync(folder)) {
    const f = path.join(folder, n); try { if (Date.now() - fs.statSync(f).mtimeMs > DAYS * 864e5) fs.rmSync(f, { recursive: true, force: true }); } catch { /* another check did */ }
  }
}

function restoreFiles(key, result, files) {
  if (!files) return true;
  const dir = filesAt(key), names = files.list(result);
  if (names.some((n) => !fs.existsSync(path.join(dir, n)))) return false;
  fs.mkdirSync(files.dir, { recursive: true });
  for (const n of names) fs.copyFileSync(path.join(dir, n), path.join(files.dir, n));
  const now = new Date(); try { fs.utimesSync(dir, now, now); } catch { /* ok */ }
  return true;
}

// The result of make, or the one kept from the last time. s: the step that is measured. good: may it be kept?
// plan: what needs() said before the game was built. again: false runs it anyway, and keeps the result.
// files: { dir, list(result) } of generated files to store beside the result and copy back on a hit.
// make gets watch: watch.node(args) runs a tool, watch.saw(files) tells what a page has loaded.
export async function reuse(s, how, make, { good = () => true, plan, again = true, files } = {}) {
  const name = `${how.kind} ${[how.room, ...(how.args ?? [])].join(' ')}`;
  plan ??= await needs(how); const file = at(plan.key);
  let old = null; try { old = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* not yet */ }
  if (old && again && !fresh && restoreFiles(plan.key, old.result, files)) {
    s.cached = true; used.again++; const now = new Date(); try { fs.utimesSync(file, now, now); } catch { /* ok */ }
    return old.result;
  }
  used.run++; let loads = null;
  const watch = {
    saw: (list) => { loads = [...(loads ?? []), ...list]; },
    node: async (args, more = {}) => {
      const log = path.join(os.tmpdir(), `room-flood-loads-${process.pid}-${used.run}-${plan.key.slice(0, 8)}`);
      const spy = path.join(ROOT, 'tools/lib/loads.mjs');
      const done = await run(process.execPath, ['--import', spy, ...args], { ...more, env: { ...process.env, LOADS: log } });
      try { watch.saw(JSON.parse(fs.readFileSync(log, 'utf8'))); fs.rmSync(log); } catch { /* it was stopped */ }
      return done;
    },
  };
  const result = await make(watch); if (!loads || !good(result)) return result;
  const odd = loads.filter((f) => !plan.known(f)).map((f) => path.relative(ROOT, f));
  if (odd.length) { wrong.push(`${name} also reads ${odd.slice(0, 3).join(', ')}, which needs() in tools/lib/reuse.mjs does not find`); return result; }
  // Somebody saved a file meanwhile: nobody knows which version this was.
  if ((await needs(how)).key !== plan.key) return result;
  const record = { of: name, result };
  if (old && JSON.stringify(old.result) !== JSON.stringify(result)) {
    wrong.push(`${name} gave another result with the same files. Something it depends on is not in needs(), tools/lib/reuse.mjs`);
    fs.rmSync(file, { force: true }); fs.rmSync(filesAt(plan.key), { recursive: true, force: true }); return result;
  }
  keep(plan.key, record, files); return result;
}
