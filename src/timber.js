// Rough-sawn wood. rnd: where the chance comes from, see random() in shapes.js.
import * as THREE from 'three';
import { noise } from './rock.js';

export function carpenter(rnd) {
  // A squared beam with the grain along its longest side, texture coordinates in metres times s.
  const beam = (x0, x1, y0, y1, z0, z1, s = 1.3) => {
    const L = [x1 - x0, y1 - y0, z1 - z0], g = new THREE.BoxGeometry(...L), k = L.indexOf(Math.max(...L));
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, o = rnd(), q = rnd();
    const at = (i, j) => p.array[i * 3 + j];
    for (let i = 0; i < p.count; i++) {
      const m = [0, 1, 2].findIndex((j) => Math.abs(n.array[i * 3 + j]) > 0.5);
      const v = m === k ? (k + 1) % 3 : k, t = 3 - m - v;
      uv.setXY(i, at(i, t) * s + o, at(i, v) * s + q);
    }
    return g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  };
  // A trunk between two points: a little bent, a little lumpy, sawn at the ends.
  const trunk = (r, from, to, bend = 0.012) => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), l = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(r * 0.93, r, l, 18, Math.max(2, Math.round(l * 5)));
    const p = g.attributes.position, uv = g.attributes.uv, o = rnd(0, 50);
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), k = 1 + (noise(p.getX(i) / r + o, y * 2.5, p.getZ(i) / r) - 0.5) * 0.16;
      p.setXYZ(i, p.getX(i) * k + Math.sin((y / l) * 3 + o) * bend, y, p.getZ(i) * k);
      uv.setXY(i, uv.getX(i) + o, uv.getY(i) * l * 1.5);
    }
    g.computeVertexNormals();
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
    return g.translate(...a.add(b).multiplyScalar(0.5).toArray());
  };
  return { beam, trunk };
}
