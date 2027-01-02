// Doors, windows and what else is built into a wall: the box it takes up, and where it may go. It stays on its wall,
// keeps its size, and the rest of the room is built around its new place after Apply.
import { BASINS, CUPBOARDS, DOMAIN, DOOR, DX, HUNG, PIPE, ROOM, ROOM_ID, SOLIDS, WINDOW, clamp } from '../config.js';
import { cisternOf } from './draft.js';

const GAP = 0.12;                                 // stays between an opening and the corners of its wall
const { x0, x1, z0, z1, h } = ROOM, mm = (v) => Math.round(v * 1000) / 1000;

// Rooms in which something that belongs to the door is drawn from numbers of its own, so that it stays behind until
// the room's code is changed. `node tools/lib/editor.mjs --parts` shows it.
const LEFT = { TOILET: ['bathroom'], DOOR: ['sewer', 'warehouse', 'hangar', 'tower', 'depot', 'archway', 'backrooms'] };
export const leaves = (k) => !!LEFT[k]?.includes(ROOM_ID);
// Only here do shelves and cupboards follow their boxes in the layout. Elsewhere those are parts of larger furniture.
const BOXES = { kitchen: ['CUPBOARDS.0', 'CUPBOARDS.1', 'CUPBOARDS.2', 'CUPBOARDS.3', 'HUNG.0'] };

// The toilet of the room, and its cistern, which is in a list of its own or stands on the floor.
const LOO = BASINS.find((b) => b.id === 'toilet'), TANK = LOO && cisternOf({ BASINS, SOLIDS, HUNG });
const TANK_TOP = TANK && (TANK.length === 5 ? TANK[4] : TANK[3]), SIDE = LOO && (TANK ? [TANK[0], TANK[1]] : [LOO.at[0] - LOO.half[0], LOO.at[0] + LOO.half[0]]);
const wheelOnly = ROOM_ID === 'kitchen';
const plain = PIPE && !PIPE.wheel && !PIPE.heads && !PIPE.jet?.from;
export const PARTS = ['DOOR', !WINDOW.bars && 'WINDOW', plain && 'PIPE', wheelOnly && 'WHEEL', LOO && 'TOILET', ...(BOXES[ROOM_ID] ?? [])]
  .filter(Boolean);
export const NAMES = { DOOR: 'Door', WINDOW: 'Window', PIPE: 'Pipe and valve', WHEEL: 'Valve', TOILET: 'Toilet', HUNG: 'Shelf', CUPBOARDS: 'Cupboard' };
export const nameOf = (k) => NAMES[k.split('.')[0]];

// The wall a box stands against: the axis that leads away from it, and to which side. In a corner it is the wall
// that it is flat against.
export const wallOf = ([a, b, , , c, d]) => [
  ['x', 1, Math.abs(a - x0), b - a], ['x', -1, Math.abs(b - x1), b - a],
  ['z', 1, Math.abs(c - z0), d - c], ['z', -1, Math.abs(d - z1), d - c],
].sort((p, q) => Math.max(p[2], 0.05) - Math.max(q[2], 0.05) || p[3] - q[3])[0];

// x0, x1, y0, y1, z0, z1 of a part at this place.
export function boxOf(k, v) {
  if (k === 'DOOR') return [x1 - 0.05, x1 + 0.1, v.y0, v.y1, v.z0, v.z1];
  if (k === 'WINDOW') return [v.x0, v.x1, v.y0, v.y1, z0 - 0.15, z0 + 0.03];
  if (k === 'PIPE') return [PIPE.x - 0.06, PIPE.x + 0.17, v.valve - 0.11, v.valve + 0.11, v.z - 0.11, v.z + 0.11];
  if (k === 'TOILET') return [...SIDE.map((c) => c + v.x - LOO.at[0]), 0, TANK_TOP ?? LOO.rim + 0.5, z0, LOO.at[1] + LOO.half[1]];
  if (k === 'WHEEL') return v.flatMap((c) => [c - 0.09, c + 0.09]);
  return v;
}
export const middle = (b) => [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2];

// Along which axes it can go.
export function axesOf(k, v) {
  if (k === 'DOOR' || k === 'PIPE') return ['y', 'z'];
  if (k === 'WINDOW') return ['x', 'y'];
  if (k === 'TOILET') return ['x'];
  const along = wallOf(boxOf(k, v))[0] === 'x' ? 'z' : 'x';
  return k.startsWith('CUPBOARDS') ? [along] : [along, 'y'];   // those reach up to the ceiling
}

// The same part as near to [x, y, z], its middle, as it can be.
export function moved(k, v, to) {
  const b = boxOf(k, v), at = middle(b), axes = axesOf(k, v), by = to.map((c, i) => (axes.includes('xyz'[i]) ? c - at[i] : 0));
  const edge = k === 'DOOR' || k === 'WINDOW' ? GAP : 0;
  const keep = (d, lo, hi, from, till) => clamp(d, Math.min(0, from - lo), Math.max(0, till - hi));
  let dx = keep(by[0], b[0], b[1], x0 + edge, x1 - edge), dz = keep(by[2], b[4], b[5], z0 + edge, z1 - edge);
  let dy = keep(by[1], b[2], b[3], k === 'DOOR' ? 0 : 0.05, h - 0.08);
  if (k === 'DOOR') {                             // its edges lie between two cells of the water
    const snapped = (d) => Math.round((v.z0 + d - DOMAIN.z) / DX) * DX + DOMAIN.z - v.z0;
    dz = snapped(dz); if (v.z0 + dz < z0 + edge - 1e-6) dz += DX; if (v.z1 + dz > z1 - edge + 1e-6) dz -= DX;
    if (DOOR.lift) dy = Math.min(dy, Math.max(0, h - DOOR.lift - v.y1));
    return { z0: mm(v.z0 + dz), z1: mm(v.z1 + dz), y0: mm(v.y0 + dy), y1: mm(v.y1 + dy) };
  }
  if (k === 'WINDOW') return { x0: mm(v.x0 + dx), x1: mm(v.x1 + dx), y0: mm(v.y0 + dy), y1: mm(v.y1 + dy) };
  if (k === 'PIPE') return { z: mm(v.z + dz), valve: mm(clamp(v.valve + dy, 0.55, Math.max(0.55, PIPE.burst - 0.3))) };
  if (k === 'TOILET') {                           // in whole cells, so that the bowl keeps its shape in the water
    const way = Math.round(dx / DX) * DX, out = b[0] + way < x0 - 1e-6 ? DX : b[1] + way > x1 + 1e-6 ? -DX : 0;
    return { x: mm(v.x + way + out) };
  }
  if (k === 'WHEEL') return [mm(v[0] + dx), mm(v[1] + dy), mm(v[2] + dz)];
  return [v[0] + dx, v[1] + dx, v[2] + dy, v[3] + dy, v[4] + dz, v[5] + dz].map(mm);
}

// What is in the way of it there, in words, or ''. was: the place it is in now, which does not count.
const over = (a, b, c, d) => Math.min(b, d) - Math.max(a, c) > 0.01;
export function blocked(k, v, was = null) {
  const b = boxOf(k, v), deep = k === 'DOOR' ? 0.6 : 0;
  for (const { name, box, round: r } of SOLIDS) {
    if (k === 'TOILET' && box === TANK) continue;
    const s = box ?? [r[0] - r[2], r[0] + r[2], r[1] - r[2], r[1] + r[2], r[3]];
    if (over(b[0] - deep, b[1], s[0], s[1]) && over(b[4], b[5], s[2], s[3]) && over(b[2], b[3], 0, s[4])) return `The ${name} is in the way.`;
  }
  const open = [['door', boxOf('DOOR', DOOR)], ...(WINDOW.bars ? [] : [['window', boxOf('WINDOW', WINDOW)]])];
  if (!['DOOR', 'WINDOW'].includes(k)) for (const [n, o] of open) if (touches(b, o)) return `It covers the ${n}.`;
  if (k === 'TOILET') for (const B of BASINS) {
    const s = [B.at[0] - B.half[0], B.at[0] + B.half[0], 0, B.rim, B.at[1] - B.half[1], B.at[1] + B.half[1]];
    if (B !== LOO && touches(b, s)) return `The ${B.id} is in the way.`;
  }
  for (const [list, all] of [['HUNG', HUNG], ['CUPBOARDS', CUPBOARDS]]) for (const [i, o] of all.entries()) {
    if (o !== (k === 'TOILET' && TANK) && k !== `${list}.${i}` && !(Array.isArray(was) && same(was, o)) && touches(b, o)) return 'It runs into a shelf or a cupboard.';
  }
  return '';
}
const same = (a, b) => a.every((c, i) => Math.abs(c - b[i]) < 0.002);
export const touches = (a, b) => over(a[0], a[1], b[0], b[1]) && over(a[2], a[3], b[2], b[3]) && over(a[4], a[5], b[4], b[5]);
