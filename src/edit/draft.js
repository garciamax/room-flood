// What somebody changed in the editor, as data: kept in their browser, put into a layout before the room is built,
// and written out as the text they pass on. Knows nothing of the page's picture or of the room that runs.
//   things    rows of LAYOUT that were moved or taken away, by their place in it: { kind, was: [pos, rot], now }
//   more      things that were added: { id, kind, now }
//   fixed     models that are not loose and not on a wall, by name and number: { was: [x, y, z, turn], now }
//   wall      the same for what hangs on a wall, and for doors and the like. It waits there until Apply
//   applied   what of `wall` the room was built with
// now: null says that it was taken away.
import { PROPS } from '../props.js';

export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// The same but for rounding: the text says places with three decimals.
export const close = (a, b) => {
  const [p, q] = [a, b].map((v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.values(v) : [v]).flat(9));
  return p.length === q.length && p.every((v, i) => (typeof v === 'number' ? Math.abs(v - q[i]) < 0.0015 : v === q[i]));
};
export const copyOf = (v) => JSON.parse(JSON.stringify(v));
export const empty = () => ({ things: {}, more: [], fixed: {}, wall: {}, applied: {} });
export const row = ([kind, pos, rot]) => ({ kind, at: [[...pos], copyOf(rot ?? 0)] });

// --- kept in the browser
const key = (room) => `flood-edit-${room}`;
const isMap = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
export function load(room) {
  try {
    const d = { ...empty(), ...JSON.parse(localStorage.getItem(key(room))) };
    if (['things', 'fixed', 'wall', 'applied'].every((k) => isMap(d[k])) && Array.isArray(d.more)) return d;
  } catch { /* nothing kept, or nothing that can be read */ }
  return empty();
}
export function save(room, draft) {
  try { localStorage.setItem(key(room), JSON.stringify(draft)); return true; } catch { return false; }
}

// --- parts of the wall: what in a layout says where they are
const PLACE = { DOOR: ['z0', 'z1', 'y0', 'y1'], WINDOW: ['x0', 'x1', 'y0', 'y1'], PIPE: ['z', 'valve'] };
// A toilet is a vessel with a cistern and a place to flush it, and they go along their wall together. Their numbers
// change in place, because a room's build.js may know the box of the cistern by another name.
const loo = (L) => L.BASINS?.find((b) => b.id === 'toilet');
// The cistern: what stands or hangs over the middle of the toilet, behind it.
export const cisternOf = (L) => {
  const { at: [x, z], half } = loo(L), over = (a, b, c, d) => a < x && b > x && Math.max(c, z - half[1] - 0.4) < Math.min(d, z) && b - a < 1;
  return L.SOLIDS.find((s) => s.box && over(...s.box))?.box ?? L.HUNG?.find(([a, b, , , c, d]) => over(a, b, c, d));
};
export const isPart = (k) => k === 'WHEEL' || k === 'TOILET' || k in PLACE || /^(HUNG|CUPBOARDS)\.\d+$/.test(k);
export const isShelf = (k, e) => k.startsWith('new:') && e?.n === 'shelf';
export function readPart(L, k) {
  if (k === 'WHEEL') return L.PIPE?.wheel ? [...L.PIPE.wheel] : null;
  if (k === 'TOILET') return loo(L) ? { x: loo(L).at[0] } : null;
  if (PLACE[k]) return L[k] ? Object.fromEntries(PLACE[k].map((f) => [f, L[k][f]])) : null;
  const [list, i] = k.split('.'); return L[list]?.[i] ? [...L[list][i]] : null;
}
function writePart(L, k, v) {
  if (k === 'WHEEL') L.PIPE = { ...L.PIPE, wheel: v };
  else if (k === 'TOILET') {
    const B = loo(L), by = v.x - B.at[0], tank = cisternOf(L), add = (a, i) => { a[i] = Math.round((a[i] + by) * 1e4) / 1e4; };
    if (tank) { add(tank, 0); add(tank, 1); }
    for (const f of L.FIXTURES) if (f.id === 'toilet') for (const at of f.spots) add(at, 0);
    B.at[0] = v.x;
  } else if (PLACE[k]) L[k] = { ...L[k], ...v };
  else { const [list, i] = k.split('.'); L[list] = L[list].map((b, j) => (j === +i ? v : b)); }
}

// Changes the layout before anything is built from it, and throws out of the draft what no longer fits, because the
// room was changed since. Returns where every row of the new LAYOUT comes from, its number or the id of what was
// added, and how many changes were thrown out. What already is as it was asked for goes without being counted.
export function applyTo(L, draft) {
  const rows = L.LAYOUT.map(row), things = {}; let lost = 0;
  for (const [i, t] of Object.entries(draft.things)) {
    const fits = (r) => r?.kind === t.kind && same(r.at, t.was);
    const at = fits(rows[i]) ? +i : rows.findIndex((r, j) => fits(r) && !things[j]);
    if (at >= 0) things[at] = t; else if (t.now && !rows.some((r) => r.kind === t.kind && close(r.at, t.now))) lost++;
  }
  draft.things = things;
  draft.more = draft.more.filter((m) => {
    if (!PROPS[m.kind]) { lost++; return false; }
    return !rows.some((r) => r.kind === m.kind && close(r.at[0], m.now[0]));
  });
  for (const [k, e] of Object.entries(draft.applied)) {
    if (!isPart(k)) continue; const is = readPart(L, k);
    if (is && same(is, e.was)) { writePart(L, k, copyOf(e.now)); continue; }
    if (!close(is, e.now)) lost++;
    delete draft.applied[k]; if (same(draft.wall[k], e)) delete draft.wall[k];
  }
  for (const [k, e] of Object.entries(draft.wall)) {
    if (isPart(k) && !draft.applied[k] && !same(readPart(L, k), e.was)) { delete draft.wall[k]; lost++; }
  }
  const shelves = Object.entries(draft.applied).filter(([k, e]) => isShelf(k, e));
  for (const [k, { now }] of shelves) {
    if (L.HUNG?.some((b) => close(b, now))) { delete draft.applied[k]; delete draft.wall[k]; continue; }
    L.HUNG = [...(L.HUNG ?? []), [...now]];
  }
  const from = [], list = [];
  L.LAYOUT.forEach((r, i) => { const t = things[i]; from.push(i); list.push(t?.now ? [t.kind, ...copyOf(t.now)] : r); });
  for (const m of draft.more) { from.push(m.id); list.push([m.kind, ...copyOf(m.now)]); }
  L.LAYOUT = list; return { from, lost };
}

// --- the text to pass on
const num = (v) => String(Math.round(v * 1000) / 1000 || 0);
const turned = (r) => (Array.isArray(r) ? `[${r.map(num).join(', ')}]` : num(r));
const list = (v) => `[${v.map(num).join(', ')}]`;
const spot = (v) => (Array.isArray(v) ? list(v) : Object.entries(v).map(([k, n]) => `${k} ${num(n)}`).join(', '));
const placed = ([x, y, z, a]) => `${list([x, y, z])} turn ${num(a)}`;

export const count = (d) => [d.things, d.fixed, d.applied].reduce((n, m) => n + Object.keys(m).length, d.more.length);

export function textOf(room, d) {
  const out = [`room-flood layout edit: ${room} (src/rooms/${room}/layout.js and build.js)`];
  const each = (m) => Object.entries(m).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }));
  for (const [i, { kind, was: [p, r], now }] of each(d.things)) {
    const name = `LAYOUT[${i}] ${kind}`;
    if (!now) { out.push(`${name}: remove, was ${list(p)} turn ${turned(r)}`); continue; }
    const what = [];
    if (!same(p, now[0])) what.push(`position ${list(p)} -> ${list(now[0])}`);
    if (!same(r, now[1])) what.push(`turn ${turned(r)} -> ${turned(now[1])}`);
    out.push(`${name}: ${what.join(', ')}`);
  }
  for (const { kind, now: [p, r] } of d.more) out.push(`LAYOUT add: ['${kind}', ${list(p)}, ${turned(r)}]`);
  const model = ([k, { was, now }]) => {
    const name = `model ${k.replace('#', ' number ')}`;
    out.push(now ? `${name}: ${placed(was)} -> ${placed(now)}` : `${name}: remove, was ${placed(was)}`);
  };
  each(d.fixed).forEach(model);
  for (const [k, e] of each(d.applied)) {
    if (isShelf(k, e)) out.push(`HUNG add, a wooden shelf to draw as well: ${list(e.now)}`);
    else if (k.startsWith('new:')) out.push(`model add: ${e.n} at ${placed(e.now)}`);
    else if (isPart(k)) out.push(`${k === 'WHEEL' ? 'PIPE.wheel' : k === 'TOILET' ? 'TOILET (its basin, cistern and flush spots)' : k.replace(/\.(\d+)/, '[$1]')}: ${spot(e.was)} -> ${spot(e.now)}`);
    else model([k, e]);
  }
  return out.join('\n');
}
