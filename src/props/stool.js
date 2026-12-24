import { legs } from '../shapes.js';

export default {
  model: 'wooden_stool_01', mass: 4, rel: 0.5,
  parts: [[0, 0.18, 0, 0.19, 0.03, 0.19], ...legs(0.15, 0.15, -0.03, 0.18, 0.02)],
};
