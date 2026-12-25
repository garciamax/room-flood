// The chair that goes with the small table. You sit looking along +z.
import { legs, merge, painted } from '../shapes.js';
import { birch, block, upright } from '../toys.js';

const W = 0.145, S = 0.27, H = 0.53;
export default {
  mass: 2, rel: 0.5, make,
  parts: [[0, -0.0035, 0, W, 0.0105, W], [0, 0.17, -W + 0.012, W, 0.085, 0.012], ...legs(W - 0.025, W - 0.025, -0.14, 0.125, 0.017)],
};

async function make(K) {
  const wood = await birch(K), e = W - 0.025;
  const g = painted(K, [['#1c5fa8', ...[-1, 1].map((s) => upright(0.014, S - 0.01, s * e, (S - 0.01) / 2, e, 20, 0.018))],
    ['#1c5fa8', ...[-1, 1].map((s) => upright(0.014, H - 0.02, s * e, (H - 0.02) / 2, -W + 0.014, 20, 0.013))],
    ['#c9281b', block(-W, W, H - 0.075, H, -W, -W + 0.024, 0.008), block(-W + 0.02, W - 0.02, H - 0.15, H - 0.1, -W + 0.004, -W + 0.02, 0.005)],
  ], {}, { porous: 0.1 });
  merge([block(-W, W, S - 0.022, S, -W, W, 0.008)], wood, g); return g;
}
