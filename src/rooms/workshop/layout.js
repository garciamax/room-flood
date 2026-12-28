import { anchorAt } from '../../leaning.js';

// A sunlit carpentry workshop: heavy joiner's workbench under the big window, cast-iron table saw,
// wood-turning lathe, a 3-tier cantilever lumber rack along the south wall, two sawhorses holding fresh
// planks in the centre, and a coopered oak timber-soaking trough with a brass tap.
const h = 3.5, X = 4, Z = 3;

export const BENCH = [-1.85, 1.45, -3, -2.18, 0.88];            // main joiner's workbench under the window
export const LATHE = [2.15, 3.65, -3, -2.28, 0.94];             // wood-turning lathe in the northeast corner
export const TABLESAW = [-3.65, -2.35, 0.35, 1.45, 0.88];       // cabinet table saw on the west side
export const TOOLCHEST = [3.42, 4, -1.65, -0.45, 1.05];         // heavy steel tool chest along the east wall
export const SAWDUST = [-3.45, 2.42, 0.88, 0.38];               // golden wood shavings swept into the SW corner

// Cantilever lumber rack along the south wall: depth 0.62 m so rising water lifts planks cleanly shelf by shelf.
export const RACK = {
  posts: [-2.1, -0.2, 1.7], z0: 2.38, z1: 3, top: 2.65, shelves: [0.78, 1.42, 2.06], thick: 0.06,
};
const post = (x) => ({ name: 'rackPost', box: [x - 0.05, x + 0.05, RACK.z1 - 0.14, RACK.z1, RACK.top], shed: { z: RACK.z0 - 0.1 } });

// Coopered oak soaking trough for bending wood staves, already holding water, a soaking board, and a duck.
export const TROUGH = { id: 'trough', at: [-3.05, -2.28], half: [0.82, 0.4], n: 5, rim: 0.82, wall: 0.07, floor: 0.34, slope: 0.09, fill: 0.66 };
export const LEAK = { x: -3.88, z: -0.35, burst: 2.15, valve: 1.25 };

const B = BENCH[4], [S1, S2, S3] = RACK.shelves, RZ = 2.68;
const PLK = 0.02, BM = 0.055, SH = 0.7444;                      // half-heights of plank, beam, and top of sawhorse
const [tx, tz] = TROUGH.at;

export default {
  name: 'Woodshop',
  NAMES: { door: ['Shop door', 'Door'], pipe: ['All the water', 'Water'] },
  ROOM: { x0: -X, x1: X, z0: -Z, z1: Z, h },
  DOOR: { x: X, z0: 0.55, z1: 1.75, y0: 0, y1: 2.25, end: 5.55, swing: 1.65 },
  WINDOW: { x0: -2, x1: 2, y0: 1.05, y1: 2.65, z: -Z },
  SUN: [0.28, 0.72, -1],
  DRAIN: { x: 0.75, z: 0.85, r: 0.2 },
  PROBE: [0.3, 1.5, 0.2],
  BASINS: [TROUGH],
  FIXTURES: [
    {
      id: 'trough', spots: [[tx, 1.12, -2.85, 0.22], [tx, 0.9, tz, 0.35]],
      say: ['Open the trough tap', 'Shut the trough tap'],
      streams: [{ from: [tx, 1.06, -2.62], dir: [0, -1, 0.14], speed: 0.85, spread: 0.03, flow: 0.024, rate: 900, size: 0.009 }],
    },
    {
      id: 'leak', spots: [[LEAK.x + 0.11, LEAK.valve, LEAK.z, 0.2]],
      say: ['Open the valve', 'Close the valve'],
      streams: [{ from: [LEAK.x + 0.05, LEAK.burst, LEAK.z], dir: [1, 0.16, 0.12], speed: 5.8, spread: 0.2, flow: 0.16, rate: 3200, size: 0.0095, mist: 0.3 }],
    },
  ],
  STEPS: [],
  HEAPS: [SAWDUST],
  SOLIDS: [
    { name: 'bench', box: BENCH },
    { name: 'lathe', box: LATHE },
    { name: 'tablesaw', box: TABLESAW },
    { name: 'toolchest', box: TOOLCHEST, shed: { x: TOOLCHEST[0] - 0.1 } },
    ...RACK.posts.map(post),
  ],
  HUNG: [
    ...RACK.shelves.map((y) => [RACK.posts[0] - 0.05, RACK.posts.at(-1) + 0.05, y - RACK.thick, y, RACK.z0, RACK.z1 - 0.14]),
  ],
  FLOOD: { behind: 2.35, rate: 3.4, door: 2.15, pipe: 2.4, max: 2.6, low: 0.7 },
  LIGHT: { exposure: 1.55, under: 1.9, ambient: 0.92 },
  START: { pos: [2.45, 0.88, 1.35], yaw: 0.65, pitch: -0.14 },
  LAYOUT: [
    // --- centre cutting station: two sawhorses carrying freshly sawn planks
    ['sawhorse', [-0.55, 0.373, -0.35], Math.PI / 2],
    ['sawhorse', [0.45, 0.373, -0.35], Math.PI / 2],
    ['plank', [-0.05, SH + PLK + 0.001, -0.5], 0.01],
    ['plank', [-0.05, SH + PLK + 0.001, -0.2], -0.01],
    // --- main joiner's workbench under the sunlit window
    ['lantern', [-1.62, B + 0.148, -2.75], 0.4],
    ['boxbot', [-1.25, B + 0.2205, -2.62], 0.35],
    ['hammer', [-0.82, B + 0.013, -2.42], [Math.PI / 2, 0.4, 0]],
    ['handplane', [-0.42, B + 0.1, -2.52], 0.35],
    ['board', [-0.02, B + 0.022, -2.56], 0.06],
    ['mallet', [0.32, B + 0.037, -2.42], [Math.PI / 2, -0.45, 0]],
    ['tape', [0.34, B + 0.038, -2.76], 0.85],
    ['handsaw', [0.72, B + 0.0215, -2.52], [0, 0.22, Math.PI / 2]],
    ['oilcan', [1.08, B + 0.1195, -2.74], -0.6],
    // --- soaking inside the coopered oak trough
    ['duck', [tx + 0.25, TROUGH.fill + 0.08, tz + 0.02], 0.9],
    ['board', [tx - 0.28, TROUGH.fill + 0.005, tz - 0.02], 0.12],
    // --- 3-tier cantilever lumber rack along the south wall
    // floor under rack: heavy squared oak timbers and logs
    ['beam', [-1.52, BM + 0.002, RZ + 0.04], 0.01], ['beam', [-1.52, BM + 0.002, RZ - 0.12], -0.02],
    ['beam', [-1.52, BM * 3 + 0.003, RZ - 0.04], 0.02],
    ['log', [0.42, 0.076, RZ + 0.06], [0, 0.02, Math.PI / 2]], ['log', [0.42, 0.076, RZ - 0.12], [0, -0.02, Math.PI / 2]],
    // shelf 1: stacked sawn planks & oak beams
    ['plank', [-1.15, S1 + PLK + 0.001, RZ - 0.1], 0.01], ['plank', [-1.15, S1 + PLK * 3 + 0.002, RZ - 0.1], -0.01],
    ['plank', [-1.15, S1 + PLK + 0.001, RZ + 0.14], -0.01],
    ['beam', [0.55, S1 + BM + 0.001, RZ - 0.08], 0.01], ['beam', [0.55, S1 + BM + 0.001, RZ + 0.08], -0.01],
    ['beam', [0.55, S1 + BM * 3 + 0.002, RZ], 0.02],
    // shelf 2: more sawn planks
    ['plank', [-1.15, S2 + PLK + 0.001, RZ - 0.08], -0.01], ['plank', [-1.15, S2 + PLK * 3 + 0.002, RZ - 0.08], 0.02],
    ['plank', [0.65, S2 + PLK + 0.001, RZ - 0.08], 0.01], ['plank', [0.65, S2 + PLK * 3 + 0.002, RZ - 0.08], -0.01],
    ['plank', [0.65, S2 + PLK + 0.001, RZ + 0.15], 0.01],
    // shelf 3: top lumber & crates
    ['plank', [-1.15, S3 + PLK + 0.001, RZ - 0.06], 0.01], ['plank', [-1.15, S3 + PLK * 3 + 0.002, RZ - 0.06], -0.02],
    ['crate', [0.35, S3 + 0.176, RZ], 0.04], ['crate', [1.22, S3 + 0.176, RZ], -0.03],
    // --- stools, buckets, barrels, pallet, crates, ladder, tools around the floor
    ['stool', [-0.6, 0.22, -1.62], 0.3],
    ['stool', [2.75, 0.22, -1.62], 1.1],
    ['bucket', [1.78, 0.276, -2.02], 0.8],
    ['toolbox', [1.45, 0.175, -1.05], -0.4],
    ['pallet', [2.45, 0.073, -0.45], 0.05],
    ['beam', [2.42, 0.144 + BM + 0.002, -0.58], 0.04], ['beam', [2.46, 0.144 + BM + 0.002, -0.32], 0.08],
    ['barrel', [3.25, 0.437, 2.45], 0.5],
    ['crate', [2.42, 0.176, 2.55], 0.08], ['crate', [2.44, 0.528, 2.54], -0.06],
    ['ladder', [1.95, 0.669, 2.18], 0.35],
    ['broom', [-2.52, 0.728, 2.15], 0.4],
    ['extinguisher', [3.72, 0.331, 0.05], -Math.PI / 2],
    ['jerrycan', [3.65, 0.161, -1.95], 0.3],
    // --- on the steel tool chest along the east wall
    ['oilcan', [3.68, TOOLCHEST[4] + 0.1195, -0.75], 1.2],
    ['mallet', [3.66, TOOLCHEST[4] + 0.037, -1.32], [Math.PI / 2, 1.4, 0]],
    // the anchor, against the wall by the trough
    anchorAt([-4, -0.9], Math.PI / 2),
  ],
  TOSS: ['plank', 'beam', 'mallet', 'handplane', 'handsaw', 'sawhorse', 'duck', 'bucket', 'crate', 'oilcan', 'tape', 'stool'],
};
