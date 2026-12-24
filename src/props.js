// Floating objects: rel is density relative to water.
const legs = (x, z, y, hy, r) => [[x, y, z, r, hy, r], [-x, y, z, r, hy, r], [x, y, -z, r, hy, r], [-x, y, -z, r, hy, r]];
export const PROPS = {
  duck: { model: 'rubber_duck_toy', mass: 0.35, rel: 0.09, low: 0.75 },
  ball: { model: 'football', mass: 0.45, rel: 0.08, shape: 'ball' },
  crate: { model: 'wooden_crate_01', mass: 26, rel: 0.24 },
  box: { model: 'cardboard_box_01', mass: 4, rel: 0.075 },
  bottle: { model: 'plastic_bottle_gallon', mass: 0.25, rel: 0.07 },
  barrel: { model: 'wine_barrel_01', mass: 62, rel: 0.21, shape: 'cylinder' },
  stool: { model: 'wooden_stool_01', mass: 4, rel: 0.5, parts: [[0, 0.18, 0, 0.19, 0.03, 0.19], ...legs(0.15, 0.15, -0.03, 0.18, 0.02)] },
  bucket: { model: 'wooden_bucket_01', mass: 4, rel: 0.24, low: 0.6, parts: [[0, -0.1, 0, 0.15, 0.17, 0.15]] },
  basket: { model: 'wicker_basket_01', mass: 0.9, rel: 0.3 },
  chair: { model: 'painted_wooden_chair_01', mass: 5, rel: 0.55, parts: [[0, -0.03, 0.03, 0.2, 0.025, 0.21], [0, 0.24, -0.23, 0.18, 0.22, 0.022], ...legs(0.17, 0.19, -0.265, 0.21, 0.02)] },
  table: { model: 'wooden_table_02', mass: 17, rel: 0.55, parts: [[0, 0.36, 0, 0.56, 0.035, 0.34], ...legs(0.49, 0.28, -0.035, 0.36, 0.035)] },
  coffee: { model: 'modern_coffee_table_01', mass: 13, rel: 0.5, parts: [[0, 0.165, 0, 0.29, 0.028, 0.59], ...legs(0.25, 0.53, -0.03, 0.165, 0.025)] },
  plant: { model: 'potted_plant_02', mass: 26, rel: 0.62, low: 0.5, parts: [[0.05, -0.25, 0.09, 0.2, 0.17, 0.2]] },
  sprig: { model: 'potted_plant_04', mass: 1.4, rel: 0.45, low: 0.5, parts: [[0, -0.055, -0.01, 0.075, 0.08, 0.075]] },
};
export const LAYOUT = [
  ['coffee', [-1.7, 0.21, 1.12], Math.PI / 2], ['duck', [-1.35, 0.56, 1.05], 0.5], ['sprig', [-2.05, 0.54, 1.18], 0],
  ['table', [2.55, 0.41, -2.05], 0], ['chair', [2.45, 0.49, -1.35], Math.PI + 0.15], ['chair', [1.55, 0.49, -2.15], Math.PI / 2 - 0.3], ['bottle', [2.75, 0.95, -2.05], 0.6], ['basket', [2.3, 0.87, -2.1], 0.2],
  ['plant', [-3.45, 0.43, 2.45], 0.4], ['crate', [3.5, 0.19, -0.35], 1.45], ['crate', [3.5, 0.55, -0.3], 1.65], ['box', [3.05, 0.19, 0.2], 0.3],
  ['barrel', [-2.2, 0.45, -2.5], 0], ['stool', [-0.4, 0.23, -2.4], 0.3], ['bucket', [-3.3, 0.29, 0.95], 0.8], ['ball', [0.35, 0.12, -0.5], 0], ['duck', [-0.4, 0.16, 0.15], -0.7],
];
export const TOSS = ['duck', 'ball', 'crate', 'bottle', 'box', 'duck', 'barrel', 'stool'];
