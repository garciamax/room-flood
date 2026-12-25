// A plush penguin, 33 cm tall, with a scarf. It looks along +z.
import * as THREE from 'three';
import { painted } from '../shapes.js';
import { bead, block, plush, ringed } from '../lean.js';

const M = 0.165;
export default {
  mass: 0.3, rel: 0.075, low: 0.6, make,
  parts: [[0, -0.06, -0.004, 0.08, 0.105, 0.068], [0, 0.095, -0.004, 0.056, 0.07, 0.056]],
};

async function make(K) {
  const coat = [bead(0.1, 0, 0.115, -0.006, [0.88, 1.1, 0.76], 28), bead(0.068, 0, 0.262, -0.004, [1, 1, 0.95], 26), bead(0.03, 0, 0.03, -0.075, [0.8, 0.6, 1])];
  for (const s of [-1, 1]) coat.push(bead(0.066, 0, 0, 0, [0.24, 1, 0.55], 16).rotateZ(s * 0.42).translate(s * 0.1, 0.128, 0));
  const front = [bead(0.088, 0, 0.108, 0.018, [0.8, 1.06, 0.72], 26), ...[-1, 1].map((s) => bead(0.04, s * 0.024, 0.262, 0.03, [0.82, 1.05, 0.82], 20))];
  const g = await plush(K, [['#35475c', coat], ['#fffaf0', front]], -M);
  const orange = [new THREE.ConeGeometry(0.018, 0.036, 22).scale(1, 1, 0.75).rotateX(Math.PI / 2).translate(0, 0.253, 0.078)], black = [], red = [], glint = [];
  for (const s of [-1, 1]) {
    for (const a of [-0.45, 0, 0.45]) orange.push(bead(0.017, s * 0.038 + Math.sin(a) * 0.017, 0.012, 0.03 + Math.cos(a) * 0.021, [0.85, 0.7, 1.6], 12));
    black.push(bead(0.0078, s * 0.027, 0.274, 0.0605)); glint.push(bead(0.0022, s * 0.027 + 0.0025, 0.277, 0.0672, [1, 1, 1], 8));
  }
  red.push(ringed(0.054, 0.0135).rotateX(Math.PI / 2).translate(0, 0.206, 0), block(0.012, 0.042, 0.115, 0.205, 0.068, 0.08, 0.005).rotateZ(0.06));
  const extra = painted(K, [['#f08a1c', orange], ['#15181a', black], ['#c9281b', red], ['#ffffff', glint]], { roughness: 0.6 }, { porous: 0.3 });
  extra.position.y = -M; g.add(extra); return g;
}
