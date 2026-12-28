// The wheelhouse of an old steamer under way: the wheel stands behind the compass, before a wide window over the bow.
// The sea gets in through the door to the deck, through a fire main, and up the speaking tube from the engine room.
const h = 2.75;

export const WHEEL = { x: 0.7, y: 1.16, z: -0.5 };                   // its axle
export const STAND = { x: [0.54, 0.86], z: [-0.98, -0.66], top: 1.34 };   // the post that carries it
export const COMPASS = { x: 0.7, z: -1.62, r: 0.2, top: 1.16 };
export const TELEGRAPH = { x: 1.72, z: -0.95, r: 0.15, top: 1.36 };
export const TUBE = { x: -0.25, z: -0.98, r: 0.06, top: 1.3, reach: 0.17 };   // reach: from the pipe to its mouth
export const TABLE = { x: [-2.6, -1.82], z: [-0.95, 0.85], top: 0.9 };
export const SHELF = { x: [-2.6, -2.36], z: [-0.8, 0.7], top: 1.5, t: 0.028 };
export const BENCH = { x: [-1.2, 1.5], z: [1.74, 2.3], top: 0.46 };
export const MAIN = { x: -2.48, z: 1.75, burst: 1.95, valve: 1.15 };
export const PORTS = [['w', 1.25], ['e', 1.6], ['e', -1.15]];        // round windows: in which wall, and where along it
export const PORT = { y: 1.62, r: 0.17 };

const HALF = {
  anchor: 0.649, barrel: 0.4356, binoculars: 0.0342, boxbot: 0.2195, bucket: 0.2749, captaincap: 0.0665, casebook: 0.0338, chest: 0.272,
  crate: 0.1748, hawser: 0.0925, cup: 0.0337, lantern: 0.1471, ledger: 0.0277, spyglass: 0.029, tugboat: 0.1,
};
const on = (y, ...rows) => rows.map(([k, x, z, r = 0]) => [k, [x, y + HALF[k] + 0.001, z], r]);

// The anchor leans against the wall beside the window. It stands on one side of its pointed crown: TILT is the
// slope of that, LEAN is towards the wall, and FOOT is where the point of the crown touches the floor.
const TILT = 0.394, LEAN = 0.2, FOOT = [-2.2, -2.3 + 1.207 * Math.sin(LEAN) + 0.024], UP = HALF.anchor * Math.cos(TILT);
const anchor = ['anchor', [
  FOOT[0] + HALF.anchor * Math.sin(TILT), UP * Math.cos(LEAN) + 0.023 * Math.sin(LEAN) + 0.004, FOOT[1] - UP * Math.sin(LEAN),
], [-LEAN, 0, -TILT]];

const box = ({ x, z, top }) => [...x, ...z, top], round = ({ x, z, r, top }) => [x, z, r, top];
export default {
  name: 'Wheelhouse',
  NAMES: { door: ['Deck door', 'Door'], pipe: ['All the water', 'Water'] },
  ROOM: { x0: -2.6, x1: 4, z0: -2.3, z1: 2.3, h },
  DOOR: { x: 4, z0: -0.15, z1: 0.8, y0: 0.12, y1: 2.05, end: 5.55, swing: 1.72 },
  WINDOW: { x0: -1.35, x1: 2.75, y0: 1.04, y1: 2.24, z: -2.3 },
  SUN: [0.3, 0.6, -1],
  DRAIN: { x: 2.35, z: 0.7, r: 0.2 },
  PROBE: [0.7, 1.55, 0.5],
  HELM: { prop: 'helm' },
  FIXTURES: [
    {
      id: 'tube', spots: [[TUBE.x, TUBE.top, TUBE.z + TUBE.reach * 0.6, 0.2]], say: ['Unplug the speaking tube', 'Plug the speaking tube'],
      streams: [{ from: [TUBE.x, TUBE.top + 0.02, TUBE.z + TUBE.reach + 0.02], dir: [0, 0.55, 1], speed: 1.9, spread: 0.06, flow: 0.03, rate: 1300, size: 0.0105 }],
    },
    {
      id: 'main', spots: [[MAIN.x + 0.11, MAIN.valve, MAIN.z, 0.2]], say: ['Open the fire main', 'Close the fire main'],
      streams: [{ from: [MAIN.x + 0.05, MAIN.burst, MAIN.z], dir: [1, 0.2, -0.3], speed: 5.6, spread: 0.2, flow: 0.15, rate: 3200, size: 0.0095, mist: 0.3 }],
    },
  ],
  STEPS: [],
  SOLIDS: [
    { name: 'stand', box: box(STAND) },
    { name: 'compass', round: round(COMPASS) },
    { name: 'telegraph', round: round(TELEGRAPH) },
    { name: 'tube', round: round(TUBE) },
    { name: 'table', box: box(TABLE) },
    { name: 'bench', box: box(BENCH) },
  ],
  HUNG: [[...SHELF.x, SHELF.top - SHELF.t, SHELF.top, ...SHELF.z]],
  FLOOD: { behind: 2.05, rate: 2.4, door: 1.95, pipe: 2.25, max: 2.45 },
  LIGHT: { exposure: 1.2, under: 1.8, ambient: 0.9 },
  START: { pos: [2.1, 0.88, 1.4], yaw: 0.78, pitch: -0.12 },
  LAYOUT: [
    ['helm', [WHEEL.x, WHEEL.y, WHEEL.z], 0],
    anchor,
    ...on(0, ['hawser', -1.13, -1.92, 0.4], ['chest', 2.05, -1.96, 0.03], ['crate', 3.4, -1.98, -0.05], ['barrel', 3.55, 1.82, 0.7], ['bucket', 2.8, 1.98, 0.5]),
    // the chart table: the cardboard robot keeps the watch
    ...on(TABLE.top, ['boxbot', -2.27, -0.66, 1.25], ['captaincap', -2.02, 0.68, 0.9], ['binoculars', -2.05, -0.3, 0.5], ['spyglass', -1.98, 0.32, 1.35], ['lantern', -2.46, 0.7, 0.3], ['cup', -2.4, 0.4, 2]),
    ...on(SHELF.top, ['casebook', -2.47, -0.5, Math.PI / 2], ['ledger', -2.47, 0.45, Math.PI / 2 + 0.05], ['tugboat', -2.47, -0.02, Math.PI / 2]),
    ['lifebuoy', [1.02, BENCH.top + 0.426, 2.185], [0.07, 0, 0]],
  ],
  TOSS: ['captaincap', 'lifebuoy', 'spyglass', 'duck', 'crate', 'bucket', 'hawser', 'tugboat', 'barrel'],
};
