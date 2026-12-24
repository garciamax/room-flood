import { legs } from '../shapes.js';

export default {
  model: 'modern_coffee_table_01', mass: 13, rel: 0.5,
  parts: [[0, 0.165, 0, 0.29, 0.028, 0.59], ...legs(0.25, 0.53, -0.03, 0.165, 0.025)],
};
