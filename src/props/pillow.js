// A pillow with stars on it, lying flat.
import * as THREE from 'three';
import { terry } from '../shapes.js';
import { picture } from '../toys.js';

const X = 0.29, Z = 0.2, H = 0.065;                // half its size
export default { mass: 0.6, rel: 0.06, make, parts: [[0, 0, 0, X * 0.9, H * 0.72, Z * 0.88]] };

// Both halves of the case: thick in the middle, thin at the seam, the corners drawn out a little.
function half(up) {
  const n = 28, g = new THREE.PlaneGeometry(2, 2, n, n).rotateX(-Math.PI / 2 * up), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), w = p.getZ(i), pull = 1 - 0.07 * (1 - u * u * w * w) * Math.max(u * u, w * w);
    const y = (Math.max(0, 1 - u ** 4) * Math.max(0, 1 - w ** 4)) ** 0.42;
    const fold = 0.004 * Math.sin(u * 9 + w * 4) * (1 - y) * y * 4;
    p.setXYZ(i, u * X * pull, up * (H * y) + fold, w * Z * pull); uv.setXY(i, u * X, w * Z);
  }
  g.computeVertexNormals(); return g;
}

async function make(K) {
  const cloth = await terry(K, 0xffffff), g = new THREE.Group();
  cloth.side = THREE.FrontSide; cloth.map = picture(256, 256, (c, w) => {
    c.fillStyle = '#dfeaf2'; c.fillRect(0, 0, w, w);
    [[64, 64, '#e2574c'], [192, 192, '#f0b429'], [192, 64, '#3f7fb5'], [64, 192, '#4f9d69']].forEach(([x, y, f]) => {
      c.fillStyle = f; c.beginPath();
      for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5, r = i % 2 ? 14 : 34; c.lineTo(x + Math.sin(a) * r, y - Math.cos(a) * r); }
      c.fill();
    });
  });
  cloth.map.wrapS = cloth.map.wrapT = THREE.RepeatWrapping; cloth.map.repeat.set(1 / 0.2, 1 / 0.2);
  for (const s of [1, -1]) { const m = new THREE.Mesh(half(s), cloth); m.castShadow = m.receiveShadow = true; g.add(m); }
  return g;
}
