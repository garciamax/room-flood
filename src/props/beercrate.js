// A plastic crate with twenty empty bottles.
import { lathe, painted } from '../shapes.js';
import { block } from '../lean.js';

const X = 0.2, Z = 0.15, H = 0.285, T = 0.007;
export default { mass: 12, rel: 0.45, make };

function make(K) {
  const red = [block(-X, X, 0, 0.012, -Z, Z, 0.003)], pale = [], glass = [], caps = [];
  for (const s of [-1, 1]) {
    // each side is a frame with a hole to hold it by, over a printed panel
    const long = (a, b, c, d, t = T) => red.push(block(a, b, c, d, s > 0 ? Z - t : -Z, s > 0 ? Z : -Z + t, 0.002));
    const wide = (a, b, c, d, t = T) => red.push(block(s > 0 ? X - t : -X, s > 0 ? X : -X + t, c, d, a, b, 0.002));
    long(-X, X, 0, 0.185); long(-X, X, 0.25, H); wide(-Z, Z, 0, 0.185); wide(-Z, Z, 0.25, H);
    for (const e of [-1, 1]) { long(Math.min(e * X, e * 0.065), Math.max(e * X, e * 0.065), 0.18, 0.255); wide(Math.min(e * Z, e * 0.055), Math.max(e * Z, e * 0.055), 0.18, 0.255); }
    for (const y of [0.02, 0.175]) red.push(block(-X - 0.002, X + 0.002, y, y + 0.012, s * Z - 0.004, s * Z + 0.004, 0.002));
    pale.push(block(-0.12, 0.12, 0.06, 0.15, s * (Z + 0.0005) - 0.001, s * (Z + 0.0005) + 0.001, 0.0005));
    red.push(block(-0.095, 0.095, 0.082, 0.128, s * (Z + 0.0012) - 0.001, s * (Z + 0.0012) + 0.001, 0.0005));
  }
  for (let i = 1; i < 5; i++) red.push(block(-X + i * 0.08 - 0.002, -X + i * 0.08 + 0.002, 0.01, 0.13, -Z + T, Z - T, 0.001));
  for (let i = 1; i < 4; i++) red.push(block(-X + T, X - T, 0.01, 0.13, -Z + i * 0.075 - 0.002, -Z + i * 0.075 + 0.002, 0.001));
  for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) {
    const x = -0.156 + i * 0.078, z = -0.109 + k * 0.0727, up = (p) => lathe(p, 12).translate(x, 0.012, z);
    glass.push(up([[0.031, 0.08], [0.0325, 0.15], [0.026, 0.18], [0.0165, 0.2], [0.013, 0.225], [0.013, 0.248]]));
    caps.push(up([[0.0155, 0.241], [0.0138, 0.254], [0.001, 0.2565]]));
  }
  return painted(K, [['#b32a1c', red], ['#f0e6cc', pale], ['#3b1a07', glass], ['#c9a03a', caps]], { roughness: 0.3, side: 2 });
}
