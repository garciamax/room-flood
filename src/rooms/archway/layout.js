import { anchorAt } from '../../leaning.js';

// A city courtyard behind an old apartment house, reached through a passage under it. The street gate is in the
// east, at the end of the passage; the flood comes in there. Houses close the yard on three sides, and a brick
// fire wall on the fourth. All edges lie on the 0.08 m grid of the water.
export const YARD = { x0: -7.2, x1: 1.6, z0: -4.8, z1: 4.8, sky: 6.4 };
export const PASSAGE = { x0: 1.6, x1: 7.2, z: 1.92, spring: 3.04, h: 4 };
export const FIREWALL = 4.4;                       // the height of the brick wall in the west

// The entrance of the house: a landing against the north wall, with steps down to the east.
export const PORCH = { x0: -3.2, x1: -1.6, z0: -4.8, z1: -3.6, top: 0.45, roof: 3.04 };
const P = PORCH, TREAD = 0.32;
export const TREADS = [1, 2].map((i) => (
  [P.x1 + (i - 1) * TREAD, P.x1 + i * TREAD, P.z0, P.z1, 0.45 - i * 0.15]
)).map((r) => r.map((v) => Math.round(v * 1000) / 1000));

export const PAVEMENT = [-7.2, 1.6, 4.16, 4.8, 0.12];   // along the south wall
export const TREE = { x: -6.08, z: -3.52, r: 0.2 };
export const BOLLARDS = [[1.84, -1.72], [1.84, 1.72], [5.04, -1.76], [5.04, 1.76]].map(([x, z]) => [x, z, 0.13, 0.62]);
export const HOLE = { x: -0.4, z: 1.2, r: 0.3 };   // the open manhole
export const HYDRANT = [0.72, 1.12, -4.66];        // the wheel that lets the street main into it
export const DOWNPIPE = { x: -3.12, z: 4.7, y: 2.72, clean: [-3.12, 1.32, 4.66] };
export const WEATHER = [-0.72, 1.62, -4.76];       // a weather dial on the wall: it makes the rain

// Things on the ground at y, by half their height.
const HALF = {
  ball: 0.111, beerbottle: 0.1283, bottle: 0.1372, box: 0.1709, boxbot: 0.2195, broom: 0.7268, bucket: 0.2749,
  chair: 0.4782, crate: 0.1748, duck: 0.1428, dumpster: 0.675, kickscooter: 0.4735, milkcrate: 0.1321, pallet: 0.072, plant: 0.4206,
  sedan: 0.71, stool: 0.2187, trafficcone: 0.25, trashbag: 0.2875, wetsign: 0.3148,
};
const on = (y, ...rows) => rows.map(([k, x, z, r = 0]) => [k, [x, y + HALF[k] + 0.002, z], r]);
const RAIN = [[-5, -2.55], [-5, 2.55], [-0.65, -2.55], [-0.65, 2.55]];

export default {
  name: 'Archway',
  NAMES: { door: ['Street gate', 'Gate'], pipe: ['All water', 'Water'] },
  GRID: { x: -7.2, z: -4.8, dx: 0.08, nx: 200, nz: 120 },
  ROOM: { x0: -7.2, x1: 7.2, z0: -4.8, z1: 4.8, h: PASSAGE.h },
  // The house over the passage, left and right of it.
  ROCKS: [[1.6, 7.2, -4.8, -1.92], [1.6, 7.2, 1.92, 4.8]],
  DOOR: { x: 7.2, z0: -1.6, z1: 1.6, y0: 0, y1: 3.2, end: 8.72, swing: 1.6 },
  // The open sky: a hole as large as the yard, without bars. y and top are the height where the sky begins.
  WINDOW: { x0: -7.2, x1: 1.6, z0: -4.8, z1: 4.8, y: YARD.sky - 0.04, top: YARD.sky, bars: 1, bar: 0.001, sky: 3, dust: '0.' },
  SUN: [-0.5, 1, 0.24],
  PIPE: {
    x: HOLE.x, z: HOLE.z, wheel: HYDRANT,
    jet: { from: [HOLE.x, 0.06, HOLE.z], dir: [0.04, 1, -0.03], speed: 7.4, spread: 0.15, flow: 0.32, rate: 2900, size: 0.0155, mouth: 0.16, mist: 0.2 },
  },
  FIXTURES: [
    {
      id: 'downpipe', spots: [[...DOWNPIPE.clean, 0.3]],
      say: ['Let the downpipe run', 'Block the downpipe'],
      streams: [{ from: [DOWNPIPE.x + 0.12, DOWNPIPE.y, 4.5], dir: [0.5, -0.55, -1], speed: 2.6, spread: 0.1, flow: 0.14, rate: 1500, size: 0.011, mist: 0.08 }],
    },
    {
      id: 'rain', spots: [[...WEATHER, 0.28]],
      say: ['Make it rain', 'Stop the rain'],
      streams: RAIN.map(([x, z]) => (
        { from: [x, YARD.sky - 0.15, z], dir: [0, -1, 0], rose: 2.1, holes: 420, speed: 7.5, flow: 0.03, rate: 620, size: 0.0056 }
      )),
    },
  ],
  DRAIN: { x: -3.2, z: 0, r: 0.34 },
  PROBE: [-2.4, 1.7, 0.4],
  STEPS: [[P.x0, P.x1, P.z0, P.z1, P.top], ...TREADS, PAVEMENT],
  SOLIDS: [
    { name: 'tree', round: [TREE.x, TREE.z, TREE.r, YARD.sky] },
    ...BOLLARDS.map((r) => ({ name: 'bollard', round: r })),
  ],
  HUNG: [[P.x0 - 0.16, P.x1 + 0.16, P.roof, P.roof + 0.08, P.z0, P.z1 + 0.08]],
  FLOOD: { behind: 2.95, rate: 14, door: 2.6, pipe: 2.6, max: 2.8 },
  LIGHT: { exposure: 1, under: 1.6, ambient: 0.9, sigma: [0.52, 0.47, 0.62], scatter: [0.08, 0.084, 0.064] },
  START: { pos: [-5.3, 0.88, 0.75], yaw: -1.5, pitch: -0.02 },
  LAYOUT: [
    // the old car, parked along the south pavement under the torn downpipe
    ...on(0, ['sedan', -3.75, 3.12, 0.02]),
    // by the entrance
    ...on(P.top, ['plant', -2.95, -4.35, 0.3], ['broom', -1.85, -4.68, 0]),
    ...on(0, ['chair', 0.1, -4.35, 0.2], ['stool', -0.35, -4.1, 0.6], ['ball', -4.6, -2.3]),
    // under the fire wall
    ...on(0, ['dumpster', -6.5, -0.45, Math.PI / 2], ['dumpster', -6.52, -1.95, Math.PI / 2 + 0.06]),
    ...on(0, ['trashbag', -6.75, 0.75, 0.4], ['trashbag', -6.3, 1.05, 2.1], ['box', -6.85, 1.6, 0.2], ['bottle', -5.7, -1.3, 1]),
    // round the manhole and in the passage
    ...on(0, ['duck', -1.6, 0.4, -0.7], ['boxbot', 1.25, -2.6, -2.4], ['crate', 4.1, 1.55, 0.05], ['milkcrate', 3.45, 1.6, 0.3], ['bucket', 4.75, -1.5, 0.8]),
    ...on(0, ['trafficcone', 0.3, 0.7, 0.3], ['trafficcone', -1.15, 1.7, 1], ['kickscooter', -4.3, -4.3, 0.1]),
    anchorAt([1.6, -3.7], -Math.PI / 2),
  ],
  TOSS: ['duck', 'ball', 'trafficcone', 'crate', 'trashbag', 'kickscooter', 'box', 'bucket', 'chair'],
};
