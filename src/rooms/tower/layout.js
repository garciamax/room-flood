import { anchorAt } from '../../leaning.js';

// A square tower, 4.8 m inside. Stairs climb along two walls to a gallery round the bell; a timber frame with
// a post at each corner of the open shaft carries all of it.
const R = 2.4, IN = 1.45, h = 7.6;                // the walls, the edge of the shaft, the eaves
const RISE = 0.21, RUN = 0.29, N = 10;
export const FRAME = { in: IN, half: 0.08, low: 6.35, top: 6.6, bearer: 6.8 };   // posts; beams from low to top; what the axle lies on
export const DECK = RISE * (N + 1) * 2, TURN = RISE * (N + 1);                   // the gallery, and the landing half way
export const THICK = 0.05;
// [along from, to, top] of every step: the first flight goes to -x along the south wall, the second to -z along the west wall.
const flight = (base) => Array.from({ length: N }, (_, i) => [IN - (i + 1) * RUN, IN - i * RUN, base + (i + 1) * RISE]);
export const UP = [flight(0), flight(TURN)];
export const RAIL = 0.95;                          // how high the handrails are
export const AXLE = 6.86, ARM = 0.62, WHEEL = 0.6, SIDE = 0.62;   // the axle of the bell, the bell below it, its wheel and how far that is to the side

const [first, ...south] = UP[0], [, west] = UP, IR = IN + 0.02;
const post = (x, z) => ({ name: 'post', box: [x - 0.08, x + 0.08, z - 0.08, z + 0.08, h], shed: { x: x * 0.85, z: z * 0.85 } });
const P = IN - 0.08, Q = IN + 0.08, B = AXLE - ARM, { low, top, bearer } = FRAME;

export default {
  name: 'Bell tower',
  NAMES: { door: ['Flood gate', 'Gate'], pipe: ['Burst main', 'Main'] },
  GRID: { x: -R, z: -R, dx: 0.064, nx: 100, nz: 75 },
  ROOM: { x0: -R, x1: R, z0: -R, z1: R, h },
  DOOR: { x: R, z0: -0.672, z1: 0.672, y0: 0, y1: 2.1, end: 3.95, lift: 2.1 },
  WINDOW: { x0: -1.1, x1: 1.1, y0: 5.95, y1: 7.35, z: -R },
  SUN: [0.3, 0.6, -1],
  PIPE: { x: -2.27, z: -1.9, burst: 3.3, valve: 1.2, jet: { rise: 0.12, side: 0.5, speed: 4.6, flow: 0.2, rate: 3400, size: 0.01 } },
  DRAIN: { x: 0.35, z: -0.6, r: 0.2 },
  PROBE: [0.35, 2.6, 1.15],
  BELL: { prop: 'bell', arm: ARM, rope: [WHEEL, SIDE, 0.75, 6.4] },
  STEPS: [[first[0], first[1], IR, R, first[2]]],   // the lowest step is a block of stone
  SOLIDS: [post(IN, IN), post(-IN, IN), post(-IN, -IN), post(IN, -IN)],
  // Open timber: solid to stand on, but water passes through and under it.
  HUNG: [
    ...south.map(([a, b, y]) => [a, b, y - THICK, y, IR, R]),
    ...west.map(([a, b, y]) => [-R, -IR, y - THICK, y, a, b]),
    [-R, -IN, TURN - THICK, TURN, IN, R],
    [-R, R, DECK - THICK, DECK, -R, -IN], [IN, R, DECK - THICK, DECK, -IN, IN],
    // the rails
    ...south.map(([a, b, y]) => [a, b, y, y + RAIL, IN - 0.02, IN + 0.02]),
    ...west.map(([a, b, y]) => [-IN - 0.02, -IN + 0.02, y, y + RAIL, a, b]),
    [-P, P, DECK, DECK + RAIL, -IN - 0.02, -IN + 0.02], [IN - 0.02, IN + 0.02, DECK, DECK + RAIL, -P, P], [Q, R, DECK, DECK + RAIL, IN - 0.02, IN + 0.02],
    // the frame that carries the bell
    ...[-IN, IN].flatMap((v) => [[v - 0.08, v + 0.08, low, top, -P, P], [-P, P, low, top, v - 0.08, v + 0.08]]),
    ...[-0.8, 0.8].map((z) => [-P, P, top, bearer, z - 0.07, z + 0.07]),
  ],
  // The gate holds back water almost to the height of the gallery's rail.
  FLOOD: { behind: 6.1, rate: 3.6, door: 5.8, pipe: 5.75, max: 5.9 },
  LIGHT: { exposure: 1.6, under: 2, ambient: 0.8 },
  START: { pos: [1.1, 0.88, -1.12], yaw: 2.4, pitch: 0.68 },
  LAYOUT: [
    ['bell', [0, B, 0], 0],
    // under the stairs
    ['crate', [-1.96, 0.19, 2.15], 0.02], ['crate', [-1.96, 0.19, 1.7], -0.02], ['crate', [-1.95, 0.54, 1.98], 0.08],
    ['barrel', [-1.98, 0.45, 0.95], 0.4], ['barrel', [-2, 0.45, 0.2], 1.7],
    // by the walls
    ['log', [-0.2, 0.08, -2.3], [0, 0, Math.PI / 2]], ['log', [-0.15, 0.08, -2.12], [0, 0.03, Math.PI / 2]], ['stool', [0.95, 0.23, -2.05], 0.3], ['bucket', [1.95, 0.28, -2.05], 0.8],
    ['spade', [-0.65, 0.04, -1.5], [Math.PI / 2, 0, -1.2]], ['duck', [-0.7, 0.16, 0.6], 2.6],
    // the cardboard robot sits below the bell
    ['boxbot', [-0.95, 0.2205, -0.1], 2.06],
    // up on the gallery
    ['crate', [1.96, DECK + 0.19, -2.15], 0.03], ['barrel', [2.05, DECK + 0.45, 1.05], 0.9], ['lantern', [2.08, DECK + 0.51, -2.12], 0.5],
    ['stool', [-1.6, DECK + 0.23, -2.12], 0.7], ['bucket', [1.2, DECK + 0.28, -2.15], 0.2],
    // the anchor, against the wall by the barrels
    anchorAt([-2.4, -0.8], Math.PI / 2),
  ],
  TOSS: ['duck', 'crate', 'bucket', 'barrel', 'ball', 'stool', 'lantern', 'log'],
};
