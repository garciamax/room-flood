// Every room as data, in metres, y up. A room lives inside the simulated 9.6 x 6 m
// domain; whatever is past x = 4 is the flooded passage behind the door.
const treads = Array.from({ length: 12 }, (_, i) => [0.25 + i * 0.25, 0.5 + i * 0.25, 2, 3, 0.2 * (i + 1)]);

// The rounded foot of the sewer channel: x0,x1,z0,z1, height at z0, height at z1.
const curve = [0.5, 0.63, 0.77, 0.9].map((z) => [z, 0.18 * ((z - 0.5) / 0.4) ** 2]);
const banks = curve.slice(1).flatMap(([z, y], i) => [[-4, 4, curve[i][0], z, curve[i][1], y], [-4, 4, -z, -curve[i][0], y, curve[i][1]]]);

export const LAYOUTS = {
  living: {
    name: 'Living room',
    ROOM: { x0: -4, x1: 4, z0: -3, z1: 3, h: 3 },
    DOOR: { x: 4, z0: 1.3, z1: 2.3, y0: 0.54, y1: 2.64, end: 5.55, swing: 1.72 },
    WINDOW: { x0: -1.2, x1: 1.6, y0: 0.95, y1: 2.45, z: -3 },
    PIPE: { x: -3.88, z: 0.35, burst: 1.95, valve: 1.15 },
    DRAIN: { x: 0.75, z: 1.55, r: 0.2 },
    STEPS: [                                      // solid floor blocks: x0,x1,z0,z1,top
      [2.2, 2.5, 0.6, 3, 0.18], [2.5, 2.8, 0.6, 3, 0.36], [2.8, 4, 0.6, 3, 0.54],
    ],
    SOLIDS: [                                     // furniture that never moves; shed: where water landing on top runs off
      { name: 'sofa', box: [-2.6, -0.8, 2.12, 2.94, 0.4] },
      { name: 'sofaBack', box: [-2.6, -0.8, 2.72, 2.94, 0.7] },
      { name: 'shelf', box: [-4, -3.42, -2.5, -1.12, 2.06], shed: { x: -3.32 } },
    ],
    // behind: water surface behind the door. rate: what the supply delivers, m3/s. The rest are levels
    // at which the door and the pipe stop, and that nothing may exceed.
    FLOOD: { behind: 2.25, rate: 2.4, door: 2.2, pipe: 2.5, max: 2.85 },
    LIGHT: { exposure: 1.35, under: 1.7, ambient: 1 },
    START: { pos: [1.55, 0.88, 2.3], yaw: 0.25, pitch: -0.18 },
    LAYOUT: [
      ['coffee', [-1.7, 0.21, 1.12], Math.PI / 2], ['duck', [-1.35, 0.56, 1.05], 0.5], ['sprig', [-2.05, 0.54, 1.18], 0],
      ['table', [2.55, 0.41, -2.05], 0], ['chair', [2.45, 0.49, -1.35], Math.PI + 0.15], ['chair', [1.55, 0.49, -2.15], Math.PI / 2 - 0.3], ['bottle', [2.75, 0.95, -2.05], 0.6], ['basket', [2.3, 0.87, -2.1], 0.2],
      ['plant', [-3.45, 0.43, 2.45], 0.4], ['crate', [3.5, 0.19, -0.35], 1.45], ['crate', [3.5, 0.55, -0.3], 1.65], ['box', [3.05, 0.19, 0.2], 0.3],
      ['barrel', [-2.2, 0.45, -2.5], 0], ['stool', [-0.4, 0.23, -2.4], 0.3], ['bucket', [-3.3, 0.29, 0.95], 0.8], ['ball', [0.35, 0.12, -0.5], 0], ['duck', [-0.4, 0.16, 0.15], -0.7],
    ],
    TOSS: ['duck', 'ball', 'crate', 'bottle', 'box', 'duck', 'barrel', 'stool'],
  },

  basement: {
    name: 'Basement',
    ROOM: { x0: -4, x1: 4, z0: -3, z1: 3, h: 2.5 },
    // The stairs climb through an opening in the ceiling to a door on the floor above.
    WELL: { x0: 0.4, x1: 4, z0: 1.85, z1: 3, h: 4.9 },
    DOOR: { x: 4, z0: 2, z1: 2.9, y0: 2.6, y1: 4.6, end: 5.55, swing: 1.6 },
    WINDOW: { x0: -1.5, x1: 0.7, y0: 1.65, y1: 2.3, z: -3 },
    PIPE: { x: -3.88, z: 0.35, burst: 1.9, valve: 1.15 },
    DRAIN: { x: 1.3, z: 0.4, r: 0.2 },
    STEPS: [...treads, [3.25, 4, 2, 3, 2.6]],
    // Low wall that keeps the cascade on the stairs: x0,x1,z0,z1, top at x0, top at x1
    RAMPS: [[0.25, 3.25, 1.85, 2, 0.65, 3.05], [3.25, 4, 1.85, 2, 3.05, 3.05]],
    SOLIDS: [
      { name: 'heater', round: [-3.5, -2.5, 0.3, 1.66], shed: { x: -3.05, z: -2.05 } },
      { name: 'rack', box: [1.6, 2.52, -3, -2.4, 1.9], shed: { z: -2.3 } },
      { name: 'bench', box: [3.34, 4, -1.4, 0.6, 0.9] },
      { name: 'chest', box: [3.48, 3.9, -1.12, -0.44, 1.3] },
    ],
    FLOOD: { behind: 3.7, rate: 2.4, door: 2.1, pipe: 2.15, max: 2.25 },
    LIGHT: { exposure: 1.5, under: 1.9, ambient: 0.7 },
    START: { pos: [-3.1, 0.88, -0.7], yaw: -1.68, pitch: -0.12 },
    LAYOUT: [
      ['crate', [-1.35, 0.19, 2.3], 0.1], ['crate', [-1.3, 0.55, 2.32], -0.08], ['box', [-1.9, 0.19, 1.75], 0.5], ['drum', [-2.3, 0.48, 2.5], 0.4], ['barrel', [-3.1, 0.45, 2.4], 0],
      ['tyre', [-3.35, 0.1, 1.45], [Math.PI / 2, 0, 0.4]], ['tyre', [-3.31, 0.27, 1.49], [Math.PI / 2, 0, 1.1]], ['lifebuoy', [1.05, 0.1, -1.5], [Math.PI / 2, 0, 0.3]],
      ['ladder', [2.55, 0.69, -1.1], 0.5], ['toolbox', [2.75, 0.19, 0.95], -0.5], ['milkcrate', [3.05, 0.15, -2.3], 0.25], ['milkcrate', [3.02, 0.42, -2.32], 0.1], ['jerrycan', [3.62, 1.08, 0.25], -1.2],
      ['stool', [2.95, 0.23, 0.15], 0.3], ['bucket', [0.55, 0.29, 1.2], 0.8], ['bottle', [0.95, 0.24, -2.6], 0.6], ['ball', [-0.6, 0.12, -1.2], 0], ['duck', [-0.75, 0.16, 0.35], -0.9],
    ],
    TOSS: ['duck', 'tyre', 'milkcrate', 'lifebuoy', 'jerrycan', 'drum', 'crate', 'toolbox'],
  },

  sewer: {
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
      ['crate', [3.2, 0.74, -2.1], 0.2], ['crate', [2.72, 0.74, -2.2], -0.1], ['crate', [2.95, 1.1, -2.15], 0.5], ['drum', [0.2, 1.03, -2.3], 0.4], ['tyre', [-0.65, 0.65, -1.9], [Math.PI / 2, 0, 0.4]], ['tyre', [-0.61, 0.82, -1.94], [Math.PI / 2, 0, 1.1]],
      ['bucket', [1.35, 0.84, -1.5], 0.8], ['milkcrate', [-3.4, 0.7, -1.7], 0.25], ['jerrycan', [-3.3, 0.76, -2.35], 1.2], ['plunger', [-1.9, 0.77, 1.35], 0], ['box', [1.7, 0.74, 2.4], 0.5],
      ['tyre', [2.6, 0.1, 0.1], [Math.PI / 2, 0, 0.9]], ['bottle', [1.1, 0.3, -0.2], 0.6], ['duck', [0.1, 0.3, 0.15], -0.9],
    ],
    TOSS: ['duck', 'trashbag', 'plunger', 'oildrum', 'tyre', 'wetsign', 'crate', 'bottle'],
  },
};
