import { anchorAt } from '../../leaning.js';

// The Maus stands in the middle, its nose to the gate. Numbers in its own metres become the room's by at().
export const TANK = { x: -1.2, deck: 2.37, roof: 3.63 };
const at = (x) => Math.round((x + TANK.x) * 1000) / 1000;
const { deck: D } = TANK, IN = 0.6, OUT = 1.875;   // each track reaches from IN to OUT, and water runs between them
const sides = (f) => [1, -1].flatMap((s) => f((a, b) => (s > 0 ? [a, b] : [-b, -a])));
const NOSE = [2.95, 4.5, 1.42], REAR = [-4.5, -3.85, 1.4];

// The gantry to climb the deck from: a platform, and steps down towards the gate.
export const GANTRY = { x0: -4.6, x1: 0, z0: 1.95, z1: 2.95, top: 2.2, posts: [-4.55, -2.3, -0.05], step: [0.26, 0.2] };
const G = GANTRY, STEP = Array.from({ length: 9 }, (_, i) => [G.x1 + i * G.step[0], G.top - (i + 1) * G.step[1]]);
export const TREADS = STEP;                        // [x, top] of each step above the block of concrete at the foot
const foot = [G.x1 + 9 * G.step[0], G.x1 + 10 * G.step[0] + 0.1, G.z0 + 0.1, G.z1 - 0.1, 0.2];
export const BENCH = [-3.6, -1.2, -4.45, -3.75, 0.9];
export const SHELLS = [1.2, 3.2, -4.4, -3.8, 1.05];
export const CRANE = { x: -5.3, rail: 5.02 };

const O = 0.445, DR = 0.47, C = 0.18;              // half their height, and a few millimetres
// Three crates on a pallet, turned by r.
const pile = (x, z, r) => {
  const on = (o, y, turn) => ['crate', [x + Math.sin(r) * o, y, z + Math.cos(r) * o], r + turn];
  return [['pallet', [x, 0.075, z], r], on(-0.215, 0.325, 0.01), on(0.215, 0.325, -0.01), on(0, 0.325 + C * 2, 0.1)];
};

export default {
  name: 'Tank hangar',
  NAMES: { door: ['Flood gate', 'Gate'], pipe: ['Burst main', 'Main'] },
  GRID: { x: -7, z: -4.5, dx: 0.075, nx: 208, nz: 120 },
  ROOM: { x0: -7, x1: 7, z0: -4.5, z1: 4.5, h: 6 },
  DOOR: { x: 7, z0: -2.1, z1: 2.1, y0: 0, y1: 4, end: 8.55, lift: 4 },
  WINDOW: { x0: -5.4, x1: 4.2, y0: 3.3, y1: 4.9, z: -4.5 },
  SUN: [0.3, 0.85, -1],
  PIPE: { x: -6.82, z: -3.1, burst: 3.05, valve: 1.2, jet: { rise: 0.12, side: 0.34, speed: 8, flow: 0.3, rate: 3800, size: 0.0105 } },
  DRAIN: { x: 5.3, z: 1.4, r: 0.32 },
  PROBE: [4.9, 1.5, -1.5],
  STEPS: [foot],
  // Water runs down the sloping plates and off the deck; the hull between the tracks hangs over it.
  RAMPS: sides((z) => [[at(NOSE[0]), at(NOSE[1]), ...z(IN, OUT), D, NOSE[2]], [at(REAR[0]), at(REAR[1]), ...z(IN, OUT), REAR[2], D]]),
  SOLIDS: [
    ...sides((z) => [
      { name: 'hull', box: [at(REAR[1]), at(NOSE[0]), ...z(IN, OUT), D] },
      { name: 'turret', box: [at(-3.5), at(0.2), ...z(IN, 0.975), 3.47] },
      { name: 'turret', box: [at(-3.7), at(0.2), ...z(0.975, 1.2), 3.11] },
      { name: 'turret', box: [at(-3.95), at(0), ...z(1.2, 1.5), 2.63] },
    ]),
    ...G.posts.flatMap((x) => [G.z0 + 0.05, G.z1 - 0.05].map((z) => ({ name: 'post', box: [x - 0.05, x + 0.05, z - 0.05, z + 0.05, G.top] }))),
    { name: 'bench', box: BENCH }, { name: 'shells', box: SHELLS },
  ],
  HUNG: [
    [G.x0, G.x1, G.top - 0.08, G.top, G.z0, G.z1], [G.x0, G.x1, G.top, G.top + 1.05, G.z1 - 0.04, G.z1], [G.x0 - 0.04, G.x0, G.top, G.top + 1.05, G.z0, G.z1],
    ...STEP.map(([x, y]) => [x, x + G.step[0] + 0.03, y - 0.04, y, G.z0 + 0.1, G.z1 - 0.1]),
    [CRANE.x - 0.3, CRANE.x + 0.3, CRANE.rail, CRANE.rail + 0.45, -4.5, 4.5],
  ],
  CUPBOARDS: [
    [at(-4.2), at(NOSE[0]), 0.5, D, -IN, IN],
    ...[0, 1, 2, 3, 4].map((i) => [at(2.95 + i * 0.31), at(3.26 + i * 0.31), i < 3 ? 0.5 : 0.98, D - 0.19 * (i + 0.5), -IN, IN]),
    [at(-3.6), at(0.3), D, TANK.roof, -IN, IN], [at(0.3), at(0.55), 2.6, 3.5, -IN, IN], [at(0.55), at(5.57), 2.9, 3.2, -0.26, 0.06],
  ],
  FLOOD: { behind: 3, rate: 10, door: 2.75, pipe: 2.8, max: 3 },
  LIGHT: { exposure: 1.5, under: 1.9, ambient: 0.9 },
  START: { pos: [6, 0.88, -3.5], yaw: 2.02, pitch: 0.05 },
  LAYOUT: [
    // under the window
    ['toolbox', [-3.2, 0.9 + 0.178, -4.1], 0.1], ['lantern', [-1.5, 0.9 + 0.151, -4.15], 0.4], ['jerrycan', [-2.35, 0.9 + 0.163, -4.2], 1.4],
    ['oildrum', [-6.4, O, -4.05], 0.3], ['oildrum', [-5.75, O, -4.1], 1.7], ['oildrum', [-5.1, O, -4.05], 2.6],
    ['jerrycan', [0, 0.165, -4.2], 0.2], ['jerrycan', [0.35, 0.165, -4.18], 0.1], ['jerrycan', [0.7, 0.165, -4.2], -0.1],
    ...pile(4.25, -3.95, Math.PI / 2 + 0.05),
    // the cardboard robot on the deck of the tank, looking at the gate
    ['boxbot', [1.45, D + 0.2205, -1.3], Math.PI / 2],
    // behind the tank
    ['drum', [-6.55, DR, 0.4], 0.7], ['drum', [-6.55, DR, 1.1], 2.1], ['drum', [-6.5, DR, -0.35], 1.2], ['tyre', [-6.4, 0.09, 2.2], [Math.PI / 2, 0, 0]], ['tyre', [-6.38, 0.262, 2.22], [Math.PI / 2, 0.7, 0]],
    ...pile(-6.3, 3.6, 0.06),
    // along the far wall and under the gantry
    ['log', [-2.2, 0.08, 4.2], [0, 0, Math.PI / 2]], ['log', [-2.1, 0.08, 4.03], [0, 0.02, Math.PI / 2]], ['bucket', [-3.7, 0.28, 3.9], 0.5], ['box', [-1.1, 0.176, 2.45], 0.2], ['box', [-1.75, 0.176, 2.5], -0.3],
    ['ladder', [0.6, 0.67, 3.9], 0.2], ['gas', [2.0, 0.28, 4.15], 0.6], ['gas', [2.42, 0.28, 4.18], 2],
    ...pile(4.3, 3.8, 0.04), ['oildrum', [5.6, O, 4.05], 0.9], ['oildrum', [6.3, O, 3.95], 2.4],
    ['extinguisher', [6.75, 0.335, -2.75], -Math.PI / 2], ['pallet', [5.6, 0.075, 2.95], 0.4], ['duck', [5.55, 0.295, 2.95], 0.9],
    // the anchor, against the wall behind the tank
    anchorAt([-7, -1.7], Math.PI / 2),
  ],
  TOSS: ['duck', 'crate', 'maus', 'jerrycan', 'oildrum', 'tyre', 'box', 'pallet'],
};
