import { anchorAt } from '../../leaning.js';

// A beer bar with a copper kettle in it. What floods it is beer: it comes out of the taps, over the rim of the
// kettle, out of a cask in the wall whose bung has gone, and through the cellar door.
const h = 3;

// --- the counter: a steel trough is let into it under the taps
export const COUNTER = { x: [-2.65, -2], z: [-3, 0.9], top: 1.05 };
export const TROUGH = { x: [-2.5, -2.25], z: [-1.7, -0.3], floor: 0.85 };
export const TAPS = { x: -2.375, y: 1.41, z: [-1.5, -1.25, -1, -0.75, -0.5] };
export const FONT = { x: -2.5, y: 1.52, z: [-1.62, -0.38] };           // the brass rail they sit on
export const GANTRY = { x: [-2.62, -2.08], z: [-2.75, 0.6], y: [2.24, 2.3] };
// --- behind it: a cabinet, shelves, and a brick pier with the head of a cask in it
export const BACKBAR = { x: [-4, -3.6], z: [-3, 1.05], top: 0.95 };
export const SHELVES = { x: [-4, -3.76], z: [-2.95, 0.98], y: [1.34, 1.74, 2.14], t: 0.03 };
export const PIER = { x: [-4, -3.6], z: [1.05, 2.85] };
export const CASK = { x: -3.49, y: 1.25, z: 1.95, r: 0.8, bung: 0.78 };
// --- the kettle stands open on its feet, under a copper hood
export const KETTLE = { id: 'kettle', at: [-0.5, -2.1], half: [0.72, 0.72], n: 2, rim: 1.12, wall: 0.08, floor: 0.45, slope: 0.4, fill: 0.98 };
export const HOOD = { y: 2.06, r: 0.6, spout: 1.86 };
export const BEAMS = [-3, -1, 1, 3], BEAM = 0.16;

const [cx0, cx1] = COUNTER.x, [cz0, cz1] = COUNTER.z, C = COUNTER.top, [tx0, tx1] = TROUGH.x, [tz0, tz1] = TROUGH.z;
const [kx, kz] = KETTLE.at, S = SHELVES, [B1, B2] = S.y, back = BACKBAR.top, F = FONT, OUT = Math.PI / 2;

// Half the height of what stands on something here.
const HALF = {
  barrel: 0.4356, barstool: 0.3753, beerbottle: 0.1283, beercrate: 0.1425, beermug: 0.0808, board: 0.0206, boxbot: 0.2195,
  chalkboard: 0.7545, coaster: 0.003, driedfish: 0.0108, duck: 0.143, keg: 0.2646, pilsbottle: 0.1283, plate: 0.009,
  pretzel: 0.0171, pubbench: 0.23, pubtable: 0.38, till: 0.205,
};
// Rows for LAYOUT: what stands at this height. Each row: [prop, x, z, turn]
const on = (y, ...rows) => rows.map(([k, x, z, r = 0]) => [k, [x, y + HALF[k] + 0.001, z], r]);
// Bottles in a row along the shelf, a gap now and then.
const rack = (y, a, n, gaps = []) => on(y, ...Array.from({ length: n }, (_, i) => i).filter((i) => !gaps.includes(i))
  .map((i) => [(i / 3 | 0) % 2 ? 'pilsbottle' : 'beerbottle', -3.88, a + i * 0.17, OUT + (i % 5) * 0.2 - 0.4]));
const TABLE = 0.762, BARREL = 0.872, MAT = 0.007;
const beer = (y, x, z, r) => [...on(y, ['coaster', x, z, r]), ...on(y + MAT, ['beermug', x + 0.0, z, r])];
const T1 = [2.05, -1.72], T2 = [0.75, 2.05], K1 = [-1.3, 1.75];

export default {
  name: 'Beer bar',
  NAMES: { door: ['Cellar door', 'Door'], pipe: ['All the beer', 'Beer'] },
  ROOM: { x0: -4, x1: 4, z0: -3, z1: 3, h },
  DOOR: { x: 4, z0: 0.6, z1: 1.6, y0: 0, y1: 2.1, end: 5.55, swing: 1.72 },
  WINDOW: { x0: 0.95, x1: 3.15, y0: 1.05, y1: 2.4, z: -3 },
  SUN: [0.62, 0.66, -1],
  DRAIN: { x: 0.4, z: 0.25, r: 0.2 },
  PROBE: [0.6, 1.5, 0.2],
  BASINS: [KETTLE],
  FIXTURES: [
    { id: 'taps', spots: TAPS.z.map((z) => [TAPS.x, TAPS.y + 0.12, z, 0.16]), say: ['Pull the taps', 'Shut the taps'],
      streams: TAPS.z.map((z) => ({ from: [TAPS.x, TAPS.y, z], dir: [0.04, -1, 0], speed: 1.1, spread: 0.018, flow: 0.009, rate: 620, size: 0.0085, mist: 0 })) },
    { id: 'kettle', spots: [[kx, 1.35, kz, 0.5], [kx, HOOD.spout, kz, 0.4]], say: ['Fill the kettle', 'Stop the kettle'],
      streams: [{ from: [kx, HOOD.spout, kz], dir: [0.02, -1, 0.02], speed: 1.6, spread: 0.05, flow: 0.05, rate: 2300, size: 0.013 }] },
    { id: 'cask', spots: [[CASK.x, CASK.bung, CASK.z, 0.4]], say: ['Knock out the bung', 'Put the bung back'],
      streams: [{ from: [CASK.x + 0.06, CASK.bung, CASK.z], dir: [1, 0.2, -0.24], speed: 6, spread: 0.2, flow: 0.15, rate: 3000, size: 0.0095, mist: 0.3 }] },
  ],
  STEPS: [],
  SOLIDS: [
    // the counter, in pieces round its trough
    { name: 'counter', box: [cx0, tx0, cz0, cz1, C] }, { name: 'counter', box: [tx1, cx1, cz0, cz1, C] },
    { name: 'counter', box: [tx0, tx1, cz0, tz0, C] }, { name: 'counter', box: [tx0, tx1, tz1, cz1, C] },
    { name: 'trough', box: [tx0, tx1, tz0, tz1, TROUGH.floor] },
    { name: 'backbar', box: [...BACKBAR.x, ...BACKBAR.z, back] },
    { name: 'pier', box: [...PIER.x, ...PIER.z, h], shed: { x: -3.45 } },
  ],
  HUNG: [
    ...S.y.map((y) => [...S.x, y - S.t, y, ...S.z]),
    [GANTRY.x[0], GANTRY.x[1], ...GANTRY.y, ...GANTRY.z],
    ...F.z.map((z) => [F.x - 0.02, F.x + 0.02, C, F.y, z - 0.03, z + 0.03]),
    [F.x - 0.035, F.x + 0.035, F.y - 0.035, F.y + 0.035, ...F.z],
    [PIER.x[1], CASK.x, CASK.y - 0.6, CASK.y + 0.6, CASK.z - 0.6, CASK.z + 0.6],
    [kx - 0.45, kx + 0.45, HOOD.y + 0.04, h, kz - 0.45, kz + 0.45],
    ...BEAMS.map((x) => [x - 0.08, x + 0.08, h - BEAM, h, -3, 3]),
  ],
  // Lager: light goes far through it, blue does not.
  LIQUID: {
    id: 'beer',
    tint: [1, 0.72, 0.28], body: [0.2, 0.085, 0.008], white: [1.12, 1, 0.84], shade: [3, 2.2, 1.5],
    cover: 0.94, grain: 0.9, fizz: 0.65, keep: 6,
  },
  FLOOD: { behind: 2.05, rate: 3, door: 1.95, pipe: 2.15, max: 2.35, low: 0.6 },
  LIGHT: { exposure: 1.5, under: 2.1, ambient: 0.8, sigma: [0.14, 0.55, 2.3], scatter: [0.42, 0.185, 0.016] },
  START: { pos: [3.1, 0.88, 2.2], yaw: 0.98, pitch: -0.12 },
  LAYOUT: [
    // by the window
    ...on(0, ['pubtable', ...T1], ['pubbench', T1[0], T1[1] - 0.62], ['pubbench', T1[0], T1[1] + 0.62, 0.04]),
    ...beer(TABLE, T1[0] - 0.5, T1[1] - 0.12, 0.6), ...beer(TABLE, T1[0] + 0.12, T1[1] + 0.2, 2.4), ...on(TABLE, ['board', T1[0] + 0.45, T1[1] - 0.08, 0.2]),
    ...on(TABLE + 0.042, ['pretzel', T1[0] + 0.5, T1[1] - 0.08, 0.5]), ...on(TABLE, ['driedfish', T1[0] - 0.12, T1[1] - 0.18, 0.4], ['driedfish', T1[0] - 0.18, T1[1] - 0.02, -0.2]),
    // near the south wall
    ...on(0, ['pubtable', ...T2], ['pubbench', T2[0], T2[1] - 0.64, -0.05], ['pubbench', T2[0], T2[1] + 0.62]),
    ...beer(TABLE, T2[0] + 0.45, T2[1] - 0.14, -0.6), ...beer(TABLE, T2[0] - 0.1, T2[1] + 0.12, 1.9), ...beer(TABLE, T2[0] - 0.55, T2[1] - 0.05, 3.4),
    ...on(TABLE, ['plate', T2[0] + 0.12, T2[1] - 0.18], ['beerbottle', T2[0] + 0.62, T2[1] + 0.16, 1], ['pilsbottle', T2[0] + 0.3, T2[1] + 0.2, 2]), ...on(TABLE + 0.018, ['pretzel', T2[0] + 0.12, T2[1] - 0.18, 2.2]),
    // a barrel to stand at, and the board that says what there is
    ...on(0, ['barrel', ...K1, 0.5]), ...beer(BARREL, K1[0] - 0.12, K1[1] + 0.1, 2.6), ...on(BARREL, ['driedfish', K1[0] + 0.12, K1[1] - 0.06, 0.9]),
    ...on(0, ['chalkboard', 0.72, -2.36, 0.2]),
    // the counter
    ...on(0, ['barstool', -1.66, -1.75, 0.3], ['barstool', -1.66, -1.05, 1.1], ['barstool', -1.66, -0.35, 2], ['barstool', -1.66, 0.4, 0.7]),
    ...beer(C, -2.12, -1.95, 0.4), ...beer(C, -2.12, 0.1, -0.5), ...on(C, ['till', -2.32, 0.55, OUT], ['pretzel', -2.13, -2.35, 1.2], ['coaster', -2.12, -0.9, 0], ['coaster', -2.13, -0.35, 1]),
    // behind it. The bottles on the lower shelves float off, the ones on top never do
    ...rack(B1, -2.8, 21, [4, 5, 11, 17]), ...rack(B2, -2.72, 21, [2, 8, 9, 15]),
    ...on(back, ['duck', -3.78, -2.6, OUT]),
    ...on(S.y[2], ['boxbot', -3.85, 0.6, OUT]),
    // what came up from the cellar
    ...on(0, ['keg', -3.25, 2.72, 0.4], ['keg', -2.8, 2.72, 1.4], ['keg', -2.35, 2.7, 2], ['beercrate', -1.75, 2.78, 0.05], ['beercrate', 3.6, 2.75, OUT], ['keg', 3.65, -0.2, 1]),
    ...on(0.532, ['keg', -3.02, 2.7, 0.9]), ...on(0.287, ['beercrate', -1.74, 2.77, -0.06]),
    // the anchor, against the wall by the barrel
    anchorAt([-0.55, 3], Math.PI),
  ],
  TOSS: ['beermug', 'keg', 'pretzel', 'beerbottle', 'duck', 'beercrate', 'driedfish', 'barstool', 'pilsbottle', 'barrel', 'coaster'],
};
