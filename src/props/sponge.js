// A sea sponge: a flattened ball, full of holes.
import * as THREE from 'three';
import { assemble } from '../shapes.js';

export default { mass: 0.03, rel: 0.09, make };

function make(K) {
  const g = new THREE.IcosahedronGeometry(0.06, 24), p = g.attributes.position, v = new THREE.Vector3();
  const { sin, max } = Math;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const u = v.clone().multiplyScalar(90);
    const hole = max(0, sin(u.x + sin(u.y * 1.3)) * sin(u.y + sin(u.z * 1.1)) * sin(u.z + sin(u.x * 0.9)));
    v.multiplyScalar(1 - hole * 0.28 + sin(u.x * 0.3) * 0.05); p.setXYZ(i, v.x * 1.25, v.y * 0.72, v.z);
  }
  g.computeVertexNormals();
  return assemble([K.std({ color: 0xe0b04a, roughness: 1 }, { porous: 0.5 }), g]);
}
