import { anchorAt } from '../../leaning.js';
import { standing } from '../../rails.js';

// The loft: a bed on top, stairs of drawers at one end and a slide at the other. The pipe bursts above it.
export const LOFT = { x0: -4, x1: -2.2, z0: -3, z1: -1.5, top: 1.2, bed: -2.1, mattress: 1.4 };
export const SLIDE = { x0: -2.2, x1: -0.4, z0: -2.1, z1: -1.55, low: 0.05, rail: 0.15 };
export const STAIRS = [0.96, 0.72, 0.48, 0.24].map((t, i) => [-4, -3.4, -1.5 + i * 0.25, -1.25 + i * 0.25, t]);
// x: where its sides stand, each 5 cm thick
export const SHELF = { x: [-3.2, -2.2, -1.25], end: -1.2, z0: 2.6, z1: 3, base: 0.1, boards: [0.59, 1.15], t: 0.04 };
export const DRESSER = [3.45, 4, -1.15, 0.15, 0.85];
export const TRAIN = { at: [0.55, 0.95], half: [1.3, 0.8], r: 0.6, speed: 0.4 };
export const RAIL = 0.012, MAT = 0.006;           // how high the rails and the play mat are

const { x0, x1, z0, z1, top, bed, mattress } = LOFT, L = SLIDE, S = SHELF, C = 0.0232;
const cars = standing(TRAIN, 1.75, [
  ['loco', 0.104, RAIL + 0.0657], ['gondola', 0.101, RAIL + 0.0385],
  ['coach', 0.106, RAIL + 0.0555], ['caboose', 0.086, RAIL + 0.0665],
], 0.004);
// Letter cubes: [colour, x, y of what they stand on, z, turn]
const cubes = (...rows) => rows.map(([c, x, y, z, r = 0]) => [`cube${c}`, [x, y + C, z], r]);
const [, [gx, , gz], gr] = cars[1];               // two of them ride in the open wagon
const riding = (c, d) => [c, gx + Math.cos(gr) * d, RAIL + 0.037, gz - Math.sin(gr) * d, gr];
const up = (n) => n * C * 2;
const T = [2.7, -1.75], TOP = 0.4702;             // the tea table

export default {
  name: 'Kids room',
  ROOM: { x0: -4, x1: 4, z0: -3, z1: 3, h: 3 },
  DOOR: { x: 4, z0: 0.9, z1: 1.9, y0: 0, y1: 2.1, end: 5.55, swing: 1.72 },
  WINDOW: { x0: -1.3, x1: 1.3, y0: 1, y1: 2.5, z: -3 },
  PIPE: { x: -3.88, z: -1.85, burst: 2.25, valve: 1.8, jet: { rise: 0.1, side: 0, speed: 3, flow: 0.17, rate: 3200 } },
  DRAIN: { x: -1.75, z: 0.75, r: 0.2 },
  TRAIN,
  STEPS: [...STAIRS, [x0, x1, z0, z1, top], [x0, x1 - 0.05, z0, bed, mattress]],
  // The slide, its two sides, and the last bit where it runs out flat.
  RAMPS: [
    [L.x0, L.x1, L.z0, L.z1, top, L.low],
    ...[[L.z0 - 0.05, L.z0], [L.z1, L.z1 + 0.05]].map(([a, b]) => [L.x0, L.x1, a, b, top + L.rail, L.low + L.rail]),
  ],
  SOLIDS: [
    { name: 'headboard', box: [x1 - 0.05, x1, z0, bed, 1.7] },
    { name: 'guard', box: [-3.4, x1, z1 - 0.05, z1, 1.5] },
    { name: 'dresser', box: DRESSER },
    { name: 'shelf', box: [S.x[0], S.end, S.z0, S.z1, S.base] },
    ...S.x.map((x) => ({ name: 'side', box: [x, x + 0.05, S.z0, S.z1, S.boards[1]], shed: { z: 2.5 } })),
  ],
  HUNG: S.boards.map((y) => [S.x[0], S.end, y - S.t, y, S.z0, S.z1]),
  FLOOD: { behind: 2, rate: 2.4, door: 1.95, pipe: 2.1, max: 2.6 },
  LIGHT: { exposure: 1.35, under: 1.75, ambient: 1 },
  START: { pos: [2.55, 0.88, 2.35], yaw: 0.86, pitch: -0.2 },
  LAYOUT: [
    ...cars, ...cubes(riding('red', -0.05), riding('yellow', 0.008), riding('green', 0.058)),
    // the town on the play mat
    ['dumptruck', [0.2, MAT + 0.088, 1.22], 2.9], ['schoolbus', [0.72, MAT + 0.0725, 0.68], 0.12], ['dumpstertruck', [1.12, MAT + 0.1025, 1.16], -2.5],
    ...cubes(
      ['wood', -0.12, MAT, 0.72, 0.1], ['blue', -0.07, MAT, 0.725, 0.05], ['red', -0.095, MAT + up(1), 0.722, 0.2],
      ['yellow', 0.3, MAT, 0.86, 0.4], ['green', 0.302, MAT + up(1), 0.862, 0.1], ['wood', 0.3, MAT + up(2), 0.86, 0.7], ['blue', 0.301, MAT + up(3), 0.86, 0.3],
      ['red', 0.62, MAT, 1.02, 0.9], ['wood', 0.74, MAT, 1.1, 0.2], ['blue', 1.3, MAT, 0.72, 1.1], ['green', 0.5, MAT, 1.3, 2.3],
      // spilled on the floor, in front of the shelf
      ['yellow', -1.15, 0, 1.9, 0.5], ['red', -1.42, 0, 2.12, 1.3], ['blue', -1.02, 0, 2.2, 0.8], ['wood', -1.3, 0, 1.72, 2], ['green', -0.86, 0, 2.02, 0.2],
      // up on the loft, where the water starts
      ['red', -2.62, top, -1.72, 0.3], ['blue', -2.5, top, -1.9, 1], ['wood', -2.8, top, -1.95, 0.6], ['yellow', -2.42, top, -1.72, 0.1],
    ),
    ['starball', [-0.45, 0.111, -0.4], 0.8], ['rings', [-1.05, 0.1172, 1.0], 0],
    // the Maus lies in wait for the train; `hangar` has the real one
    ['maus', [1.3, 0.078, -0.4], Math.PI + 0.5],
    // the cardboard robot watches the train
    ['boxbot', [0.3, 0.2205, -0.8], 0.55],
    // on the loft
    ['pillow', [-3.6, mattress + 0.05, -2.56], Math.PI / 2 + 0.1], ['duck', [-3.02, top + 0.144, -1.78], 1.9], ['book', [-2.85, mattress + 0.0095, -2.45], 0.5],
    // the tea party
    ['kidtable', [T[0], 0.2355, T[1]], 0], ['kidchair', [T[0], 0.2655, T[1] - 0.47], 0], ['kidchair', [T[0] - 0.1, 0.2655, T[1] + 0.55], Math.PI + 0.35],
    ['teddy', [T[0], 0.27 + 0.192, T[1] - 0.455], 0],
    ['teapot', [T[0] - 0.02, TOP + 0.083, T[1] + 0.02], 1.2], ['cup', [T[0] + 0.12, TOP + 0.034, T[1] - 0.15], 0.6], ['cup', [T[0] - 0.2, TOP + 0.034, T[1] + 0.13], 2.4], ['plate', [T[0] + 0.24, TOP + 0.0095, T[1] + 0.08], 0],
    // the shelf: bottom, middle, top
    ['basket', [-2.9, S.base + 0.06, 2.8], 0], ['duck', [-2.45, S.base + 0.144, 2.78], Math.PI + 0.3], ['basket', [-1.5, S.base + 0.06, 2.8], 0], ['ball', [-1.95, S.base + 0.111, 2.78], 0.4],
    ['schoolbus', [-2.75, S.boards[0] + 0.0725, 2.78], 0.1], ['rings', [-1.45, S.boards[0] + 0.1172, 2.78], 0], ['dumptruck', [-1.88, S.boards[0] + 0.088, 2.78], Math.PI - 0.2],
    ['yacht', [-2.9, S.boards[1] + 0.208, 2.8], 0.1], ['book', [-1.5, S.boards[1] + 0.0095, 2.8], 1.7], ['book', [-1.51, S.boards[1] + 0.028, 2.8], 1.5],
    ['teddy', [-2.2, S.boards[1] + 0.192, 2.8], Math.PI], ['pizzatruck', [-1.84, S.boards[1] + 0.0745, 2.8], 0.06],
    // the dresser and the corners
    ['liner', [3.72, 0.85 + 0.0795, -0.2], Math.PI / 2], ['plant', [3.55, 0.421, 2.6], 1], ['ukulele', [3.72, 0.85 + 0.026, -0.8], [-Math.PI / 2, 0.25, 0]],
    ['kidchair', [-3.75, 0.2655, 0.5], Math.PI / 2 - 0.2], ['hamper', [-3.6, 0.1095, 1.6], 1.5],
    ['pillow', [0.1, 0.05, 2.7], 0.05], ['pillow', [-0.62, 0.05, 2.62], 0.5], ['book', [0.62, 0.0095, 2.45], 0.9], ['duck', [1.2, 0.144, 2.72], 2.6],
    // the anchor, against the wall behind the tea party
    anchorAt([1.75, -3]),
  ],
  TOSS: ['starball', 'cubered', 'teddy', 'boxbot', 'dumptruck', 'cubeblue', 'duck', 'schoolbus', 'cubeyellow', 'dumpstertruck', 'pizzatruck', 'pillow',
    'rings', 'cubegreen', 'maus'],
};
