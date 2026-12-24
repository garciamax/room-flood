// Floating objects: rel is density relative to water.
const legs = (x, z, y, hy, r) => [[x, y, z, r, hy, r], [-x, y, z, r, hy, r], [x, y, -z, r, hy, r], [-x, y, -z, r, hy, r]];
// A standing ring, as eight blocks: radius to the middle of the tube, tube half-size, half-depth.
const ring = (R, t, d) => Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4) * R, Math.sin(i * Math.PI / 4) * R, 0, t, t, d]);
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
  // basement
  drum: { model: 'barrel_03', mass: 19, rel: 0.075, shape: 'cylinder' },
  tyre: { model: 'old_tyre', mass: 8, rel: 0.8, parts: ring(0.23, 0.07, 0.075) },
  lifebuoy: { model: 'lifebuoy', mass: 2.5, rel: 0.12, parts: ring(0.32, 0.075, 0.06) },
  toolbox: { model: 'metal_toolbox', mass: 9, rel: 1.7, parts: [[0, -0.09, 0.05, 0.2, 0.085, 0.1], [0, 0.08, -0.08, 0.2, 0.09, 0.03]] },
  milkcrate: { model: 'plastic_crate_01', mass: 1.6, rel: 0.6 },
  jerrycan: { model: 'plastic_jerrycan', mass: 1.1, rel: 0.06, low: 0.5 },
  ladder: { model: 'wooden_ladder', mass: 8, rel: 0.5, parts: [[0, 0.6, 0, 0.1, 0.03, 0.17], ...[0, 1, 2, 3].flatMap((i) => [1, -1].map((s) => [s * (0.12 + i * 0.1), 0.45 - i * 0.33, 0, 0.05, 0.17, 0.2 + i * 0.012]))] },
  // sewer
  oildrum: { model: 'Barrel_01', mass: 19, rel: 0.09, shape: 'cylinder' },
  trashbag: { model: 'trashbag', mass: 5, rel: 0.13, parts: [[0, -0.12, 0, 0.21, 0.16, 0.18], [0, 0.13, 0, 0.11, 0.13, 0.1]] },
  wetsign: { model: 'WetFloorSign_01', mass: 1.1, rel: 0.55, parts: [[0, -0.16, -0.13, 0.14, 0.15, 0.03], [0, -0.16, 0.13, 0.14, 0.15, 0.03], [0, 0.15, 0, 0.12, 0.16, 0.06]] },
  plunger: { model: 'plunger', mass: 0.5, rel: 0.5, low: 0.3, parts: [[0, -0.15, 0, 0.075, 0.06, 0.075], [0, 0.06, 0, 0.014, 0.15, 0.014]] },
  // coal mine
  cart: { model: 'coal_tub', mass: 240, rel: 1.4, rail: [-2.5, 3.25], parts: [[0, 0.06, 0, 0.52, 0.36, 0.37], [0, -0.38, 0, 0.42, 0.07, 0.33]] },
  coal: { model: 'coal_lump', mass: 4, rel: 1.35 },
  log: { model: 'pit_prop', mass: 14, rel: 0.55, shape: 'cylinder' },
  lantern: { model: 'Lantern_01', mass: 1.2, rel: 0.62, low: 0.6 },
  pick: { model: 'picke_dirty_01', mass: 3, rel: 1.6, parts: [[0, 0, 0, 0.018, 0.55, 0.018], [0, 0.5, 0, 0.25, 0.03, 0.022]] },
  spade: { model: 'rusted_spade_01', mass: 2.2, rel: 1.5, parts: [[0, 0.12, 0, 0.018, 0.43, 0.018], [0, -0.42, 0, 0.08, 0.13, 0.018]] },
};
