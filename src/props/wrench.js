// A large copper-coloured spanner, open at both ends, lying flat.
import * as THREE from 'three';
import { assemble } from '../shapes.js';

export default { mass: 0.8, rel: 7.8, make };

// Half of the outline: the jaw at one end, turned by 15 degrees as on a real one.
function head(at, size, s) {
  const p = [[-0.9, -0.34], [-0.55, -0.85], [0.1, -1], [0.95, -0.72], [1.05, -0.42], [0.2, -0.42], [0.02, 0], [0.2, 0.42], [1.05, 0.42], [0.95, 0.72], [0.1, 1], [-0.55, 0.85], [-0.9, 0.34]];
  const c = Math.cos(0.26), n = Math.sin(0.26);
  return p.map(([x, y]) => [x * size, y * size]).map(([x, y], i) => {
    const k = i && i < p.length - 1 ? 1 : 0, u = k ? x * c - y * n : x, v = k ? x * n + y * c : y;
    return new THREE.Vector2(at + s * u, s * v);
  });
}

function make(K) {
  const copper = K.std({ color: 0xd98a5c, roughness: 0.25, metalness: 0.9 }, { porous: 0 });
  const line = [...head(0.14, 0.036, 1), ...head(-0.145, 0.03, -1)];
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(line), { depth: 0.011, bevelSize: 0.0025, bevelThickness: 0.0025, bevelSegments: 2, steps: 1 });
  return assemble([copper, g.rotateX(-Math.PI / 2)]);
}
