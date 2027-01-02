// An oar of a ship's boat, 2.1 m of ash with a leather sleeve where it lies in the rowlock. It stands on its handle.
import * as THREE from 'three';
import { merge } from '../shapes.js';
import { swept } from '../lean.js';

const H = 1.05;
export default {
  mass: 3.2, rel: 0.62, make,
  parts: [[0, -0.28, 0, 0.022, 0.77, 0.022], [0, 0.77, 0, 0.066, 0.28, 0.014]],
};

async function make(K) {
  const wood = await K.surf('kitchen_wood', { color: 0xb08a5c, roughness: 0.7 }, { porous: 0.4 });
  const hide = K.std({ color: 0x2e1c12, roughness: 0.7 }, { porous: 0.2 }), g = new THREE.Group();
  const loom = swept([
    [0, -H, 0, 0.001], [0, -H + 0.003, 0, 0.016], [0, -H + 0.12, 0, 0.017], [0, -H + 0.15, 0, 0.023],
    [0, -0.3, 0, 0.0235], [0, 0.4, 0, 0.019], [0, 0.6, 0, 0.017], [0, 0.95, 0, 0.008], [0, 1.02, 0, 0.001],
  ], 60, 16);
  // the blade: widest near its end, thin at the rim
  const leaf = new THREE.BoxGeometry(2, 1, 2, 8, 16, 2), q = leaf.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const t = q.getY(i) + 0.5, u = q.getX(i), w = 0.02 + 0.05 * Math.min(1, t * 2.2) ** 1.5;
    const round = Math.sqrt(Math.max(0.02, 1 - Math.max(0, (t - 0.94) / 0.06) ** 2 * 0.25));
    q.setXYZ(i, u * w * round, 0.48 + t * (H - 0.48), q.getZ(i) * (0.012 - 0.006 * t) * (1 - 0.55 * u * u));
  }
  leaf.computeVertexNormals();
  merge([loom, leaf], wood, g);
  merge([swept([[0, -0.52, 0, 0.0255], [0, -0.36, 0, 0.026], [0, -0.22, 0, 0.0255]], 8, 16)], hide, g);
  return g;
}
