import { anchorAt } from '../../leaning.js';

// Where timber sets hold up the roof, along x.
const props = [-2.7, -1.15, 0.85, 2.45, 3.6];

export default {
  name: 'Coal mine',
  NAMES: { door: ['Dam door', 'Door'], pipe: ['Pump main', 'Pipe'] },
  ROOM: { x0: -4, x1: 4, z0: -3, z1: 3, h: 2.7 },
  DOOR: { x: 4, z0: -0.7, z1: 0.7, y0: 0.1, y1: 2.2, end: 5.55, swing: 1.5, dark: true },
  // An air shaft up to the surface.
  WINDOW: { x0: -0.75, x1: 0.45, z0: -1.05, z1: -0.05, y: 2.7, top: 3.7, bars: 5, bar: 0.05, sky: 9, dust: '.0036' },
  SUN: [0.02, 1, -0.25],
  PIPE: { x: -3.6, z: -1.14, burst: 1.86, valve: 1.15, jet: { side: 0.2 } },
  DRAIN: { x: 0.55, z: 1.75, r: 0.2 },
  ROUGH: 0.012,                                 // how uneven the floor is
  ROCKS: [                                      // rock left standing, floor to roof: x0,x1,z0,z1
    [-4, 4, -3, -2.85], [-4, 4, 2.85, 3], [-4, -3.85, -3, 3], [2.3, 4, -3, -1.4], [1.9, 4, 1.4, 3], [-1.3, -0.1, 1.4, 2.1],
  ],
  STEPS: [[-3.85, -1.2, -2.85, -1.55, 0.45], [-1.2, -0.85, -2.85, -1.55, 0.3], [-0.85, -0.5, -2.85, -1.55, 0.15]],   // loading stage, low enough to clear the pump main
  HEAPS: [[-3.6, 1.75, 1.25, 0.95]],            // loose coal: x, z, radius, height
  HUNG: [...props.map((x) => [x - 0.1, x + 0.1, 2.36, 2.56, -1.5, 1.5]), [-3.6, 4, 2.2, 2.32, -1.2, -1.08]],   // roof beams and the pump main
  SOLIDS: [
    ...props.flatMap((x) => [-1.28, 1.28].map((z) => ({ name: 'prop', round: [x, z, 0.09, 9] }))), { name: 'prop', round: [1.15, 2.4, 0.09, 9] }, { name: 'prop', round: [0.9, -2.2, 0.09, 9] },
    { name: 'buffer', box: [-3.3, -3.12, -0.45, 0.45, 0.5] },
  ],
  PROBE: [0.1, 1.35, 0.5],                        // where reflections are photographed: not right under the shaft
  DRIPS: [[-2.7, 0.35], [-2.1, -0.75], [-1.15, 0.6], [0.85, -0.5], [1.55, 0.9], [2.45, 0.3], [0.3, 2.3], [-1.9, 2.4], [1.4, -1.9]],
  FLOOD: { start: 0.012, behind: 2.1, rate: 2.6, door: 1.98, pipe: 2.06, max: 2.14 },
  LIGHT: { exposure: 2.35, under: 2.8, ambient: 0.45, sigma: [0.62, 0.5, 0.56], scatter: [0.05, 0.062, 0.056] },
  START: { pos: [-2.15, 0.88, 0.8], yaw: -1.42, pitch: -0.1 },
  LAYOUT: [
    ['cart', [0.95, 0.572, 0], 0], ['duck', [0.95, 1.13, 0], 2.2],
    ['crate', [-3.36, 0.63, -2.58], 0.06], ['crate', [-3.38, 0.63, -2.1], -0.08], ['crate', [-3.33, 0.98, -2.4], 0.25], ['barrel', [-2.15, 0.9, -2.4], 0.4], ['lantern', [-1.45, 0.6, -1.8], 0.5], ['jerrycan', [-1.6, 0.62, -2.5], 1.2], ['pick', [-2.45, 0.49, -1.9], [Math.PI / 2, 0, 1.3]],
    ...[-2.62, -2.45, -2.28].map((z) => ['log', [0.75 + z * 0.02, 0.08, z - 0.05], [0, 0, Math.PI / 2]]), ['crate', [1.62, 0.19, -1.75], 0.2], ['bucket', [0.1, 0.29, -1.75], 0.8],
    ['spade', [0.2, 0.04, 1.35], [Math.PI / 2, 0, -1.2]], ['drum', [1.5, 0.48, 1.75], 0.4], ['stool', [-1.75, 0.23, 1.75], 0.3], ['bottle', [-1.7, 0.6, 1.75], 0.6], ['box', [0.35, 0.19, 2.55], 0.5],
    // the cardboard robot beside the track
    ['boxbot', [-0.72, 0.2305, 1.0], -2.1],
    ['coal', [-2.15, 0.12, 1.6], 0], ['coal', [-2.3, 0.12, 0.6], 2], ['coal', [-0.2, 0.12, 0.75], 1], ['coal', [1.75, 0.12, 0.8], 4], ['coal', [-2.05, 0.12, 2.35], 5],
    // the anchor, against the rock behind the logs
    anchorAt([2.27, -2.35], -Math.PI / 2),
  ],
  TOSS: ['coal', 'duck', 'log', 'crate', 'coal', 'jerrycan', 'pick', 'bucket'],
};
