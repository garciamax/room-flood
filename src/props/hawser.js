// A mooring rope of three strands, coiled up as sailors leave it: 56 cm across.
import * as THREE from 'three';
import { merge } from '../shapes.js';

const R = 0.021, OUT = 0.257;                      // half as thick as the rope, and the widest ring
export default { mass: 9, rel: 0.82, shape: 'cylinder', make };

// One turn of rope lying at height y. The strands wind round it, and show as a wavy outline.
const turn = (r, y, x, z) => {
  const g = new THREE.TorusGeometry(r, R, 10, Math.round(r * 440)), p = g.attributes.position, twist = Math.round(r * 60);
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getY(i), p.getX(i)), u = Math.hypot(p.getX(i), p.getY(i)) - r, v = p.getZ(i);
    const k = 0.9 + 0.13 * Math.abs(Math.cos(1.5 * (Math.atan2(v, u) + (twist * a * 2) / 3)));
    p.setXYZ(i, Math.cos(a) * (r + u * k), Math.sin(a) * (r + u * k), v * k);
  }
  g.computeVertexNormals(); return g.rotateX(Math.PI / 2).translate(x, y, z);
};

function make(K) {
  const rope = K.std({ color: 0x8a6a3c, roughness: 0.95 }, { porous: 0.6 }), list = [], g = new THREE.Group();
  for (let i = 0; i < 5; i++) list.push(turn(OUT - (i % 2) * 0.008, R + i * 0.0365, (i % 3 - 1) * 0.005, (i % 2) * 0.006 - 0.003));
  for (let i = 0; i < 2; i++) list.push(turn(OUT - 0.05 - i * 0.042, R + 0.13 - i * 0.02, 0.004, 0));
  merge(list, rope, g); return g;
}
