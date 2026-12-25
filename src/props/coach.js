// The passenger car of the toy train.
import { painted } from '../shapes.js';
import { block, cut, parts } from '../toys.js';
import { bogies, roof } from '../wagon.js';

const L = 0.095, W = 0.036, MID = [0, 0.0555, 0];
export default { mass: 0.3, rel: 0.4, low: 0.5, rides: true, make, parts: parts(MID, [-L, L, 0.002, 0.036, -W + 0.004, W - 0.004], [-L, L, 0.036, 0.107, -W, W]) };

function make(K) {
  const body = [cut([[-L, 0.03], [L, 0.03], [L, 0.095], [-L, 0.095]], -W, W, 0.003)], glass = [], trim = [];
  for (const s of [-1, 1]) {
    const z = (a, b) => (s > 0 ? [W + a, W + b] : [-W - b, -W - a]);
    for (let i = 0; i < 6; i++) { const x = -0.081 + i * 0.0275; glass.push(block(x, x + 0.0205, 0.063, 0.086, ...z(-0.001, 0.001), 0.001)); trim.push(block(x - 0.001, x + 0.0215, 0.0605, 0.063, ...z(-0.001, 0.002), 0.0008)); }
    trim.push(block(-L, L, 0.048, 0.051, ...z(-0.001, 0.0012), 0.0008));
    glass.push(block(s * L - 0.001, s * L + 0.001, 0.036, 0.086, -0.012, 0.012, 0.001));
  }
  return painted(K, [['#e8a413', body], ['#1a2830', glass], ['#fff0cf', trim], ['#8a2318', ...roof(L + 0.004, W + 0.004, 0.093, 0.015)], ...bogies(L)], { roughness: 0.32 });
}
