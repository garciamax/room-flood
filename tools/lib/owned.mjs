// What changed since the version we compare with, and whose is it? Files that only one room uses belong to
// that room, and it may look different when they change. Everything else is shared, and may not change a room.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, LAYOUTS, ROOMS } from './util.mjs';

const src = (dir) => path.join(dir, 'src');
const read = (dir, f) => { try { return fs.readFileSync(path.join(src(dir), f), 'utf8'); } catch { return ''; } };
const files = (dir, at = '') => fs.readdirSync(path.join(dir, at), { withFileTypes: true }).filter((e) => !e.name.startsWith('.'))
  .flatMap((e) => (e.isDirectory() ? files(dir, path.join(at, e.name)) : [path.join(at, e.name)]));

// Every file in src that this one leads to, itself included. import() counts too, except from main.js, which names all rooms.
function reach(dir, f, seen = new Set()) {
  if (seen.has(f)) return seen; seen.add(f);
  for (const [, n] of read(dir, f).matchAll(/(?:from|import)\s*['"](\.{1,2}\/[^'"]+\.js)['"]/g)) reach(dir, path.join(path.dirname(f), n), seen);
  return seen;
}

function owners(dir) {
  const engine = new Set([...reach(dir, 'main.js'), ...reach(dir, 'start.js')]), by = new Map();
  for (const r of ROOMS) for (const f of reach(dir, `${r}.js`)) if (!engine.has(f)) by.set(f, [...(by.get(f) ?? []), r]);
  return by;
}

const same = (a, b) => { try { const p = fs.readFileSync(a), q = fs.readFileSync(b); return p.equals(q); } catch { return !fs.existsSync(a) && !fs.existsSync(b); } };

// { own: { room: [files] }, shared: [files] }. Paths start at the project folder.
export function changes(base) {
  const now = owners(ROOT), was = owners(base.dir), own = Object.fromEntries(ROOMS.map((r) => [r, []])), shared = [];
  const code = [...new Set([...files(src(ROOT)), ...files(src(base.dir))])];
  for (const f of code) {
    if (same(path.join(src(ROOT), f), path.join(src(base.dir), f)) || f === 'layouts.js' || f.endsWith('.css')) continue;
    const who = [...new Set([...(now.get(f) ?? []), ...(was.get(f) ?? [])])]; if (who.length === 1) own[who[0]].push(`src/${f}`); else shared.push(`src/${f}`);
  }
  for (const r of ROOMS) if (JSON.stringify(LAYOUTS[r]) !== JSON.stringify(base.layouts[r])) own[r].push('src/layouts.js');
  // Models and textures belong to the rooms whose files name them. Phone sizes are not in the pictures.
  const assets = (d) => path.join(d, 'public/assets'), text = Object.fromEntries(ROOMS.map((r) => [r, [...now].filter(([, w]) => w.includes(r)).map(([f]) => read(ROOT, f)).join()]));
  const engine = [...reach(ROOT, 'main.js')].filter((f) => f !== 'props.js').map((f) => read(ROOT, f)).join();
  for (const f of new Set([...files(assets(ROOT)), ...files(assets(base.dir))])) {
    if (f.startsWith('rooms/') || f.endsWith('.s.webp') || same(path.join(assets(ROOT), f), path.join(assets(base.dir), f))) continue;
    const name = `'${f.split('/')[1]}'`, who = ROOMS.filter((r) => text[r].includes(name));
    if (who.length === 1 && !engine.includes(name)) own[who[0]].push(`public/assets/${f}`); else shared.push(`public/assets/${f}`);
  }
  return { own, shared };
}
