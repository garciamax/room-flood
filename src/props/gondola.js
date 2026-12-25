// An open wagon of the toy train. Letter cubes fit in it.
import { painted } from '../shapes.js';
import { block, parts } from '../toys.js';
import { bogies } from '../wagon.js';

const L = 0.09, W = 0.038, MID = [0, 0.0385, 0];
export default {
  mass: 0.24, rel: 0.55, low: 0.5, rides: true, make,
  parts: parts(MID, [-L, L, 0.002, 0.036, -W + 0.004, W - 0.004],
    ...[-1, 1].flatMap((s) => [[-L, L, 0.036, 0.077, s * W - 0.006, s * W + 0.006], [s * L - 0.006, s * L + 0.006, 0.036, 0.077, -W, W]])),
};

function make(K) {
  const blue = [block(-L, L, 0.03, 0.036, -W, W, 0.001)], pale = [];
  for (const s of [-1, 1]) {
    const side = (k, a, b) => [Math.min(s * (k + a), s * (k + b)), Math.max(s * (k + a), s * (k + b))];
    blue.push(block(-L, L, 0.033, 0.074, ...side(W, -0.003, 0.001), 0.001), block(...side(L, -0.003, 0.001), 0.033, 0.074, -W, W, 0.001));
    pale.push(block(-L - 0.002, L + 0.002, 0.073, 0.077, ...side(W, -0.004, 0.003), 0.001), block(...side(L, -0.004, 0.003), 0.073, 0.077, -W, W, 0.001));
    for (const x of [-0.075, -0.045, -0.015, 0.015, 0.045, 0.075]) pale.push(block(x - 0.002, x + 0.002, 0.034, 0.075, ...side(W, 0, 0.0025), 0.0008));
  }
  return painted(K, [['#1c5fa8', blue], ['#f1dca8', pale], ...bogies(L)], { roughness: 0.32 });
}
