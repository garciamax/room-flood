// The last car of the toy train: red, with a lookout on its roof.
import { painted } from '../shapes.js';
import { block, cut, parts, rod } from '../toys.js';
import { bogies, roof } from '../wagon.js';

const L = 0.075, W = 0.036, MID = [0, 0.0675, 0];
export default { mass: 0.26, rel: 0.42, low: 0.5, rides: true, make, parts: parts(MID, [-L, L, 0.002, 0.036, -W + 0.004, W - 0.004], [-L + 0.012, L - 0.012, 0.036, 0.1, -W, W], [-0.022, 0.022, 0.1, 0.133, -0.024, 0.024]) };

function make(K) {
  const E = L - 0.016, red = [block(-L, L, 0.03, 0.036, -W, W, 0.001), cut([[-E, 0.034], [E, 0.034], [E, 0.09], [-E, 0.09]], -W + 0.002, W - 0.002, 0.002)], glass = [], trim = [];
  red.push(cut([[-0.02, 0.095], [0.02, 0.095], [0.02, 0.124], [-0.02, 0.124]], -0.022, 0.022, 0.002));
  for (const s of [-1, 1]) {
    const z = (k, a, b) => (s > 0 ? [k + a, k + b] : [-k - b, -k - a]);
    for (const x of [-0.034, 0.016]) { glass.push(block(x, x + 0.018, 0.058, 0.079, ...z(W - 0.002, -0.001, 0.001), 0.001)); trim.push(block(x - 0.0015, x + 0.0195, 0.0555, 0.058, ...z(W - 0.002, -0.001, 0.002), 0.0008)); }
    glass.push(block(-0.014, 0.014, 0.106, 0.12, ...z(0.022, -0.001, 0.001), 0.001), block(...z(0.02, -0.001, 0.001), 0.106, 0.12, -0.014, 0.014, 0.001), block(...z(E, -0.001, 0.001), 0.037, 0.08, -0.011, 0.011, 0.001));
    for (const w of [-1, 1]) trim.push(rod(0.0013, [s * (L - 0.003), 0.036, w * 0.031], [s * (L - 0.003), 0.092, w * 0.031]));
    trim.push(rod(0.0013, [s * (L - 0.003), 0.058, -0.031], [s * (L - 0.003), 0.058, 0.031]));
  }
  const dark = [...roof(L + 0.002, W + 0.004, 0.09, 0.011), ...roof(0.024, 0.026, 0.123, 0.007)];
  return painted(K, [['#c02a1c', red], ['#1a2830', glass], ['#f3b50c', trim], ['#2b2f32', dark], ...bogies(L)], { roughness: 0.32 });
}
