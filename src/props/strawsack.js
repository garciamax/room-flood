// A sack stuffed with straw to sleep on: lumpy, and sewn through in two rows.
import * as THREE from 'three';
import { noise } from '../rock.js';

const X = 0.86, Z = 0.31, H = 0.075;               // half its size
export default { mass: 7, rel: 0.16, make, parts: [[0, 0, 0, X * 0.96, H * 0.8, Z * 0.93]] };

function half(up) {
  const g = new THREE.PlaneGeometry(2, 2, 70, 28).rotateX(-Math.PI / 2 * up), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), w = p.getZ(i), edge = (Math.max(0, 1 - u ** 10) * Math.max(0, 1 - w ** 6)) ** 0.45;
    const pull = 1 - 0.05 * Math.max(u ** 6 * (1 - w * w), w ** 6 * (1 - u * u) * 0.8);
    let tuft = 0;
    for (const a of [-0.72, -0.36, 0, 0.36, 0.72]) for (const b of [-0.4, 0.4]) tuft += Math.exp(-(((u - a) * X) ** 2 + ((w - b) * Z) ** 2) / 0.0022);
    const lump = (noise(u * 6, w * 2.6 + 9, up * 3) - 0.5) * 0.34 + (noise(u * 17, w * 7, up * 5) - 0.5) * 0.1;
    p.setXYZ(i, u * X * pull, up * H * edge * Math.max(0.2, 0.86 + lump * edge - tuft * 0.4), w * Z * pull);
    uv.setXY(i, u * X * 2.4, w * Z * 2.4);
  }
  g.computeVertexNormals(); return g;
}

async function make(K) {
  const cloth = await K.surf('hessian_230', { color: 0xe2cfa6 }, { porous: 0.6 }), g = new THREE.Group();
  for (const s of [1, -1]) { const m = new THREE.Mesh(half(s), cloth); m.castShadow = m.receiveShadow = true; g.add(m); }
  return g;
}
