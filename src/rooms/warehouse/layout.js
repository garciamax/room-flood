import { anchorAt } from '../../leaning.js';

// The racks, for the picture and for what they carry: posts at x, between z0 and z1, shelves at these heights.
export const RACKS = [
  { posts: [-3.8, -1.2, 1.4], z0: 2, z1: 2.95, top: 3.1, shelves: [1.55, 2.3], face: 2, aisle: 1.85 },
  { posts: [-1.5, 1.1, 3.7], z0: -2.95, z1: -2, top: 2.3, shelves: [1.55], face: -2, aisle: -1.85 },
];
const post = (x, z, r) => ({ name: 'post', box: [x - 0.05, x + 0.05, z, z + 0.1, r.top], shed: { z: r.aisle } });
const S = 2.47, N = -2.47, A = 1.55, B = 2.3;       // the middle of each rack, and its shelves
const box = 0.176, tote = 0.216, storage = 0.219;   // half their height, and a few millimetres

export default {
  name: 'Warehouse',
  NAMES: { door: ['Roller shutter', 'Shutter'], pipe: ['Sprinklers', 'Rain'] },
  ROOM: { x0: -4, x1: 4, z0: -3, z1: 3, h: 4.2 },
  // A shipping container stands behind the shutter, full to its roof.
  DOOR: { x: 4, z0: -1.3, z1: 1.3, y0: 0, y1: 2.6, end: 5.55, lift: 2.6 },
  WINDOW: { x0: -2, x1: 2, y0: 2.4, y1: 3.6, z: -3 },
  SUN: [0.3, 0.85, -1],
  PIPE: {
    x: -3.86, z: -0.9, wheel: [-3.7, 1.2, -0.9],
    heads: [-2.5, 0, 2.5].flatMap((x) => [[x, 3.56, -1.45], [x, 3.56, 1.45]]),
  },
  DRAIN: { x: 0.2, z: 0, r: 0.2 },
  STEPS: [],
  SOLIDS: [
    ...RACKS.flatMap((r) => r.posts.flatMap((x) => [post(x, r.z0, r), post(x, r.z1 - 0.1, r)])),
    ...[-1.7, 1.7].map((z) => ({ name: 'bollard', round: [3.5, z, 0.09, 1] })),
  ],
  // The shelves: goods stand on them, water rises through them.
  HUNG: RACKS.flatMap((r) => r.shelves.map((y) => [r.posts[0] - 0.05, r.posts.at(-1) + 0.05, y - 0.1, y, r.z0, r.z1])),
  FLOOD: { behind: 2.45, rate: 4, door: 2.4, pipe: 2.9, max: 3.1 },
  LIGHT: { exposure: 1.5, under: 1.9, ambient: 0.9 },
  START: { pos: [-3.1, 0.88, 0.75], yaw: -1.48, pitch: -0.05 },
  LAYOUT: [
    // the long rack: crates and cement below, boxes above
    ['pallet', [-2.5, 0.075, S], 0], ['crate', [-2.5, 0.325, S - 0.21], 0.02], ['crate', [-2.52, 0.325, S + 0.21], -0.02], ['crate', [-2.45, 0.68, S], 0.12],
    ['pallet', [0.1, 0.075, S], 0], ['cement', [-0.15, 0.24, S], 0.03], ['cement', [0.34, 0.24, S], Math.PI], ['cement', [-0.12, 0.425, S], Math.PI + 0.05], ['cement', [0.33, 0.425, S], -0.04],
    ['box', [-3.35, A + box, S], 0.06], ['box', [-2.9, A + box, S - 0.03], -0.05], ['tote', [-1.8, A + tote, S], 0.04],
    ['tote', [-0.7, A + tote, S], -0.05], ['storage', [0.6, A + storage, S], 0.03],
    ['storage', [-3.1, B + storage, S], -0.04], ['box', [-1.95, B + box, S], 0.1], ['box', [-1.93, B + box * 3, S], -0.15], ['tote', [-0.5, B + tote, S], 0.02], ['box', [0.75, B + box, S], 1.5],
    // the low rack under the window
    ['pallet', [-0.2, 0.075, N], 0], ['gas', [-0.55, 0.425, N - 0.1], 0.5], ['gas', [-0.12, 0.425, N + 0.05], 2.2],
    ['oildrum', [1.65, 0.445, N], 0.4], ['oildrum', [2.4, 0.445, N], 1.9],
    ['box', [-0.95, A + box, N], 0.05], ['box', [-0.5, A + box, N + 0.02], -0.08], ['box', [-0.72, A + box * 3, N], 0.2], ['toolbox', [0.4, A + 0.178, N + 0.1], 0.3],
    ['storage', [1.85, A + storage, N], 0], ['tote', [2.95, A + tote, N], 0.05],
    // the aisle and the corners
    ['pallet', [1.95, 0.075, 0.95], 0.25], ['crate', [1.93, 0.325, 0.74], 0.27], ['box', [2.02, 0.32, 1.17], 1.8], ['duck', [1.9, 0.65, 0.73], -1.9],
    ['pallet', [-3.2, 0.075, -2.35], 0.02], ['pallet', [-3.22, 0.222, -2.36], -0.03], ['pallet', [-3.18, 0.369, -2.34], 0.05],
    ['handtruck', [-2.1, 0.705, -2.5], 0.3], ['extinguisher', [-3.75, 0.335, 0], Math.PI / 2],
    // the cardboard robot in front of the low rack
    ['boxbot', [0.95, 0.2205, -1.5], -0.9],
    ['drum', [3.55, 0.47, 2.55], 2.4], ['drum', [2.85, 0.47, 2.62], 0.6], ['jerrycan', [2.35, 0.165, 2.6], 0.4],
    // the anchor, against the wall by the long rack
    anchorAt([-4, 1.35], Math.PI / 2),
  ],
  TOSS: ['duck', 'box', 'tote', 'pallet', 'cement', 'gas', 'crate', 'extinguisher'],
};
