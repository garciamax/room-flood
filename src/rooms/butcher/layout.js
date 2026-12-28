import { anchorAt } from '../../leaning.js';

// A butcher's shop after hours. The street door is locked and stays so, but the bell over it rings. The water comes
// from the cold room, and what hangs from the rails swings in it until it floats off its hook.
const h = 3;

export const FRONT = { x: [-3.2, -2.25], y: 2.08 };                  // the street door, in the wall with the window
export const BELL = { x: -2.725, y: 2.45, z: -2.82, arm: 0.0525 };   // its axle
export const PLINTH = { x: [-1.4, 2.4], z: [-3, -2.48], top: 0.72 };  // the ledge of the shop window
export const COUNTER = { x: [-2.3, 1.5], z: [0.3, 1], top: 1.14, glass: 0.12, foot: 0.5 };   // glass: how far the display reaches along x
export const BENCH = { x: [-3.1, -0.3], z: [2.4, 3], top: 0.9 };
export const SHELVES = { x: [3.7, 4], z: [-2.6, 0.2], y: [0.5, 0.9, 1.3, 1.7], t: 0.03 };
export const DROP = 0.13;                                            // from a rail down to where things hang on its hooks
const row = (n, a, step) => Array.from({ length: n }, (_, i) => a + i * step);
export const RAILS = [
  { y: 2.45, z: 0.66, x: [-2.15, 1.35], hooks: row(9, -1.96, 0.38) },
  { y: 2.45, z: 2.66, x: [-3.1, 1.95], hooks: row(9, -2.8, 0.54) },
];
export const LAMPS = [[-1.7, -1.15], [1.5, -1.15], [-0.6, 1.72]], LAMP = 2.36;

const [front, back] = RAILS, S = SHELVES, C = COUNTER, OUT = Math.PI / 2;
// Half the height of what stands on something here, and how far below its hook the middle of a thing hangs.
const HALF = {
  barstool: 0.3753, basket: 0.0594, beans: 0.0738, board: 0.0206, boxbot: 0.2195, chopblock: 0.4, cleaver: 0.0121, crate: 0.1746, ham: 0.087, mat: 0.0135,
  milkcrate: 0.1321, pig: 0.1607, salami: 0.0376, scales: 0.2, shopbasket: 0.108, spray: 0.1135, sprig: 0.1335, steak: 0.013, till: 0.205, tomatoes: 0.0593, towelroll: 0.172, wetsign: 0.315,
};
const HANG = { ham: 0.365, salami: 0.2286, sausages: 0.283 };
const on = (y, ...rows) => rows.map(([k, x, z, r = 0]) => [k, [x, y + HALF[k] + 0.001, z], r]);
const hang = (rail, ...list) => list.map(([k, r = 0], i) => [k, [rail.hooks[i], rail.y - DROP - HANG[k], rail.z], r]);
const tins = (y, k, a, n, gaps = []) => on(y, ...row(n, a, 0.13).flatMap((z, i) => (gaps.includes(i) ? [] : [[k, 3.84 + (i % 3) * 0.012, z, -OUT + (i % 4) * 0.12]])));

export default {
  name: 'Butcher shop',
  NAMES: { door: ['Cold room door', 'Door'], pipe: ['Burst pipe', 'Pipe'] },
  ROOM: { x0: -4, x1: 4, z0: -3, z1: 3, h },
  DOOR: { x: 4, z0: 1.55, z1: 2.55, y0: 0, y1: 2.1, end: 5.55, swing: 1.72 },
  WINDOW: { x0: -1.3, x1: 2.3, y0: 0.8, y1: 2.4, z: -3 },
  SUN: [0.3, 0.62, -1],
  PIPE: { x: -3.88, z: 1.75, burst: 1.95, valve: 1.15, jet: { side: 0.2 } },
  DRAIN: { x: 2.6, z: 0.6, r: 0.2 },
  PROBE: [0.4, 1.6, -0.9],
  BELL: { prop: 'doorbell', kind: 'door', arm: BELL.arm },
  HOOKS: RAILS.flatMap((r) => r.hooks.map((x) => [x, r.y - DROP, r.z])),
  STEPS: [],
  SOLIDS: [
    { name: 'counter', box: [...C.x, ...C.z, C.top] },
    { name: 'bench', box: [...BENCH.x, ...BENCH.z, BENCH.top] },
    { name: 'plinth', box: [...PLINTH.x, ...PLINTH.z, PLINTH.top] },
  ],
  HUNG: [
    ...S.y.map((y) => [...S.x, y - S.t, y, ...S.z]),
    ...RAILS.map(({ x, y, z }) => [...x, y - 0.02, y + 0.02, z - 0.02, z + 0.02]),
  ],
  FLOOD: { behind: 2.05, rate: 3, door: 1.95, pipe: 2.55, max: 2.7 },
  LIGHT: { exposure: 1.02, under: 1.6, ambient: 0.75 },
  START: { pos: [2.3, 0.88, -0.75], yaw: 1.27, pitch: 0.02 },
  LAYOUT: [
    ['doorbell', [BELL.x, BELL.y - BELL.arm, BELL.z], 0],
    // over the counter, and along the back wall
    ...hang(front, ['sausages'], ['salami', 0.7], ['salami', 2], ['sausages', 1], ['salami', 0.2], ['sausages', 2.2], ['salami', 1.4], ['salami', 2.8], ['sausages', 0.4]),
    ...hang(back, ['ham', Math.PI], ['ham', 2.9], ['ham', 3.3], ['salami', 0.4], ['sausages', 1.2], ['ham', Math.PI], ['ham', 2.7], ['sausages', 0.3], ['ham', 3.4]),
    // on the counter
    ...on(C.top, ['scales', 0.42, 0.68], ['till', 1.12, 0.62], ['board', -0.35, 0.66, 0.06], ['boxbot', -1.1, 0.64, 2.65]), ...on(C.top + 0.042, ['steak', -0.42, 0.66, 0.4], ['cleaver', -0.2, 0.68, 1.9]),
    // the bench and the block
    ...on(BENCH.top, ['board', -2.3, 2.7, -0.05], ['spray', -0.55, 2.82, 0.4], ['towelroll', -0.8, 2.84], ['cleaver', -1.55, 2.66, 0.35], ['basket', -2.85, 2.72, 1.5]),
    ...on(BENCH.top + 0.042, ['steak', -2.38, 2.7, 0.2], ['steak', -2.17, 2.72, 2.4]),
    ...on(0, ['chopblock', 0.75, 2.2, 0.04]), ...on(0.785, ['cleaver', 0.74, 2.24, -0.7]),
    // the shop window
    ...on(PLINTH.top, ['pig', 0.45, -2.74, -1.15], ['sprig', -1.18, -2.72, 0.3], ['sprig', 2.18, -2.72, 2]),
    ...[0, 1, 2].map((i) => ['salami', [1.42 + i * 0.03, PLINTH.top + HALF.salami + 0.001, -2.82 + i * 0.085], [0, 0.03 - i * 0.02, OUT]]),
    ['ham', [-0.5, PLINTH.top + HALF.ham + 0.001, -2.74], [-OUT, OUT, 0]],
    // the shelves
    ...tins(S.y[1], 'beans', -2.45, 19, [6, 13]), ...tins(S.y[2], 'tomatoes', -2.45, 19, [3, 10, 16]), ...tins(S.y[3], 'beans', -2.3, 8), ...tins(S.y[3], 'tomatoes', -1.1, 8),
    ...on(S.y[0], ['milkcrate', 3.84, -2.3], ['milkcrate', 3.84, -1.75], ['crate', 3.79, -1.05, OUT]),
    // for those who wait
    ...on(0, ['mat', -2.725, -2.45], ['barstool', -3.65, -0.5, 0.4], ['barstool', -3.62, -1.15, 1.9], ['shopbasket', 2.95, -2.68, 0.1], ['wetsign', -0.4, -1.65, 0.7], ['crate', 2.05, 2.72, 0.05]),
    ...on(0.12, ['shopbasket', 2.95, -2.68, 0.14]),
    // the anchor, against the wall by the street door
    anchorAt([-4, -2.05], Math.PI / 2),
  ],
  TOSS: ['sausages', 'steak', 'ham', 'pig', 'salami', 'cleaver', 'duck', 'barstool', 'shopbasket', 'crate'],
};
