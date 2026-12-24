// Every room as data, in metres, y up. A room lives inside the simulated 9.6 x 6 m
// domain; whatever is past x = 4 is the flooded passage behind the door.
const treads = Array.from({ length: 12 }, (_, i) => [0.25 + i * 0.25, 0.5 + i * 0.25, 2, 3, 0.2 * (i + 1)]);

// The rounded foot of the sewer channel: x0,x1,z0,z1, height at z0, height at z1.
const curve = [0.5, 0.63, 0.77, 0.9].map((z) => [z, 0.18 * ((z - 0.5) / 0.4) ** 2]);
const banks = curve.slice(1).flatMap(([z, y], i) => [[-4, 4, curve[i][0], z, curve[i][1], y], [-4, 4, -z, -curve[i][0], y, curve[i][1]]]);

// Where timber sets hold up the roof of the mine, along x.
const props = [-2.7, -1.15, 0.85, 2.45, 3.6];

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

  kitchen: {
    name: 'Kitchen',
    NAMES: { door: ['Flood door', 'Door'], pipe: ['Broken tap', 'Tap'] },
    ROOM: { x0: -4, x1: 4, z0: -3, z1: 3, h: 2.7 },
    DOOR: { x: 4, z0: 0.9, z1: 1.9, y0: 0, y1: 2.1, end: 5.55, swing: 1.72 },
    WINDOW: { x0: -0.95, x1: 1.15, y0: 1.12, y1: 2.35, z: -3 },
    // The tap is gone, so the water shoots up at the ceiling. wheel: the stopcock on the tiles.
    PIPE: { x: 0.1, z: -2.915, wheel: [-1.45, 1.2, -2.9], jet: { from: [0.1, 0.98, -2.915], dir: [0, 1, 0.07], speed: 7.2, spread: 0.22, size: 0.0075, rate: 4000 } },
    DRAIN: { x: -0.1, z: 1.15, r: 0.2 },
    STEPS: [],
    HUNG: [[-2.5, -0.8, 1.46, 1.49, 2.78, 3]],       // a shelf
    CUPBOARDS: [                                  // boxes on the wall, up to the ceiling: x0,x1,y0,y1,z0,z1. The hood comes first
      [-2.72, -2.03, 1.62, 2.7, -3, -2.5], [-4, -2.75, 1.47, 2.7, -3, -2.66], [-2, -1.1, 1.47, 2.7, -3, -2.66], [1.3, 1.85, 1.47, 2.7, -3, -2.66],
    ],
    SOLIDS: [
      { name: 'left', box: [-4, -2.65, -3, -2.35, 0.9] }, { name: 'stove', box: [-2.65, -2.1, -3, -2.35, 0.86] }, { name: 'middle', box: [-2.1, -0.25, -3, -2.35, 0.9] }, { name: 'right', box: [0.45, 1.85, -3, -2.35, 0.9] },
      { name: 'sink', box: [-0.25, 0.45, -2.85, -2.45, 0.7] }, { name: 'sinkBack', box: [-0.25, 0.45, -3, -2.85, 0.9] }, { name: 'sinkFront', box: [-0.25, 0.45, -2.45, -2.35, 0.9] },
      { name: 'island', box: [-2.9, -1.3, -0.85, -0.05, 0.9] },
      { name: 'dresser', box: [3.35, 4, -2.3, -1.3, 2.57], shed: { x: 3.25 } },
    ],
    // low: floor under worktops counts as the room, so a full sink does not raise the level.
    FLOOD: { behind: 2, rate: 2.4, door: 1.95, pipe: 2.3, max: 2.55, low: 0.6 },
    LIGHT: { exposure: 1.75, under: 2.1, ambient: 1 },
    START: { pos: [1.35, 0.88, 1.95], yaw: 0.3, pitch: -0.14 },
    LAYOUT: [
      ['fridge', [2.24, 0.84, -2.6], 0], ['table', [2.25, 0.41, -0.65], 0], ['chair', [2.45, 0.49, 0.1], Math.PI + 0.12], ['chair', [2.05, 0.49, -1.35], 0.15], ['chair', [1.3, 0.49, -0.5], Math.PI / 2 - 0.25],
      ['barstool', [-2.5, 0.385, 0.35], 0.2], ['barstool', [-1.75, 0.385, 0.4], 1.1],
      ['duck', [0.12, 0.87, -2.64], 0.5], ['tap', [0.75, 0.96, -2.6], [0, 0.6, Math.PI / 2]], ['pot', [-2.47, 0.955, -2.55], 0.5], ['pan', [-2.27, 0.9, -2.75], 2.5],
      ['board', [-1.75, 0.925, -0.4], 0.12], ['apple', [-1.85, 1, -0.42], 0], ['lemon', [-1.62, 0.99, -0.38], [Math.PI / 2, 0, 0.7]], ['apple', [-2.3, 0.955, -0.3], 1], ['apple', [-2.41, 0.955, -0.36], 2.2], ['lemon', [-2.31, 0.94, -0.42], [Math.PI / 2, 0, 2]], ['spoon', [-1.5, 0.92, -0.62], 0.9], ['milk', [-2.65, 1.03, -0.55], 0.4],
      ['plate', [1.05, 0.915, -2.65], 0], ['plate', [1.05, 0.935, -2.65], 0.3], ['cup', [1.35, 0.935, -2.6], 0.8], ['beans', [-3.05, 0.96, -2.75], 0.3], ['tomatoes', [-3.2, 0.96, -2.72], -0.2],
      ['jug', [2.1, 0.91, -0.75], 0.5], ['sprig', [2.5, 0.91, -0.7], 0], ['cup', [1.95, 0.84, -0.45], 2], ['teapot', [2.35, 0.88, -0.45], 0.4],
      ['plant', [-3.45, 0.43, 2.45], 0.4], ['basket', [0.35, 0.1, -1.95], 0.2], ['box', [3.3, 0.19, -0.75], 0.3], ['bottle', [-3.6, 0.2, 0.6], 0.6],
    ],
    TOSS: ['lemon', 'apple', 'duck', 'pot', 'milk', 'chair', 'pan', 'bottle'],
  },

  bathroom: {
    name: 'Bathroom',
    NAMES: { door: ['Flood door', 'Door'], pipe: ['All the taps', 'Taps'] },
    ROOM: { x0: -1.2, x1: 4, z0: -2.2, z1: 2, h: 2.8 },
    DOOR: { x: 4, z0: 0.55, z1: 1.5, y0: 0, y1: 2.1, end: 5.55, swing: 1.72 },
    WINDOW: { x0: 0.5, x1: 2.3, y0: 1.15, y1: 2.45, z: -2.2 },
    DRAIN: { x: 1.75, z: 0.75, r: 0.2 },
    STEPS: [],
    // Vessels, explained in basins.js. fill: how high they start out.
    BASINS: [
      { id: 'bath', at: [1.4, -1.45], half: [0.875, 0.4], n: 2.9, rim: 0.6, wall: 0.07, floor: 0.2, slope: 0.17, fill: 0.44 },
      { id: 'sink', at: [-0.93, -0.5], half: [0.27, 0.32], n: 3.6, rim: 0.86, wall: 0.1, floor: 0.73, slope: 0.12, shift: [0.03, 0], fill: 0.79 },
      { id: 'toilet', at: [3.15, -1.68], half: [0.185, 0.24], n: 2.2, rim: 0.4, wall: 0.07, floor: 0.17, slope: 0.1, shift: [0, 0.01], fill: 0.27 },
    ],
    // What the switch turns on, and what each can be told apart by: spots to look at (x, y, z, how close), and what looking at it offers when it is off and on.
    FIXTURES: [
      { id: 'bath', spots: [[0.45, 0.8, -1.45, 0.22], [0.7, 0.7, -1.45, 0.2]], say: ['Run the bath', 'Turn off the bath'], streams: [
        { from: [0.735, 0.72, -1.45], dir: [0.12, -1, 0], speed: 1.3, spread: 0.035, flow: 0.045, rate: 2600, size: 0.0125 },
        { from: [1.0, 2.05, -1.45], dir: [0, -1, 0], rose: 0.1, holes: 61, speed: 1.6, flow: 0.012, rate: 1700, size: 0.0042 } ] },
      { id: 'sink', spots: [[-1.1, 0.96, -0.5, 0.24]], say: ['Run the sink', 'Turn off the sink'], streams: [{ from: [-0.955, 1.0, -0.5], dir: [0.1, -1, 0], speed: 1.1, spread: 0.02, flow: 0.012, rate: 1300, size: 0.0085 }] },
      { id: 'toilet', spots: [[3.15, 0.45, -1.68, 0.28], [3.4, 1.35, -2.06, 0.2]], say: ['Flush the toilet', 'Stop the toilet'], well: 0.02 },
    ],
    HUNG: [[2.88, 3.42, 1.93, 2.28, -2.2, -1.97]],    // the cistern
    SOLIDS: [{ name: 'radiator', box: [-1.2, -1, 0.4, 1.15, 0.72] }],
    PROBE: [1.4, 1.5, 0.3],
    FLOOD: { behind: 2, rate: 1.5, door: 1.95, pipe: 2.35, max: 2.6, low: 0.5 },
    LIGHT: { exposure: 1.5, under: 1.9, ambient: 1 },
    START: { pos: [2.85, 0.88, 1.5], yaw: 0.62, pitch: -0.2 },
    LAYOUT: [
      ['duck', [1.75, 0.55, -1.4], 0.9], ['liner', [1.24, 0.503, -1.54], 0.08], ['yacht', [1.35, 0.575, -1.3], -0.25], ['stool', [2.62, 0.23, -1.15], 0.2], ['towelroll', [2.62, 0.53, -1.2], [0, 0.3, Math.PI / 2]], ['sponge', [2.55, 0.5, -1.03], 0.4],
      ['mat', [1.45, 0.015, -0.62], 0], ['hamper', [-0.75, 0.11, 1.55], 0.6], ['plant', [-0.65, 0.43, -1.65], 0.4],
      ['roll', [2.72, 0.055, -2.02], 0], ['roll', [2.6, 0.055, -2.04], 1], ['roll', [2.66, 0.158, -2.03], 2], ['plunger', [3.62, 0.21, -1.55], 0], ['bleach', [3.75, 0.15, -1.98], 0.3], ['cleaner', [3.58, 0.16, -2.02], -0.4],
      ['commode', [0.95, 0.592, 1.67], Math.PI], ['towels', [0.7, 1.28, 1.7], 0.05], ['spray', [1.3, 1.3, 1.72], 0.5], ['sprig', [1.12, 1.31, 1.7], 0], ['roll', [1.4, 1.24, 1.55], 0],
      ['soap', [-0.86, 0.88, -0.24], 0.5], ['mug', [-1.13, 0.91, -0.27], 0.4],
    ],
    TOSS: ['duck', 'roll', 'liner', 'yacht', 'soap', 'sponge', 'bleach', 'towelroll', 'plunger'],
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
      ['crate', [3, 0.74, -1.93], 0.08], ['crate', [2.95, 0.74, -2.42], -0.05], ['crate', [2.95, 1.1, -2.17], 0.5], ['drum', [0.2, 1.03, -2.3], 0.4], ['tyre', [-0.65, 0.65, -1.9], [Math.PI / 2, 0, 0.4]], ['tyre', [-0.61, 0.82, -1.94], [Math.PI / 2, 0, 1.1]],
      ['bucket', [1.35, 0.84, -1.5], 0.8], ['milkcrate', [-3.4, 0.7, -1.7], 0.25], ['jerrycan', [-3.3, 0.76, -2.35], 1.2], ['plunger', [-1.9, 0.77, 1.35], 0], ['box', [1.7, 0.74, 2.4], 0.5],
      ['tyre', [2.6, 0.1, 0.1], [Math.PI / 2, 0, 0.9]], ['bottle', [1.1, 0.3, -0.2], 0.6], ['duck', [0.1, 0.3, 0.15], -0.9],
    ],
    TOSS: ['duck', 'trashbag', 'plunger', 'oildrum', 'tyre', 'wetsign', 'crate', 'bottle'],
  },
  mine: {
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
      ...[-2.62, -2.45, -2.28].map((z) => ['log', [0.75 + z * 0.02, 0.08, z - 0.05], [0, 0, Math.PI / 2]]), ['crate', [1.8, 0.19, -1.75], 0.2], ['bucket', [0.1, 0.29, -1.75], 0.8],
      ['spade', [0.2, 0.04, 1.35], [Math.PI / 2, 0, -1.2]], ['drum', [1.5, 0.48, 1.75], 0.4], ['stool', [-1.75, 0.23, 1.75], 0.3], ['bottle', [-1.7, 0.6, 1.75], 0.6], ['box', [0.35, 0.19, 2.55], 0.5],
      ['coal', [-2.15, 0.12, 1.6], 0], ['coal', [-2.3, 0.12, 0.6], 2], ['coal', [-0.2, 0.12, 0.75], 1], ['coal', [1.75, 0.12, 0.8], 4], ['coal', [-2.05, 0.12, 2.35], 5],
    ],
    TOSS: ['coal', 'duck', 'log', 'crate', 'coal', 'jerrycan', 'pick', 'bucket'],
  },
};
