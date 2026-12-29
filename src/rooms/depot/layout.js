import { anchorAt } from '../../leaning.js';

// The 4-6-2 Pacific locomotive and tender stand on the centre track, facing the depot gate.
// Numbers in the locomotive's own metres become the room's by at() and hi().
export const LOCO = { x: -1.1, y: 0.12 };
export const RAIL_Y = 0.16;
const mm = (v) => Math.round(v * 1000) / 1000;
const at = (x) => mm(x + LOCO.x);
const hi = (y) => mm(y + LOCO.y);
const sides = (f) => [1, -1].flatMap((s) => f((a, b) => (s > 0 ? [a, b] : [-b, -a])));

// Servicing gantry along the south wall beside the cab and tender, with steps down to the east.
export const GANTRY = {
  x0: -5.36, x1: 1.2, z0: 2.16, z1: 3.2, top: 2.0,
  posts: [-5.32, -2.04, 1.16], step: [0.26, 0.2],
};
const G = GANTRY;
export const TREADS = Array.from({ length: 8 }, (_, i) => [mm(G.x1 + i * G.step[0]), mm(G.top - (i + 1) * G.step[1])]);
const foot = [mm(G.x1 + 8 * G.step[0]), 3.68, G.z0 + 0.08, G.z1 - 0.08, 0.2];

// Fixed fittings along the north brick wall and west end (aligned to 0.08 m grid edges).
export const BENCH = [0.4, 3.04, -3.2, -2.56, 0.9];
export const RACK = [-3.6, -1.6, -3.2, -2.56, 1.05];
export const COAL_BIN = [-8.64, -5.76, -3.2, -2.4, 1.08];
export const BUFFER = [-12, -11.6, -1.28, 1.28, 1.35];
export const COLUMN = { x: 5.6, z: -2.72 };
export const CRANE = { x: -6.5, rail: 5.25 };

const O = 0.445, DR = 0.47, C = 0.18;
// Three crates on a pallet, turned by r.
const pile = (x, z, r) => {
  const on = (o, y, turn) => ['crate', [mm(x + Math.sin(r) * o), y, mm(z + Math.cos(r) * o)], r + turn];
  return [
    ['pallet', [x, 0.075, z], r],
    on(-0.215, 0.325, 0.01), on(0.215, 0.325, -0.01), on(0, 0.325 + C * 2, 0.1),
  ];
};

const IN = 0.56;                                   // water runs down the track channel between -IN and +IN

export default {
  name: 'Train depot',
  NAMES: { door: ['Depot gate', 'Gate'], pipe: ['Water column', 'Column'] },
  GRID: { x: -12, z: -3.2, dx: 0.08, nx: 320, nz: 80 },
  ROOM: { x0: -12, x1: 12, z0: -3.2, z1: 3.2, h: 6.2 },
  DOOR: { x: 12, z0: -1.9, z1: 1.9, y0: 0, y1: 4.4, end: 13.55, lift: 4.4 },
  WINDOW: { x0: -9.5, x1: 9.5, y0: 3.3, y1: 5.0, z: -3.2 },
  SUN: [0.22, 0.88, -1],
  PIPE: {
    x: COLUMN.x, z: COLUMN.z,
    wheel: [COLUMN.x, 1.25, COLUMN.z + 0.3],
    jet: {
      from: [COLUMN.x + 0.45, 3.55, COLUMN.z + 0.68],
      dir: [0.64, -0.75, 0.16],
      speed: 5.6, spread: 0.14, flow: 0.36, rate: 4500, size: 0.012, mouth: 0.09,
    },
  },
  DRAIN: { x: 10.2, z: 1.55, r: 0.36 },
  PROBE: [9.8, 1.8, -1.2],
  STEPS: [foot],
  // The wheels and outer flanks block water laterally, while the central rail channel (-IN..IN) stays open underneath.
  SOLIDS: [
    ...sides((z) => [
      { name: 'front', box: [at(8.86), at(10.14), ...z(IN, 1.28), hi(1.32)] },
      { name: 'boiler', box: [at(-0.02), at(8.86), ...z(IN, 1.04), hi(3.6)] },
      { name: 'deflector', box: [at(6.62), at(8.86), ...z(1.04, 1.28), hi(3.55)] },
      { name: 'valance', box: [at(-0.02), at(6.62), ...z(1.04, 1.28), hi(1.9)] },
      { name: 'cab', box: [at(-1.94), at(-0.02), ...z(IN, 1.28), hi(3.86)] },
      { name: 'tender', box: [at(-10.02), at(-2.26), ...z(IN, 1.28), hi(3.5)] },
    ]),
    ...G.posts.flatMap((x) => [G.z0 + 0.04, G.z1 - 0.04].map((z) => (
      { name: 'post', box: [mm(x - 0.04), mm(x + 0.04), mm(z - 0.04), mm(z + 0.04), G.top] }
    ))),
    { name: 'bench', box: BENCH },
    { name: 'rack', box: RACK },
    { name: 'coalbin', box: COAL_BIN },
    { name: 'buffer', box: BUFFER },
    { name: 'column', round: [COLUMN.x, COLUMN.z, 0.22, 3.85] },
  ],
  HUNG: [
    [G.x0, G.x1, G.top - 0.08, G.top, G.z0, G.z1],
    [G.x0, G.x1, G.top, G.top + 1.05, G.z0 - 0.03, G.z0],
    [G.x0 - 0.03, G.x0, G.top, G.top + 1.05, G.z0, G.z1],
    ...TREADS.map(([x, y]) => [x, mm(x + G.step[0] + 0.03), mm(y - 0.04), y, G.z0 + 0.08, G.z1 - 0.08]),
    [CRANE.x - 0.3, CRANE.x + 0.3, CRANE.rail, CRANE.rail + 0.45, -3.2, 3.2],
  ],
  // Centre body of the locomotive above the open rail channel (y0 >= 0.56 so water surges straight underneath).
  CUPBOARDS: [
    [at(8.85), at(10.08), hi(0.64), hi(1.84), -IN, IN],
    [at(10.08), at(10.26), hi(0.64), hi(1.32), -IN, IN],
    [at(10.26), at(10.66), hi(0.8), hi(1.24), -1.1, -0.66],
    [at(10.26), at(10.66), hi(0.8), hi(1.24), 0.66, 1.1],
    [at(-1.92), at(8.85), hi(0.54), hi(3.84), -IN, IN],
    [at(7.52), at(8.58), hi(3.84), hi(4.02), -0.32, 0.32],
    [at(-2.24), at(-1.92), hi(0.72), hi(3.24), -0.56, 0.56],
    [at(-10.02), at(-2.24), hi(0.56), hi(3.55), -IN, IN],
    [at(-10.5), at(-10.02), hi(0.64), hi(1.38), -1.1, 1.1],
  ],
  FLOOD: { behind: 3.1, rate: 14, door: 2.85, pipe: 2.9, max: 3.1 },
  LIGHT: { exposure: 1.55, under: 1.95, ambient: 0.9 },
  START: { pos: [11.35, 0.88, -2.15], yaw: 1.88, pitch: 0.06 },
  LAYOUT: [
    // the cardboard robot on the locomotive's front frame deck, looking toward the depot gate
    ['boxbot', [at(9.8), mm(hi(1.84) + 0.2205), 0.0], Math.PI / 2],
    // the rusty anchor, leaning against the south brick wall clear of the steel columns
    anchorAt([7.65, 3.2], Math.PI),
    // on the fitter's workbench along the north wall (including a miniature 1:32 express locomotive)
    ['toolbox', [0.74, 0.9 + 0.176, -2.86], -0.12],
    ['oilcan', [1.18, 0.9 + 0.121, -2.76], 0.45],
    ['steamtrain', [1.84, 0.9 + 0.065, -2.82], 0.08],
    ['hammer', [2.36, 0.9 + 0.015, -2.76], [Math.PI / 2, 0, 0.42]],
    ['lantern', [2.76, 0.9 + 0.15, -2.84], 0.35],
    // along the north aisle: oil drums, water column washdown gear, jerrycans, crates, coal & shovel
    ['wetsign', [7.0, 0.32, -2.62], -0.35],
    ['bucket', [6.35, 0.28, -2.74], 0.4],
    ['oildrum', [4.35, O, -2.82], 0.4],
    ['oildrum', [3.68, O, -2.8], 1.9],
    ['jerrycan', [-0.45, 0.165, -2.88], 0.2],
    ['jerrycan', [-0.05, 0.165, -2.86], -0.1],
    ...pile(-4.45, -2.72, 0.04),
    ['spade', [-5.42, 0.03, -2.14], [Math.PI / 2, 0, -0.5]],
    ['coal', [-5.48, 0.11, -2.55], 0.3],
    ['coal', [-5.52, 0.11, -2.88], 1.8],
    ['coal', [-9.0, 0.11, -2.62], 0.9],
    ['drum', [-9.75, DR, -2.78], 1.4],
    ['drum', [-10.5, DR, -2.75], 0.6],
    // along the south aisle, on the gantry deck, and around the front bay
    ['duck', [0.6, 2.0 + 0.148, 2.65], -2.2],
    ['bucket', [-1.8, 2.0 + 0.28, 2.75], 1.1],
    ['gas', [4.8, 0.28, 2.86], 0.6],
    ['gas', [5.25, 0.28, 2.88], 2.1],
    ...pile(8.85, 2.66, 0.04),
    ['oildrum', [10.15, O, 2.78], 1.1],
    ['oildrum', [10.82, O, 2.75], 2.5],
    ['extinguisher', [11.72, 0.335, 2.45], -Math.PI / 2],
    ['ladder', [-6.65, 0.67, 2.78], 0.12],
    ['handtruck', [-8.25, 0.705, 2.75], Math.PI],
    ['tyre', [-9.35, 0.088, 2.68], [Math.PI / 2, 0, 0]],
    ['barrel', [-10.5, 0.44, 2.65], 0.5],
  ],
  TOSS: ['steamtrain', 'duck', 'coal', 'crate', 'jerrycan', 'oildrum', 'bucket', 'pallet'],
};
