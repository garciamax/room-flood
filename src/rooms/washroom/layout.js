import { anchorAt } from '../../leaning.js';

// A new bathroom in blue: a walk-in shower behind glass, a marble slab with a sink on the sunny wall, navy
// cupboards with an oak tower of towels. Seen from the door, looking to -x, the shower is ahead, the sink on the
// left and the towels on the right. Right of the door, on the same wall, are the toilet, a small window and a picture.
export const FRONT = -0.55;                       // the plane of the glass and of the cupboards
export const TOWER = { x0: -1.05, z0: -1.1, z1: -0.5, top: 2.3, thick: 0.03 };
export const SHELVES = [0.1, 0.54, 0.98, 1.42, 1.8];   // the tops of its boards
export const CUPBOARD = { z: -0.05, top: 1.95 };  // where the cupboards end and the shower begins
export const GLASS = { x0: -0.6, x1: -0.55, z0: 0.65, z1: 1.9 };   // the fixed pane; the way in is left of z0
export const KERB = [-0.65, -0.5, -0.05, 1.9, 0.1];
export const SHOWER = { x: -1.08, z: 1.3, y: 2.08, mixer: [-1.08, 1.12, 1.82] };
export const CISTERN = [3.8, 4, 0.2, 0.6, 1.15];   // the white box behind the toilet
// On the wall of the door: a white strip behind the toilet, a window of frosted glass in it, navy on both sides.
export const STRIP = { z0: -0.18, z1: 0.98 };
export const PANE = { z0: -0.025, z1: 0.825, y0: 1.28, y1: 2.26 };
export const PANEL = 2.36;                        // how high the navy goes

// The ledge round the bowl is at most 0.11 m wide: the picture of the water reaches no further under a rim.
const SLAB = {
  id: 'sink', at: [0.75, 1.6], half: [0.65, 0.3], n: 14, rim: 0.86, wall: 0.1, floor: 0.74, slope: 0.06, shift: [0, -0.01], fill: 0.83,
};
const LOO = { id: 'toilet', at: [3.46, 0.4], half: [0.26, 0.18], n: 2.5, rim: 0.42, wall: 0.045, floor: 0.2, slope: 0.1, fill: 0.29 };
export const TAP = { x: 0.75, z: 1.848, out: 1.67, y: 0.975 };
export const TRAP = { x: 0.75, z: 1.59, back: 1.73, y: 0.45, low: 0.3 };

const T = TOWER, tx = (T.x0 + FRONT) / 2 + 0.05, tz = (T.z0 + T.z1) / 2, FOLD = 0.0346;
const pile = (k, y, n = 4) => Array.from({ length: n }, (_, i) => (
  [k, [tx + (i % 2) * 0.008, y + FOLD + 0.001 + i * (FOLD * 2 + 0.001), tz - (i % 3) * 0.006], Math.PI / 2 + (i % 2 ? 0.02 : -0.015)]
));

export default {
  name: 'Blue washroom',
  NAMES: { door: ['Flood door', 'Door'], pipe: ['All the water', 'Water'] },
  ROOM: { x0: -1.6, x1: 4, z0: -1.9, z1: 1.9, h: 2.8 },
  DOOR: { x: 4, z0: -1.6, z1: -0.65, y0: 0, y1: 2.1, end: 5.55, swing: 1.72 },
  WINDOW: { x0: 0.35, x1: 2.55, y0: 0.95, y1: 2.4, z: -1.9 },
  SUN: [0.3, 0.95, -1],
  DRAIN: { x: 2.75, z: 1.35, r: 0.2 },
  PROBE: [1.5, 1.5, 0.1],
  BASINS: [SLAB, LOO],
  FIXTURES: [
    {
      id: 'sink', spots: [[TAP.x, 0.99, TAP.z - 0.04, 0.2]],
      say: ['Run the tap', 'Turn off the tap'],
      streams: [{ from: [TAP.x, TAP.y, TAP.out], dir: [0, -1, -0.06], speed: 1.1, spread: 0.02, flow: 0.022, rate: 1500, size: 0.009 }],
    },
    {
      id: 'trap', spots: [[TRAP.x, 0.42, 1.65, 0.26]],
      say: ['Loosen the trap', 'Tighten the trap'],
      streams: [{ from: [TRAP.x, TRAP.y + 0.02, TRAP.back - 0.06], dir: [0.35, 0.3, -1], speed: 3.4, spread: 0.2, flow: 0.06, rate: 1900, size: 0.0085, mist: 0.12 }],
    },
    {
      id: 'shower', spots: [[...SHOWER.mixer, 0.26]],
      say: ['Run the shower', 'Turn off the shower'],
      streams: [{ from: [SHOWER.x, SHOWER.y, SHOWER.z], dir: [0, -1, 0], rose: 0.13, holes: 91, speed: 2, flow: 0.04, rate: 2300, size: 0.0046 }],
    },
    {
      id: 'toilet', spots: [[3.5, 0.45, 0.4, 0.28], [3.8, 1, 0.4, 0.2]],
      say: ['Flush the toilet', 'Stop the toilet'], well: 0.022,
    },
  ],
  STEPS: [KERB, [T.x0, FRONT, T.z0, T.z1, SHELVES[0]]],
  SOLIDS: [
    { name: 'glass', box: [GLASS.x0, GLASS.x1, GLASS.z0, GLASS.z1, 2.8] },
    { name: 'cupboard', box: [-1.6, FRONT, T.z1, CUPBOARD.z, 2.8] },
    { name: 'towerBack', box: [-1.6, T.x0, T.z0, T.z1, 2.8] },
    { name: 'wardrobe', box: [-1.6, FRONT, -1.9, T.z0, 2.8] },
    { name: 'cistern', box: CISTERN },
  ],
  HUNG: [
    ...SHELVES.slice(1).map((y) => [T.x0, FRONT, y - T.thick, y, T.z0, T.z1]),
    [T.x0, FRONT, T.top, 2.8, T.z0, T.z1],
  ],
  FLOOD: { behind: 2, rate: 1.7, door: 1.95, pipe: 2.35, max: 2.6, low: 0.5 },
  LIGHT: { exposure: 1.4, under: 1.9, ambient: 1, sigma: [0.5, 0.17, 0.1], scatter: [0.02, 0.09, 0.15] },
  START: { pos: [2.75, 0.88, 0.1], yaw: 1.6, pitch: -0.16 },
  LAYOUT: [
    // --- the towel tower, from the top
    ...pile('whitetowel', SHELVES[4]), ['agave', [tx, SHELVES[3] + 0.103, tz], 0.3],
    ...pile('bluetowel', SHELVES[2]), ...pile('bluetowel', SHELVES[1]), ['weavebox', [tx, SHELVES[0] + 0.136, tz], Math.PI / 2],
    // --- on the marble
    ['callas', [1.348, 0.862 + 0.3808, 1.6], 0.5], ['soappump', [0.98, 0.862 + 0.087, 1.85], Math.PI - 0.1], ['soap', [0.45, 0.878, 1.85], 0.1],
    // --- the plumber has just left
    ['toolcaddy', [-0.1, 0.177, -0.32], 1.2], ['plunger', [0.28, 0.212, -0.55], 0.4], ['wrench', [0.62, 0.012, 0.72], 0.7],
    ['torch', [0.3, 0.034, 1.25], 2.4],
    ['duck', [-1.2, 0.145, 0.35], 1.9],
    ['roll', [3.9, 0.053, -0.12], 0], ['roll', [3.88, 0.053, -0.24], 1], ['roll', [3.89, 0.156, -0.18], 2],
    ['agave', [3.9, CISTERN[4] + 0.102, 0.5], 1.9],
    anchorAt([3, -1.9]),
  ],
  TOSS: ['bluetowel', 'duck', 'plunger', 'wrench', 'soappump', 'roll', 'torch', 'callas', 'toolcaddy'],
};
