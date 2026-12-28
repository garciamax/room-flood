import { anchorAt } from '../../leaning.js';

export default {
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
    // the cardboard robot on the sofa
    ['boxbot', [-1.7, 0.4 + 0.2205, 2.5], Math.PI],
    ['plant', [-3.45, 0.43, 2.45], 0.4], ['crate', [3.5, 0.19, -0.35], 1.45], ['crate', [3.5, 0.55, -0.3], 1.65], ['box', [3.05, 0.19, 0.2], 0.3],
    ['barrel', [-2.2, 0.45, -2.5], 0], ['stool', [-0.4, 0.23, -2.4], 0.3], ['bucket', [-3.3, 0.29, 0.95], 0.8], ['ball', [0.35, 0.12, -0.5], 0], ['duck', [-0.4, 0.16, 0.15], -0.7],
    // the anchor, against the wall by the table
    anchorAt([4, -2.1], -Math.PI / 2),
  ],
  TOSS: ['duck', 'ball', 'crate', 'bottle', 'box', 'duck', 'barrel', 'stool'],
};
