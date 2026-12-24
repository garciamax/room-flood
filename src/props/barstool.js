import { legs } from '../shapes.js';

export default {
  model: 'bar_chair_round_01', mass: 6, rel: 0.6,
  parts: [
    [0, 0.17, 0, 0.19, 0.04, 0.19],
    [0, -0.16, 0, 0.19, 0.03, 0.19],
    ...legs(0.16, 0.16, -0.05, 0.32, 0.024),
  ],
};
