import { legs } from '../shapes.js';

export default {
  model: 'painted_wooden_chair_01', mass: 5, rel: 0.55,
  parts: [
    [0, -0.03, 0.03, 0.2, 0.025, 0.21],
    [0, 0.24, -0.23, 0.18, 0.22, 0.022],
    ...legs(0.17, 0.19, -0.265, 0.21, 0.02),
  ],
};
