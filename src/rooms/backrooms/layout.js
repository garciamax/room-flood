import { anchorAt } from '../../leaning.js';

// Level 0 — The Backrooms: damp mustard carpet, humming fluorescent drop-ceiling panels, and a maze of
// mono-yellow partition walls and square columns. Flood water rushes out of a dark service corridor, splitting
// around the partitions, while a broken ceiling tile bay pours from above alongside overhead fire sprinklers.
const h = 2.8;

// Partition walls and square structural columns, all aligned to 0.08 m water-grid cells.
export const PARTITIONS = [
  // NW L-wall framing the north-west alcove and west portal
  [-1.68, -1.44, -4.4, -1.44],
  [-3.6, -1.68, -1.68, -1.44],
  // SW partition wall below the wide west portal
  [-1.68, -1.44, 1.44, 4.4],
  // NE L-wall framing the north-east corridor
  [1.2, 1.44, -4.4, -1.92],
  [1.44, 3.6, -2.16, -1.92],
  // SE free-standing wing wall creating the south corridor
  [0.8, 3.44, 2.08, 2.32],
];

export const COLUMNS = [
  // East gallery column, off-center in front of the service door to split the floodwave
  [2.48, 2.96, -1.04, -0.56],
  // West gallery column beside the collapsed ceiling leak
  [-3.76, -3.28, 0.48, 0.96],
  // North bay column between the NW and NE partition walls
  [-0.48, 0.0, -3.2, -2.72],
];

// Wide drywall header beams spanning the Backrooms portal openings.
export const HEADERS = [
  [-1.68, -1.44, 2.24, h, -1.44, 1.44],
  [3.6, 5.6, 2.24, h, -2.16, -1.92],
  [3.44, 5.6, 2.24, h, 2.08, 2.32],
];

// Collapsed acoustic ceiling tile bay where the burst overhead pipe pours down.
export const HOLE = { x0: -3.2, x1: -2.2, z0: -0.9, z1: 0.0 };

// Wall riser shutoff valves for the ceiling leak and overhead sprinklers.
export const VALVES = {
  ceiling: [-1.34, 1.22, -1.96],
  sprinklers: [1.62, 1.22, -1.82],
};

// Overhead sprinkler head locations.
export const SPRINKLERS = [
  [1.8, 2.74, 0.72],
  [-0.2, 2.74, 2.72],
];

const DESK = 0.771;
const HALF = {
  bleach: 0.1469, box: 0.1709, boxbot: 0.2195, bucket: 0.2749, casebook: 0.0338,
  chair: 0.4782, desk: 0.385, duck: 0.1428, extinguisher: 0.3296, greenchair: 0.5293,
  ladder: 0.6675, lantern: 0.1471, ledger: 0.0277, milkcrate: 0.1321, mug: 0.0868,
  spray: 0.1143, toolbox: 0.1736, tote: 0.2116, trashbag: 0.2875, wetsign: 0.3148,
};
const on = (y, ...rows) => rows.map(([k, x, z, r = 0]) => [k, [x, y + HALF[k] + 0.001, z], r]);

export default {
  name: 'Backrooms',
  NAMES: { door: ['Exit door', 'Door'], pipe: ['Ceiling leaks', 'Leaks'] },
  GRID: { x: -5.6, z: -4.4, dx: 0.08, nx: 160, nz: 110 },
  ROOM: { x0: -5.6, x1: 5.6, z0: -4.4, z1: 4.4, h },
  // Heavy steel service door leading to a dark flooded Backrooms corridor.
  DOOR: { x: 5.6, z0: -0.64, z1: 0.64, y0: 0, y1: 2.24, end: 7.12, swing: 1.72, dark: true },
  // Windowless fluorescent ceiling lighting: full-room overhead pass with zero outdoor dust shafts.
  WINDOW: { x0: -5.44, x1: 5.44, z0: -4.24, z1: 4.24, y: h, top: h + 0.04, bars: 1, bar: 0.001, sky: 0, dust: '0.' },
  SUN: [0.06, 1, -0.08],
  DRAIN: { x: 0.64, z: -0.56, r: 0.28 },
  PROBE: [-0.08, 1.45, 0.04],
  FIXTURES: [
    {
      id: 'ceiling',
      spots: [[...VALVES.ceiling, 0.35]],
      say: ['Open the ceiling leak', 'Shut the ceiling leak'],
      streams: [
        { from: [-2.78, 2.75, -0.48], dir: [0.16, -1, 0.12], speed: 4.2, spread: 0.14, flow: 0.22, rate: 3000, size: 0.012, mist: 0.16 },
        { from: [-2.56, 2.75, -0.35], dir: [-0.2, -1, -0.14], speed: 3.6, spread: 0.2, flow: 0.12, rate: 1600, size: 0.01, mist: 0.12 },
      ],
    },
    {
      id: 'sprinklers',
      spots: [[...VALVES.sprinklers, 0.35]],
      say: ['Turn on the sprinklers', 'Shut off the sprinklers'],
      streams: SPRINKLERS.map(([x, y, z]) => ({
        from: [x, y, z], dir: [0, -1, 0], rose: 0.14, holes: 24, speed: 3.2, flow: 0.11, rate: 1600, size: 0.008,
      })),
    },
  ],
  // Steady ceiling drips from water-stained acoustic tiles across the maze.
  DRIPS: [[-2.7, -0.45], [-2.9, -0.6], [1.75, 0.65], [-0.4, -1.9], [3.8, -3.1], [-4.2, 2.4]],
  STEPS: [],
  SOLIDS: [
    ...PARTITIONS.map((b, i) => ({ name: `wall${i}`, box: [...b, h] })),
    ...COLUMNS.map((b, i) => ({ name: `column${i}`, box: [...b, h] })),
  ],
  HUNG: HEADERS,
  FLOOD: { behind: 2.55, rate: 8.5, door: 2.05, pipe: 2.2, max: 2.38 },
  LIGHT: {
    exposure: 1.18, under: 1.9, ambient: 0.78,
    sigma: [0.42, 0.38, 0.68], scatter: [0.09, 0.105, 0.055],
  },
  START: { pos: [-0.95, 0.88, 0.96], yaw: -1.32, pitch: -0.06 },
  LAYOUT: [
    // central hub: wet floor signs, rubber duck by the drain
    ...on(0, ['wetsign', -1.02, -0.68, 0.45], ['wetsign', 2.08, -0.25, -0.65], ['duck', 0.24, -0.82, -0.7]),
    // under the collapsed ceiling tile in the west hall: bucket, stepladder, toolbox, maintenance bin
    ...on(0, ['bucket', -2.72, -0.45, 0.3], ['ladder', -2.55, 0.62, 0.38], ['toolbox', -3.28, -0.28, -0.35], ['tote', -5.0, 0.95, 0.08]),
    // abandoned lonely chair facing the wall and archive boxes in the NW alcove
    ...on(0, ['chair', -2.55, -3.55, 3.05], ['box', -4.85, -3.65, 0.06], ['box', 2.85, -3.75, -0.15]),
    ...on(0.343, ['box', -4.83, -3.63, -0.12]),
    // lonely office desk in the south corridor behind the SE wing wall
    ...on(0, ['desk', 2.1, 2.82, Math.PI], ['greenchair', 2.08, 3.68, 3.0]),
    ...on(DESK, ['casebook', 1.75, 2.78, 0.18], ['mug', 2.45, 2.84, 0.8], ['lantern', 2.55, 2.66, -0.5]),
    ...on(DESK + 0.068, ['ledger', 1.76, 2.78, -0.12]),
    // janitor gear abandoned near the east service door and SW corridor
    ...on(0, ['extinguisher', 5.25, -1.25, -Math.PI / 2], ['trashbag', 4.82, 1.52, 0.5], ['bleach', 4.48, 1.7, 0.9], ['spray', 4.26, 1.66, -0.4], ['milkcrate', -2.55, 3.65, 0.2]),
    // the cardboard robot peering around the end of the SE partition wall
    ...on(0, ['boxbot', 0.48, 2.05, 2.65]),
    // the rusty anchor, leaning inexplicably against the yellow north wall
    anchorAt([0.15, -4.4]),
  ],
  TOSS: ['duck', 'wetsign', 'bucket', 'box', 'chair', 'toolbox', 'trashbag', 'extinguisher'],
};
