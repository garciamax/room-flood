import { anchorAt } from '../../leaning.js';

// The basement under a sheriff's office: plank walls, open stairs up to the office, and a cell behind iron bars.
// An old brick drain ends in the back of the cell, so the flood comes in behind the bars. Water runs between them.
// Whatever floats does not.
const h = 2.7, X = 4, Z = 2;

// --- the stairs climb towards +x along the south wall, over the end of the cell
export const RISE = 0.215, RUN = 0.25, FOOT = 0.25, N = 12;
export const FLIGHT = { z0: Z - 1.03, z1: Z, thick: 0.045, deck: RISE * (N + 1) };
export const treads = Array.from({ length: N }, (_, i) => [FOOT + i * RUN, FOOT + (i + 1) * RUN, RISE * (i + 1)]);
export const RAIL = 0.88;                          // how high the handrail is
// The height of the nosings at x, and of the underside of the flight.
export const slope = (x) => ((x - FOOT) / RUN) * RISE + RISE;

// --- the bars: a front along z, and a side that closes the gap between the stairs and the ceiling
export const BARS = { x: 1.9, z: Z - 1.1, r: 0.0115, step: 0.115, rails: [0.05, 1.08, 2.1, h - 0.03] };
export const LEAF = { hinge: -1.0, wide: 0.92, top: 2.06 };          // the door in it
const { x: BX, z: BZ, r, step, rails } = BARS, A = LEAF.hinge, B = LEAF.hinge + LEAF.wide;
export const JAMB = 0.046;                         // room for the leaf to turn beside its post
const spread = (a, b) => { const n = Math.round((b - a) / step); return Array.from({ length: n - 1 }, (_, i) => a + ((i + 1) * (b - a)) / n); };
export const UNDER = 1.4;                          // under the stairs the front is only this high
export const front = [                             // [z, from, to] of every upright of the front
  ...spread(-Z, A - JAMB).map((z) => [z, 0, h]), ...spread(A - JAMB, B + 0.03).map((z) => [z, rails[2], h]),
  ...spread(B + 0.03, BZ).map((z) => [z, 0, h]), ...spread(BZ, Z).map((z) => [z, 0, UNDER]),
];
export const posts = [[A - JAMB, h], [B + 0.03, h], [BZ, h]];          // square ones, at the door and the corner
export const side = spread(BX, 3.15).map((x) => [x, slope(x) + 0.12, h])
  .filter(([, a, b]) => b - a > 0.04);              // none where the stairs reach the ceiling
export const leafBars = spread(0.05, LEAF.wide - 0.05);

export const BUNK = [2.06, 3.94, -Z, 0.68 - Z, 0.46];                    // x0, x1, z0, z1, top
export const CABINET = [-1.02, 0.42, -Z, 0.46 - Z, 1.96];
export const STOVE = [-3.42, Z - 0.6, 0.29, 0.95];                       // x, z, radius, top
export const LANTERN = [1.2, 2.13, -0.45];

const q = 0.02, flat = 0.008, leaf = (y) => [0, y, LEAF.wide / 2, flat, 0.026, LEAF.wide / 2];
const D = FLIGHT.deck, T = FLIGHT.thick;

export default {
  name: 'Jail',
  NAMES: { door: ['Drain hatch', 'Hatch'], pipe: ['Burst pipe', 'Pipe'] },
  ROOM: { x0: -X, x1: X, z0: -Z, z1: Z, h },
  WELL: { x0: 0.7, x1: X, z0: FLIGHT.z0 - 0.04, z1: Z, h: 5.1 },
  DOOR: { x: X, z0: -0.8, z1: 0.3, y0: 0, y1: 1.3, end: 5.5, lift: 1.3 },
  // High in the cell, just above the ground outside. The sun throws the shadow of the bars across the floor.
  WINDOW: { x0: 2.3, x1: 3.7, y0: 1.93, y1: 2.5, z: -Z },
  SUN: [0.62, 0.92, -1],
  PIPE: { x: -3.88, z: 0.8, burst: 1.9, valve: 1.15 },
  DRAIN: { x: -0.35, z: 0.4, r: 0.2 },
  PROBE: [-0.6, 1.4, 0.1],
  CELL: {
    hinge: [BX, A], leaf: LEAF.wide, swing: -1.8, inside: [BX, X, -Z, Z],
    parts: [
      [0, LEAF.top / 2 + 0.02, 0.025, q, LEAF.top / 2 - 0.02, q], [0, LEAF.top / 2 + 0.02, LEAF.wide - 0.025, q, LEAF.top / 2 - 0.02, q],
      leaf(0.07), leaf(rails[1]), leaf(LEAF.top - 0.03), [0, rails[1], LEAF.wide - 0.11, 0.025, 0.09, 0.07],
      ...leafBars.map((z) => [0, LEAF.top / 2, z, r, LEAF.top / 2 - 0.05, r]),
    ],
    say: ['Open the cell', 'Shut the cell'],
  },
  STEPS: [[treads[0][0], treads[0][1], FLIGHT.z0, FLIGHT.z1, RISE]],  // the lowest step is a solid block
  SOLIDS: [
    { name: 'cabinet', box: [...CABINET], shed: { z: 0.6 - Z } },
    { name: 'stove', round: [...STOVE] },
  ],
  HUNG: [
    ...treads.slice(1).map(([a, b, y]) => [a, b, y - T, y, FLIGHT.z0, FLIGHT.z1]),
    [treads[N - 1][1], X, D - T, D, FLIGHT.z0, FLIGHT.z1],
    ...treads.filter(([, b]) => b <= BX + 0.1).map(([a, b, y]) => [a, b, y, y + RAIL, FLIGHT.z0 - 0.04, FLIGHT.z0]),
    // bars and what holds them together
    ...front.map(([z, a, b]) => [BX - r, BX + r, a, b, z - r, z + r]),
    ...posts.map(([z, b]) => [BX - q, BX + q, 0, b, z - q, z + q]),
    ...side.map(([x, a, b]) => [x - r, x + r, a, b, BZ - r, BZ + r]),
    ...rails.flatMap((y) => [[-Z, A - JAMB], [B + 0.03, BZ]].map(([a, b]) => [BX - flat, BX + flat, y - 0.026, y + 0.026, a, b])),
    ...rails.slice(2).map((y) => [BX - flat, BX + flat, y - 0.026, y + 0.026, A - JAMB, B + 0.03]),
    ...[rails[0], rails[1], UNDER].map((y) => [BX - flat, BX + flat, y - 0.026, y + 0.026, BZ, Z]),
    [BX, 2.35, rails[2] - 0.026, rails[2] + 0.026, BZ - flat, BZ + flat],
    [BUNK[0], BUNK[1], BUNK[4] - 0.05, BUNK[4], BUNK[2], BUNK[3]],
  ],
  FLOOD: { behind: 2.35, rate: 2.6, door: 2, pipe: 2.02, max: 2.12 },
  LIGHT: { exposure: 1.55, under: 2, ambient: 0.62 },
  START: { pos: [-3.05, 0.88, 0.45], yaw: -1.03, pitch: -0.12 },
  LAYOUT: [
    // the sheriff's desk looks at the cell
    ['desk', [-1.95, 0.386, -1.16], Math.PI / 2], ['greenchair', [-2.78, 0.531, -1.1], 1.72],
    ['candlestick', [-1.72, 0.915, -1.02], 0], ['tray', [-1.9, 0.81, -1.68], 1.5], ['tray', [-1.88, 0.81, -1.36], 1.66],
    ['casebook', [-1.84, 0.805, -0.68], 1.45], ['ledger', [-1.85, 0.867, -0.69], 1.75], ['hammer', [-2.14, 0.786, -0.75], [Math.PI / 2, 0, 0.5]],
    ['chest', [1.05, 0.272, -1.66], 0], ['hat', [1.0, 0.615, -1.64], 0.9],
    // in the cell
    ['strawsack', [3.0, 0.545, -1.65], 0], ['bucket', [3.7, 0.29, -1.05], 0.6], ['stool', [2.45, 0.23, 0.5], 0.4],
    // the cardboard robot is still at large, like the duck
    ['boxbot', [-1.05, 0.2205, 0.1], -0.95],
    // by the walls and the stove
    ['barrel', [-3.55, 0.45, -0.55], 0.4], ['crate', [-0.35, 0.19, 1.6], 0.12], ['crate', [-0.32, 0.55, 1.62], -0.1], ['lantern', [-0.33, 0.9, 1.6], 0.5],
    ['stool', [-2.6, 0.23, 1.15], 0.2], ['log', [-2.35, 0.08, 1.88], [0, 0, Math.PI / 2]], ['log', [-2.32, 0.08, 1.7], [0, 0.04, Math.PI / 2]], ['duck', [-0.75, 0.16, -0.6], -0.9],
    // the anchor, locked up in the cell, under the stairs
    anchorAt([2.95, Z], Math.PI),
  ],
  TOSS: ['duck', 'crate', 'hammer', 'ledger', 'hat', 'stool', 'bucket', 'barrel'],
};
