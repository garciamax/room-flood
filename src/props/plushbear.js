// A small plush bear with a short pile, 27 cm tall, sitting. It looks along +z. The one with real fur is teddy.js.
import * as THREE from 'three';
import { painted } from '../shapes.js';
import { bead, block, plush, ringed } from '../lean.js';

const M = 0.135;
export default {
  mass: 0.22, rel: 0.075, low: 0.6, make,
  parts: [[0, -0.05, -0.008, 0.066, 0.085, 0.055], [0, 0.07, -0.004, 0.058, 0.055, 0.052],
    ...[-1, 1].map((s) => [s * 0.05, -0.108, 0.055, 0.027, 0.027, 0.045])],
};

async function make(K) {
  const both = (f) => [-1, 1].flatMap(f), n = 26;
  const limb = (s, r, by, turn, x, y, z) => bead(r, 0, 0, 0, by, 18).rotateZ(s * turn).translate(s * x, y, z);
  const coat = [
    bead(0.076, 0, 0.083, -0.008, [0.92, 1.08, 0.8], n), bead(0.061, 0, 0.205, -0.004, [1, 0.92, 0.9], n), bead(0.018, 0, 0.03, -0.068, [1, 1, 1], 12),
    ...both((s) => [bead(0.022, s * 0.048, 0.25, -0.008, [1, 1, 0.55], 16), limb(s, 0.052, [0.46, 1, 0.5], 0.5, 0.075, 0.108, 0.012), bead(0.05, s * 0.05, 0.027, 0.05, [0.55, 0.54, 1], 18)]),
  ];
  const front = [
    bead(0.06, 0, 0.082, 0.015, [0.76, 0.98, 0.7], 22), bead(0.027, 0, 0.19, 0.045, [1, 0.8, 0.75], 18),
    ...both((s) => [bead(0.014, s * 0.048, 0.249, 0.0005, [1, 1, 0.45], 12), bead(0.02, s * 0.05, 0.028, 0.097, [0.9, 1, 0.28], 14)]),
  ];
  const g = await plush(K, [['#e2a75c', coat], ['#fff0d2', front]], -M);
  const extra = painted(K, [
    ['#241612', bead(0.0085, 0, 0.199, 0.0645, [1.2, 0.8, 0.7]), ...both((s) => bead(0.0062, s * 0.022, 0.217, 0.0465)), block(-0.0008, 0.0008, 0.183, 0.195, 0.0648, 0.0665, 0)],
    ['#ffffff', ...both((s) => bead(0.0017, s * 0.022 + 0.002, 0.2195, 0.0518))],
    ['#2b6cab', ringed(0.043, 0.0065).rotateX(Math.PI / 2 + 0.1).translate(0, 0.152, -0.004), bead(0.0085, 0, 0.149, 0.044),
      ...both((s) => new THREE.ConeGeometry(0.018, 0.034, 14).scale(1, 1, 0.5).rotateZ((s * Math.PI) / 2).translate(s * 0.02, 0.149, 0.043))],
  ], { roughness: 0.4 }, { porous: 0.2 });
  extra.position.y = -M; g.add(extra); return g;
}
