import { anchorAt } from '../../leaning.js';

// The rounded foot of the channel: x0,x1,z0,z1, height at z0, height at z1.
const curve = [0.5, 0.63, 0.77, 0.9].map((z) => [z, 0.18 * ((z - 0.5) / 0.4) ** 2]);
const banks = curve.slice(1).flatMap(([z, y], i) => [[-4, 4, curve[i][0], z, curve[i][1], y], [-4, 4, -z, -curve[i][0], y, curve[i][1]]]);

export default {
  name: 'Sewer',
  NAMES: { door: ['Sluice gate', 'Gate'], pipe: ['Storm pipe', 'Pipe'] },
  ROOM: { x0: -4, x1: 4, z0: -3, z1: 3, h: 3.4 },
  VAULT: { spring: 1.9 },                       // the ceiling curves from here at the walls up to h
  DOOR: { x: 4, z0: -0.8, z1: 0.8, y0: 0.3, y1: 2.25, end: 5.55, lift: 1.95 },
  // A street grate instead of a window: y is where the shaft meets the vault, top is the street.
  WINDOW: { x0: -0.9, x1: 0.9, z0: -0.5, z1: 0.5, y: 3.38, top: 3.95, bars: 12, bar: 0.034, sky: 10, dust: '.0021' },
  SUN: [0.16, 1, -0.36],
  PIPE: { x: -3.62, z: 0, burst: 1.75, wheel: [-3.86, 1.65, 1.5], jet: { rise: 0.02, side: 0, speed: 3.1, spread: 0.05, flow: 0.24, rate: 5600, size: 0.016, mist: 0.04, mouth: 0.125 } },
  DRAIN: { x: -2.3, z: 0, r: 0.2 },
  STEPS: [                                      // the walkways, each with steps down into the channel
    [-4, 1.2, 0.9, 3, 0.55], [2.1, 4, 0.9, 3, 0.55], [1.2, 2.1, 1.25, 3, 0.55], [1.2, 2.1, 0.9, 1.25, 0.37], [1.2, 2.1, 0.58, 0.9, 0.19],
    [-4, -2.6, -3, -0.9, 0.55], [-1.7, 4, -3, -0.9, 0.55], [-2.6, -1.7, -3, -1.25, 0.55], [-2.6, -1.7, -1.25, -0.9, 0.37], [-2.6, -1.7, -0.9, -0.58, 0.19],
  ],
  BANKS: banks,
  HUNG: [[-4, 4, 1.38, 1.64, -3, -2.72], [-4, -3.57, 1.57, 1.93, -0.18, 0.18]],   // solid, but water passes under: the main along the wall, the storm pipe
  SOLIDS: [-1.9, 1.9].flatMap((x) => [
    { name: 'pier', box: [x - 0.18, x + 0.18, 2.88, 3, 1.9], shed: { z: 2.8 } }, { name: 'pier', box: [x - 0.18, x + 0.18, -3, -2.88, 1.9], shed: { z: -2.8 } },
  ]),
  FLOOD: { start: 0.14, behind: 2.15, rate: 3, door: 2.1, pipe: 2.3, max: 2.6 },
  LIGHT: { exposure: 2, under: 2.3, ambient: 0.55, sigma: [0.78, 0.66, 0.95], scatter: [0.115, 0.115, 0.06] },
  START: { pos: [-2.75, 1.43, 2.1], yaw: -1.17, pitch: -0.1 },
  LAYOUT: [
    ['oildrum', [3.3, 0.99, 2.3], 2.4], ['oildrum', [2.72, 0.99, 2.55], 0.6], ['trashbag', [-0.6, 0.84, 2.45], 0.4], ['trashbag', [-1.15, 0.84, 2.55], 2.1], ['wetsign', [0.35, 0.87, 1.5], -2],
    ['crate', [3, 0.74, -1.93], 0.08], ['crate', [2.95, 0.74, -2.42], -0.05], ['crate', [2.95, 1.1, -2.17], 0.5], ['drum', [0.2, 1.03, -2.3], 0.4], ['tyre', [-0.65, 0.65, -1.9], [Math.PI / 2, 0, 0.4]], ['tyre', [-0.61, 0.82, -1.94], [Math.PI / 2, 0, 1.1]],
    ['bucket', [1.35, 0.84, -1.5], 0.8], ['milkcrate', [-3.4, 0.7, -1.7], 0.25], ['jerrycan', [-3.3, 0.76, -2.35], 1.2], ['plunger', [-1.9, 0.77, 1.35], 0], ['box', [1.7, 0.74, 2.4], 0.5],
    // the cardboard robot looks out over the channel
    ['boxbot', [0.65, 0.55 + 0.2205, -1.25], -0.6],
    ['tyre', [2.6, 0.1, 0.1], [Math.PI / 2, 0, 0.9]], ['bottle', [1.1, 0.3, -0.2], 0.6], ['duck', [0.1, 0.3, 0.15], -0.9],
    // the anchor, on the walkway, next to the gate
    anchorAt([4, -1.85], -Math.PI / 2, 0.55),
  ],
  TOSS: ['duck', 'trashbag', 'plunger', 'oildrum', 'tyre', 'wetsign', 'crate', 'bottle'],
};
