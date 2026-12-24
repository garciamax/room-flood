import { legs } from '../shapes.js';

export default {
  model: 'wooden_table_02', mass: 17, rel: 0.55,
  parts: [[0, 0.36, 0, 0.56, 0.035, 0.34], ...legs(0.49, 0.28, -0.035, 0.36, 0.035)],
};
