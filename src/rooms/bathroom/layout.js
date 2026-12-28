import { anchorAt } from '../../leaning.js';

export default {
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
    // the cardboard robot waits for the bath
    ['boxbot', [0.1, 0.2205, -0.65], 0.9],
    ['soap', [-0.86, 0.88, -0.24], 0.5], ['mug', [-1.13, 0.91, -0.27], 0.4],
    // the anchor, against the wall across from the sink
    anchorAt([4, -0.8], -Math.PI / 2),
  ],
  TOSS: ['duck', 'roll', 'liner', 'yacht', 'soap', 'sponge', 'bleach', 'towelroll', 'plunger'],
};
