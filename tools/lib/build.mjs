// Builds the game: the files as they are now, or an earlier commit to compare with.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT, CACHE, PROPS, run } from './util.mjs';
import { openRoom } from './game.mjs';
import { step } from './metrics.mjs';

export const SIZES = path.join(ROOT, 'tools/prop-sizes.json');
export const COSTS = path.join(ROOT, 'tools/prop-costs.json');
const vite = path.join(ROOT, 'node_modules/vite/bin/vite.js');

export const build = () => step('build', async (s) => {
  const dist = path.join(CACHE, `now-${process.pid}`);           // two tools may run at once
  process.on('exit', () => fs.rmSync(dist, { recursive: true, force: true }));
  const once = () => run(process.execPath, [vite, 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error']);
  let { code, text } = await once();                               // Vite builds a project once at a time, so wait for a turn
  for (let i = 0; i < 60 && code && /another Vite build process/i.test(text); i++) { await new Promise((r) => setTimeout(r, 500)); ({ code, text } = await once()); }
  if (code) { console.log(`FAIL  build\n${text.trim().split('\n').filter((l) => !/^\s+at /.test(l)).slice(0, 20).join('\n')}`); s.ok = false; return null; } return dist;
}, 'now');

// The version to compare with. Built once per commit and kept (up to 3 recent commits). With files: only its files, not built.
export const buildBase = (ref, { files = false } = {}) => step('build', async (s) => {
  const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  let sha; try { sha = git('rev-parse', '--verify', `${ref}^{commit}`); } catch { return { error: `there is no commit called ${ref}` }; }
  const root = path.join(CACHE, 'base'), dir = path.join(root, sha), dist = path.join(dir, 'dist');
  s.commit = sha; s.cached = fs.existsSync(path.join(files ? dir : dist, files ? 'src/layouts.js' : 'index.html'));
  if (!fs.existsSync(path.join(dir, 'src/layouts.js'))) {
    fs.mkdirSync(dir, { recursive: true });
    const tar = path.join(dir, 'src.tar'); git('archive', '-o', tar, sha); execFileSync('tar', ['-xf', tar, '-C', dir]); fs.rmSync(tar); fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'));
    // Keep the 3 most recently used base commits so --base does not wipe origin/main's cached pictures and floods.
    const kept = fs.readdirSync(root).map((n) => [n, fs.statSync(path.join(root, n)).mtimeMs]).sort((a, b) => b[1] - a[1]);
    for (const [old] of kept.slice(3)) fs.rmSync(path.join(root, old), { recursive: true, force: true });
  } else {
    const now = new Date(); try { fs.utimesSync(dir, now, now); } catch { /* ignore */ }
  }
  if (!files && !fs.existsSync(path.join(dist, 'index.html'))) {
    const { code, text } = await run(process.execPath, [vite, 'build', '--logLevel', 'error'], { cwd: dir }); if (code) { fs.rmSync(dir, { recursive: true, force: true }); return { error: `${ref} does not build: ${text.slice(0, 300)}` }; }
  }
  const { LAYOUTS: layouts } = await import(path.join(dir, 'src/layouts.js')); return { sha, dir, dist, layouts };
}, 'base');

// The files as they are now, but with these files as they were. Shows what the shared changes do on their own.
// A new prop stays: src/props.js lists it, and nothing in the older rooms asks for it.
export const buildMixed = (base, files) => step('build', async () => {
  const dir = path.join(CACHE, `mixed-${process.pid}`), dist = path.join(dir, 'dist'), clone = { recursive: true, mode: fs.constants.COPYFILE_FICLONE };
  process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true })); fs.mkdirSync(dir, { recursive: true });
  for (const f of ['src', 'public', 'index.html', 'vite.config.js', 'package.json']) fs.cpSync(path.join(ROOT, f), path.join(dir, f), clone);
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'));
  for (const f of files) { const was = path.join(base.dir, f), to = path.join(dir, f); if (fs.existsSync(was)) fs.copyFileSync(was, to); else if (!f.startsWith('src/props/')) fs.rmSync(to, { force: true }); }
  const { code, text } = await run(process.execPath, [vite, 'build', '--logLevel', 'error'], { cwd: dir }); return code ? { error: text.trim().slice(0, 300) } : { dir, dist };
}, 'mixed');

export const readSizes = () => { try { return JSON.parse(fs.readFileSync(SIZES, 'utf8')); } catch { return {}; } };
// All props at once, in the lab, so one can be measured before any room uses it.
export const measure = (dist) => step('measure props', async () => {
  const names = Object.keys(PROPS), page = await openRoom(dist, 'lab', { props: names }); let found;
  try { found = await page.evaluate(`tool.measure(${JSON.stringify(names)})`); } finally { await page.close(); }
  const bad = found.filter(([, half]) => !half); if (bad.length) return `FAIL  could not be built: ${bad.map(([n, , , , why]) => `${n} (${why})`).join(', ')}`;
  fs.writeFileSync(SIZES, `{\n${found.map(([k, half]) => `  ${JSON.stringify(k)}: ${JSON.stringify(half)}`).join(',\n')}\n}\n`);
  fs.writeFileSync(COSTS, `{\n${found.map(([k, , tris, meshes]) => `  ${JSON.stringify(k)}: { "triangles": ${tris}, "meshes": ${meshes} }`).join(',\n')}\n}\n`);
  return `tools/prop-sizes.json and tools/prop-costs.json: ${names.length} props measured`;
});
