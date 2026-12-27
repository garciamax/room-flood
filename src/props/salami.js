// An air-dried salami, forty centimetres long, white with noble mould and tied with string.
import * as THREE from 'three';
import { merge } from '../shapes.js';
import { bead, ringed, swept } from '../lean.js';
import { blotch } from '../meat.js';

const R = 0.034, L = 0.2;
export default { mass: 1.3, rel: 0.94, make, loop: [0, 0.2286, 0], parts: [[0, -0.045, 0, 0.03, 0.195, 0.03]] };

function make(K) {
  const g = new THREE.Group(), string = [];
  const body = swept([[0, -L, 0, 0.004], [0, -L + 0.008, 0, 0.018], [0.001, -L + 0.04, 0, R], [0.003, 0, 0, R * 1.03], [0.001, L - 0.04, 0, R], [0, L - 0.008, 0, 0.017], [0, L, 0, 0.004]], 70, 24);
  merge([blotch(body, '#8a3a32', '#cdbfae', 0.028, 0.06), blotch(bead(0.008, 0, -L - 0.008, 0), '#b89a80', '#ded3c4', 0.01), blotch(bead(0.008, 0, L + 0.008, 0), '#b89a80', '#ded3c4', 0.01)],
    K.std({ vertexColors: true, roughness: 0.78 }, { porous: 0.25 }), g);
  for (let i = -3; i <= 3; i++) string.push(ringed(R * 1.03 + 0.0004, 0.0013).rotateX(Math.PI / 2 + 0.05 * (i % 2)).translate(0.0025 - Math.abs(i) * 0.0005, i * 0.046, 0));
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + 0.4, u = Math.cos(a), w = Math.sin(a), at = (y, r) => [u * r + 0.002, y, w * r, 0.0013];
    string.push(swept([at(-L + 0.002, 0.012), at(-L + 0.04, R + 0.0008), at(0, R * 1.03 + 0.001), at(L - 0.04, R + 0.0008), at(L - 0.002, 0.012)], 36, 6));
  }
  for (const s of [-1, 1]) string.push(swept([[s * 0.003, L + 0.004, 0, 0.0016], [s * 0.012, L + 0.022, 0, 0.0016], [s * 0.008, L + 0.04, 0, 0.0016], [0, L + 0.046, 0, 0.0016]], 14, 6));
  merge(string, K.std({ color: 0xd8c39a, roughness: 0.95 }, { porous: 0.5 }), g); return g;
}
