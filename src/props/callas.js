// A tall glass vase with pink calla lilies.
import * as THREE from 'three';
import { lathe, merge, painted, random } from '../shapes.js';
import { swept } from '../lean.js';

export default {
  mass: 1.5, rel: 0.8, low: 0.7, make,
  parts: [[0, -0.2, 0, 0.05, 0.155, 0.05], [0, 0.17, 0, 0.055, 0.17, 0.055]],
};

// The flower is one leaf rolled into a funnel, longer on one side and drawn out to a tip there.
function funnel(size) {
  const U = 28, V = 12, pos = [], ix = [];
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
    const t = j / V, a = (i / U) * Math.PI * 2, c = Math.cos(a), tip = Math.exp(-((1 - c) * 7)) * t ** 5;
    const r = 0.006 + 0.026 * t ** 1.7 + 0.01 * t ** 7 + tip * 0.012;
    pos.push(c * r * size, (t * 0.082 + t * t * 0.022 * c + tip * 0.016) * size, Math.sin(a) * r * size * 0.88);
    if (i < U && j < V) { const k = j * (U + 1) + i; ix.push(k, k + U + 1, k + 1, k + 1, k + U + 1, k + U + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(ix); g.computeVertexNormals(); return g;
}

function make(K) {
  const rnd = random(4177), stems = [], heads = [], hearts = [];
  const spots = [[0.045, 0.01, 0.6], [-0.04, 0.03, 0.57], [0.012, -0.045, 0.52], [-0.03, -0.025, 0.46], [0.035, 0.04, 0.43], [0, 0.005, 0.64]];
  for (const [x, z, y] of spots) {
    const foot = [-x * 0.7, 0.02, -z * 0.7], out = Math.atan2(-z, x) + rnd(-0.4, 0.4), lean = rnd(0.25, 0.5), size = rnd(1.3, 1.5);
    stems.push(swept([[...foot, 0.0045], [-x * 0.1, 0.17, -z * 0.1, 0.0045], [x * 0.55, y * 0.66, z * 0.55, 0.0045], [x, y, z, 0.0055]], 20, 8));
    const set = (g) => g.rotateZ(-lean).rotateY(out).translate(x, y - 0.004, z);
    heads.push(set(funnel(size)));
    hearts.push(set(new THREE.CapsuleGeometry(0.0035, 0.04, 3, 8).translate(0, 0.045, 0)));
  }
  const group = painted(K, [['#2f8a3c', stems], ['#ff2f8f', heads], ['#ffc933', hearts]], { roughness: 0.4, side: THREE.DoubleSide });
  const glass = K.std({ color: 0xa9d2dc, roughness: 0.04, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }, { porous: 0 });
  const wall = [[0.001, 0], [0.048, 0], [0.05, 0.003], [0.05, 0.3], [0.0485, 0.302], [0.047, 0.3], [0.047, 0.014], [0.001, 0.014]];
  merge([lathe(wall, 36)], glass, group).castShadow = false;
  return group;
}
