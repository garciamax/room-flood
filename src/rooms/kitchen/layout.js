import { anchorAt } from '../../leaning.js';

export default {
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
    // the cardboard robot on the worktop, out of the way
    ['boxbot', [-3.6, 0.9 + 0.2205, -2.7], 0.4],
    ['plant', [-3.45, 0.43, 2.45], 0.4], ['basket', [0.35, 0.1, -1.95], 0.2], ['box', [3.3, 0.19, -0.75], 0.3], ['bottle', [-3.6, 0.2, 0.6], 0.6],
    // the anchor, against the wall behind the island
    anchorAt([-4, -0.35], Math.PI / 2, 0, -1),
  ],
  TOSS: ['lemon', 'apple', 'duck', 'pot', 'milk', 'chair', 'pan', 'bottle'],
};
