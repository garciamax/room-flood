// A small table: a birch top and four round, coloured legs.
import { legs, merge, painted, stretch } from '../shapes.js';
import { birch, block, upright } from '../toys.js';

const X = 0.4, Z = 0.28, H = 0.47;
export default {
  mass: 5.5, rel: 0.5, make,
  parts: [[0, 0.2175, 0, X, 0.0175, Z], ...legs(X - 0.065, Z - 0.065, -0.02, 0.21, 0.024)],
};

async function make(K) {
  const wood = await birch(K), corner = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const g = painted(K, corner.map(([a, b], i) => [['#c9281b', '#f3b50c', '#1c5fa8', '#2f8f3e'][i],
    upright(0.019, H - 0.02, a * (X - 0.065), (H - 0.02) / 2, b * (Z - 0.065), 24, 0.026)]), {}, { porous: 0.1 });
  merge([stretch(block(-X, X, H - 0.022, H, -Z, Z, 0.008), 0.8, 0.56), block(-X + 0.05, X - 0.05, H - 0.06, H - 0.02, -Z + 0.055, -Z + 0.073),
    block(-X + 0.05, X - 0.05, H - 0.06, H - 0.02, Z - 0.073, Z - 0.055)], wood, g);
  return g;
}
