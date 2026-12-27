// Smoked sausages as they come from the smokehouse: four strings of links, tied together at the top.
import * as THREE from 'three';
import { merge } from '../shapes.js';
import { bead, swept } from '../lean.js';
import { blotch, linkLine } from '../meat.js';

const LINK = 0.125, R = 0.0165;
export default { mass: 1.9, rel: 0.93, make, loop: [0, 0.283, 0], parts: [[0, -0.05, 0, 0.055, 0.225, 0.05]] };

function make(K) {
  const g = new THREE.Group(), meat = [], tie = [];
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + 0.5, out = (i) => [0.012, 0.031, 0.034, 0.032, 0.03][i], n = 4;
    const at = (i) => [Math.cos(a + i * 0.12) * out(i), 0.235 - i * (LINK + 0.003) - (k % 2) * 0.01, Math.sin(a + i * 0.12) * out(i)];
    for (let i = 0; i < n; i++) {
      const line = linkLine([0, 0, 0], [0, -LINK, 0], R, 0.009), turn = a + i * 1.1, [p, q] = [at(i), at(i + 1)];
      const pts = line.map(([bow, , , r], j) => { const t = [0, 0.06, 0.2, 0.5, 0.8, 0.94, 1][j]; return [p[0] + (q[0] - p[0]) * t + Math.cos(turn) * bow, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t + Math.sin(turn) * bow, r]; });
      meat.push(blotch(swept(pts, 30, 16), i % 2 ? '#8e3216' : '#a03c1b', '#c0602c', 0.03, -0.05)); tie.push(bead(0.0036, ...q));
    }
  }
  merge(meat, K.std({ vertexColors: true, roughness: 0.27 }, { porous: 0.05 }), g);
  for (const s of [-1, 1]) tie.push(swept([[s * 0.006, 0.226, 0, 0.0022], [s * 0.015, 0.25, 0, 0.0022], [s * 0.009, 0.275, 0, 0.0022], [0, 0.283, 0, 0.0022]], 14, 6));
  tie.push(bead(0.012, 0, 0.232, 0, [1, 0.8, 1])); merge(tie, K.std({ color: 0xd8c39a, roughness: 0.95 }, { porous: 0.5 }), g);
  return g;
}
