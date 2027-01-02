// The hold of a wooden sailing ship, where the crew sleeps among the stores. Her sides are the walls at -z and +z,
// with ribs every 1.4 m. The sea comes in through a sprung plank, down the hatch, and through the door forward.
import { anchorAt } from '../../leaning.js';

const h = 2.6, X = 4, Z = 3, OUT = Math.PI / 2;

export const FRAMES = [-3.3, -1.9, -0.5, 0.9, 2.3, 3.7];            // where ribs stand and deck beams run across
export const BEAM = { half: 0.1, y: 2.34 };                         // half as wide as a beam, and its lower edge
export const RIB = { half: 0.07, deep: 0.14, foot: 0.28, footTop: 0.3 };
export const MAST = { x: 0.9, z: 0, r: 0.17 };
export const HATCH = { x0: -1.75, x1: -0.65, z0: -0.65, z1: 0.55, top: 3.1 };
export const BENCH = { x: [-0.3, 1.3], z: [-2.86, -2.25], top: 0.84 };
export const LOCKER = { x: [3.3, 3.84], z: [-2.95, -2], top: 0.66 };
export const STOVE = { x: -2.25, z: -2.5, r: 0.2, top: 0.64, pipe: 0.05 };
export const SEAM = { x: [1.2, 2.05], y: 1.32 };                    // the plank that gives way
export const HOOK = BEAM.y - 0.06;                                  // where hammocks are tied under a beam
export const LAMPS = [[0.9, 2.2, -1.25], [-3.3, 2.2, -1.05], [2.3, 2.2, 1.35]];        // what the lanterns hang from
export const FISH = [-1.0, -1.28, -1.56].map((z) => [-0.5, HOOK, z]);
const BERTHS = [[-3.3, 2.28], [-1.9, 1.3], [-0.5, 2.28]];           // the first hook of each hammock; the other is two beams on
export const SLINGS = BERTHS.map(([x, z]) => [[x, HOOK, z], [x + 2.8, HOOK, z]]);

const HALF = {
  barrel: 0.4356, bucket: 0.2749, candlestick: 0.142, captaincap: 0.0665, chest: 0.272, crabpot: 0.2625, crate: 0.1748, cup: 0.0337,
  hamper: 0.1091, hawser: 0.0936, jug: 0.1057, mealsack: 0.3644, pan: 0.0263, plate: 0.0089, pot: 0.0891, stool: 0.2187,
};
const on = (y, ...rows) => rows.map(([k, x, z, r = 0]) => [k, [x, y + HALF[k] + 0.001, z], r]);

// A tall thing that leans against a wall: half as high and half as thick as it is, and how far it leans.
const mm = (v) => Math.round(v * 1000) / 1000;
const lean = (k, [x, z], yaw, high, thick, a) => {
  const off = high * Math.sin(a) + thick * Math.cos(a) + 0.002, y = high * Math.cos(a) + thick * Math.sin(a) + 0.002;
  return [k, [mm(x + Math.sin(yaw) * off), mm(y), mm(z + Math.cos(yaw) * off)], [-a, yaw, 0]];
};

const sides = (deep, top) => FRAMES.flatMap((x) => [[-Z, deep - Z], [Z - deep, Z]].map(([a, b]) => (
  { name: 'rib', box: [x - RIB.half, x + RIB.half, a, b, top] })));

const BED = 1.46, LYING = BED - 0.41;             // the middle of a hammock, and its lowest point
const mid = BERTHS.map(([x, z]) => [x + 1.4, z]);

export default {
  name: 'Ship hold',
  NAMES: { door: ['Forward door', 'Door'], pipe: ['All the water', 'Water'] },
  ROOM: { x0: -X, x1: X, z0: -Z, z1: Z, h },
  DOOR: { x: X, z0: -0.45, z1: 0.45, y0: 0.14, y1: 1.98, end: 5.55, swing: 1.72, dark: true },
  WINDOW: { x0: HATCH.x0, x1: HATCH.x1, z0: HATCH.z0, z1: HATCH.z1, y: h, top: HATCH.top, bars: 6, bar: 0.05, sky: 7, dust: '.0034' },
  SUN: [0.3, 1, -0.34],
  DRAIN: { x: 2.3, z: 0.85, r: 0.2 },
  PROBE: [1.7, 1.45, 0.5],
  FIXTURES: [
    {
      id: 'seam', spots: [[(SEAM.x[0] + SEAM.x[1]) / 2, SEAM.y, -Z + 0.06, 0.4]],
      say: ['Knock out the shoring', 'Shore up the sprung plank'],
      streams: [[0.06, -0.16], [0.3, 0.08], [0.52, -0.05], [0.79, 0.2]].map(([x, way], i) => (
        { from: [SEAM.x[0] + x, SEAM.y, -Z + 0.05], dir: [way, 0.12 + (i % 2) * 0.1, 1], speed: 3.8 + (i % 3) * 0.7, spread: 0.16, flow: 0.04, rate: 950, size: 0.0085, mist: 0.2 })),
    },
    {
      id: 'hatch', spots: [[(HATCH.x0 + HATCH.x1) / 2, h, (HATCH.z0 + HATCH.z1) / 2, 0.5]],
      say: ['Let the sea in by the hatch', 'Batten down the hatch'],
      streams: [[-1.5, -0.4], [-0.9, -0.15], [-1.3, 0.3]].map(([x, z], i) => (
        { from: [x, h + 0.1, z], dir: [(i - 1) * 0.12, -1, 0.05], speed: 1.6, spread: 0.24, flow: 0.055, rate: 1100, size: 0.0105, mist: 0.12 })),
    },
  ],
  HOOKS: [...LAMPS, ...FISH],
  SLINGS,
  STEPS: [],
  SOLIDS: [
    ...sides(RIB.deep, h), ...sides(RIB.foot, RIB.footTop),
    { name: 'mast', round: [MAST.x, MAST.z, MAST.r, 9] },
    { name: 'bench', box: [...BENCH.x, ...BENCH.z, BENCH.top] },
    { name: 'locker', box: [...LOCKER.x, ...LOCKER.z, LOCKER.top] },
    { name: 'stove', round: [STOVE.x, STOVE.z, STOVE.r, STOVE.top] },
    { name: 'stovepipe', round: [STOVE.x, STOVE.z - 0.1, STOVE.pipe + 0.01, 9] },
  ],
  HUNG: [
    ...FRAMES.map((x) => [x - BEAM.half, x + BEAM.half, BEAM.y, h, -Z, Z]),
  ],
  DRIPS: [[-2.6, 0.8], [0.3, 1.9], [1.7, -0.9], [3.1, 1.6]],
  FLOOD: { behind: 2.05, rate: 2.6, door: 1.95, pipe: 2.15, max: 2.28 },
  LIGHT: { exposure: 2.2, under: 2.6, ambient: 0.95, sigma: [0.46, 0.2, 0.19], scatter: [0.042, 0.085, 0.078] },
  START: { pos: [3.3, 0.88, 1.25], yaw: 0.98, pitch: -0.07 },
  LAYOUT: [
    ...mid.map(([x, z]) => ['hammock', [x, BED, z], 0]),
    ...LAMPS.map(([x, y, z], i) => ['stormlamp', [x, y - 0.142, z], 0.5 + i]),
    ...FISH.map(([x, y, z], i) => ['stockfish', [x, y - 0.29, z], i * 1.9]),
    // off watch: the cardboard robot sleeps in one hammock, the duck in another
    ['boxbot', [mm(mid[2][0] - 0.03), mm(LYING + 0.235), mid[2][1]], [-OUT, OUT, 0]],
    ['duck', [mid[0][0], mm(LYING + 0.22), mid[0][1]], 1.1],
    // her port side: stores
    lean('oar', [-X, -2.2], OUT, 1.05, 0.026, 0.14), lean('oar', [-X, -1.98], OUT, 1.05, 0.026, 0.15), lean('oar', [-X, -1.76], OUT, 1.05, 0.026, 0.13),
    lean('sledge', [-2.83, -Z], 0, 0.58, 0.0922, 0.2),
    ...on(STOVE.top, ['pot', STOVE.x, STOVE.z + 0.05, 0.5]),
    ...on(0, ['chest', -1.2, -2.66, 0.02], ['mealsack', -0.55, -2.38, 0.3], ['mealsack', -1.62, -2.05, 1.2]),
    ...on(0.545, ['chest', -1.2, -2.67, -0.04]), ...on(1.09, ['captaincap', -1.35, -2.6, 0.9]),
    ...on(BENCH.top, ['pan', 0.35, -2.55, 2.2], ['jug', -0.05, -2.6, 0.7], ['cup', 0.72, -2.45, 1], ['plate', 1, -2.5], ['candlestick', 1.12, -2.66]),
    ...on(0, ['crabpot', 0.55, -1.85, 0.12], ['barrel', 1.76, -2.46, 0.4], ['barrel', 2.68, -2.48, 1.9]),
    ...[-1.78, -1.61].map((z) => ['log', [2.95, 0.077, z], [0, 0.01, OUT]]),
    ['rug', [3.57, LOCKER.top + 0.18, -2.47], [OUT, 0, 0]],
    // her starboard side: what belongs to those who sleep here
    ...on(0, ['chest', -2.6, 2.56, Math.PI], ['hamper', -1.35, 2.5, 0.2], ['crate', 0.1, 2.62, 0.05], ['crate', 1.55, 2.6, -0.04], ['stool', 0.5, 1.95, 0.6]),
    ...on(0, ['barrel', 2.95, 2.45, 2.4], ['bucket', 3.6, 2.3, 0.8], ['hawser', -3.45, 1.75, 0.3], ['bucket', -3.55, -1.2, 2]),
    anchorAt([-X, 0.35], OUT),
  ],
  TOSS: ['duck', 'crabpot', 'oar', 'crate', 'stockfish', 'bucket', 'rug', 'mealsack', 'barrel', 'sledge'],
};
