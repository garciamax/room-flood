// What changed since the version we compare with, and whose is it? A room owns its folder, src/rooms/<id>, and the
// props, models and textures only it uses. It may look different when those change. Everything else is shared, and may not.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, LAYOUTS, ROOMS, PROPS } from './util.mjs';

export const files = (dir, at = '') => fs.readdirSync(path.join(dir, at), { withFileTypes: true }).filter((e) => !e.name.startsWith('.'))
  .flatMap((e) => (e.isDirectory() ? files(dir, path.join(at, e.name)) : [path.join(at, e.name)]));
const read = (f) => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const same = (a, b) => { try { return fs.readFileSync(a).equals(fs.readFileSync(b)); } catch { return !fs.existsSync(a) && !fs.existsSync(b); } };
export const roomOf = (f) => /^rooms\/([^/]+)\//.exec(f)?.[1];
const propOf = (f) => /^props\/([^/]+)\.js$/.exec(f)?.[1];

// The rooms where a prop floats, can be thrown, or stands as furniture.
const loads = (r) => [...read(`rooms/${r}/build.js`).matchAll(/K\.load\(\[([^\]]*)\]/g)].map((m) => m[1]).join();
export const usersOf = (prop) => ROOMS.filter((r) => {
  const { LAYOUT, TOSS } = LAYOUTS[r];
  return LAYOUT.some(([k]) => k === prop) || TOSS.includes(prop) || loads(r).includes(`'${prop}'`);
});
// Whose file is it? A prop that leans on another prop's file makes that file shared by the users of both.
function ownersOf(f) {
  const prop = propOf(f); if (!prop) return [roomOf(f) ?? ''];
  const by = files(path.join(ROOT, 'src')).filter((g) => g !== 'props.js' && g !== f && read(g).includes(`/${prop}.js'`));
  return [...new Set([...usersOf(prop), ...by.flatMap(ownersOf)])];
}

// Pure prop-list edit: src/props.js only adds new props (or touches props owned by one room) without altering existing entries.
function propsListOnly(base) {
  const parse = (file) => {
    const s = fs.readFileSync(file, 'utf8'), imports = new Map();
    for (const [, id, src] of s.matchAll(/^import\s+(\w+)\s+from\s+'(\.\/props\/\w+\.js)';$/gm)) imports.set(id, src);
    const m = /export const PROPS = \{([\s\S]*?)\};/.exec(s); if (!m) return null;
    const keys = m[1].split(/[,\s]+/).filter(Boolean);
    if (keys.length !== imports.size || keys.some((k) => !imports.has(k))) return null;
    return imports;
  };
  const was = parse(path.join(base.dir, 'src/props.js')), now = parse(path.join(ROOT, 'src/props.js'));
  if (!was || !now) return null;
  const touched = [];
  for (const [k, src] of was) if (now.get(k) !== src) touched.push(k);
  for (const [k, src] of now) if (was.get(k) !== src && !touched.includes(k)) touched.push(k);
  const rooms = [...new Set(touched.flatMap((k) => ownersOf(`props/${k}.js`)))];
  return rooms.length <= 1 ? rooms : null;
}

// { own: { room: [files] }, shared: [files] }. Paths start at the project folder.
export function changes(base) {
  const own = Object.fromEntries(ROOMS.map((r) => [r, []])), shared = [];
  const add = (r, f) => { if (own[r]) own[r].push(f); else shared.push(f); };
  const differ = (at, skip) => [...new Set([...files(path.join(ROOT, at)), ...files(path.join(base.dir, at))])].filter((f) => !skip(f) && !same(path.join(ROOT, at, f), path.join(base.dir, at, f)));
  // Layouts count by what they say, so a new comment in one is no change.
  for (const f of differ('src', (n) => n === 'layouts.js' || n.endsWith('/layout.js') || n.endsWith('.css'))) {
    if (f === 'props.js') { const only = propsListOnly(base); if (only) { if (only.length === 1) add(only[0], 'src/props.js'); continue; } }
    const who = ownersOf(f); add(who.length === 1 ? who[0] : '', `src/${f}`);
  }
  for (const r of ROOMS) if (JSON.stringify(LAYOUTS[r]) !== JSON.stringify(base.layouts[r])) own[r].push(`src/rooms/${r}/layout.js`);

  const code = files(path.join(ROOT, 'src')).filter((f) => f !== 'props.js').map((f) => [read(f), ownersOf(f)]);
  // Menu pictures and phone sizes are not in the pictures we compare.
  for (const f of differ('public/assets', (n) => n.startsWith('rooms/') || n.endsWith('.s.webp'))) {
    const name = `'${f.split('/')[1]}'`, who = [...new Set(code.filter(([text]) => text.includes(name)).flatMap(([, r]) => r))]; add(who.length === 1 ? who[0] : '', `public/assets/${f}`);
  }
  return { own, shared };
}

// Did any check tool itself change since base?
export function toolsChanged(base) {
  const skip = (f) => f.startsWith('approved/') || f === 'prop-sizes.json' || f === 'prop-costs.json';
  return [...new Set([...files(path.join(ROOT, 'tools')), ...files(path.join(base.dir, 'tools'))])]
    .some((f) => !skip(f) && !same(path.join(ROOT, 'tools', f), path.join(base.dir, 'tools', f)));
}

// The files that decide how things move in a room, as opposed to how they look: all that the game without its picture
// loads. Of the props only those the room has. Its layout is in own already.
const ENGINE = ['game.js', 'water-sim.js', 'physics.js'];
function loaded(dir) {
  const seen = new Set(), todo = [...ENGINE];
  while (todo.length) {
    const f = todo.pop(), at = path.join(dir, 'src', f); if (seen.has(f) || !fs.existsSync(at)) continue; seen.add(f);
    for (const [, g] of fs.readFileSync(at, 'utf8').matchAll(/(?:from|import)\s*\(?\s*'(\.[^']+\.js)'/g)) todo.push(path.normalize(path.join(path.dirname(f), g)));
  }
  return seen;
}
export function movers({ own, shared }, base, room) {
  const all = new Set([...loaded(ROOT), ...loaded(base.dir)].map((f) => `src/${f}`));
  const list = [...shared, ...Object.values(own).flat()].filter((f) => all.has(f));
  return list.filter((f) => {
    const prop = propOf(f.slice(4)), r = roomOf(f.slice(4));
    return r ? r === room : !prop || usersOf(prop).includes(room);
  });
}

// The props whose own file, model, or a prop they are made from has changed.
export function changedProps({ own, shared }) {
  const list = [...Object.values(own).flat(), ...shared], hit = (k) => list.includes(`src/props/${k}.js`) || list.some((f) => f.startsWith(`public/assets/models/${PROPS[k].model}/`));
  const first = Object.keys(PROPS).filter(hit);
  return Object.keys(PROPS).filter((k) => first.includes(k) || first.some((n) => read(`props/${k}.js`).includes(`/${n}.js'`)));
}
