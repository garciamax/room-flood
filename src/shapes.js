// Helpers for props and rooms: rough shapes for collisions, geometry, cloth, and chance that repeats.
// Nothing here may need the page, because the check reads the props without a browser.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// --- collision parts: [x, y, z, half width, half height, half depth] from the middle of the model
export const legs = (x, z, y, hy, r) =>
  [[x, y, z, r, hy, r], [-x, y, z, r, hy, r], [x, y, -z, r, hy, r], [-x, y, -z, r, hy, r]];
// A standing ring, as eight blocks: radius to the middle of the tube, tube half-size, half-depth.
export const ring = (R, t, d) => Array.from({ length: 8 }, (_, i) =>
  [Math.cos(i * Math.PI / 4) * R, Math.sin(i * Math.PI / 4) * R, 0, t, t, d]);

// --- geometry
export const plain = (g) => (g.index ? g.toNonIndexed() : g);
export const lathe = (pts, seg = 40) =>
  new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), seg);
export const merge = (list, mat, parent) => {      // many shapes of one material become one mesh
  const m = new THREE.Mesh(mergeGeometries(list.map(plain)), mat);
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
};
// A model from rows of [material, geometry, geometry, ...].
export const assemble = (...rows) => {
  const g = new THREE.Group(); for (const [mat, ...list] of rows) merge(list, mat, g); return g;
};
export const stretch = (g, u, v = u) => {          // scale the texture coordinates
  const q = g.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, q.getX(i) * u, q.getY(i) * v);
  return g;
};

// --- materials
export async function terry(K, color) {            // towel cloth, true to size
  const m = await K.surf('terry_cloth', { map: null, color, side: THREE.DoubleSide }, { porous: 0.6 });
  for (const k of ['normalMap', 'roughnessMap']) m[k].repeat.set(1 / 0.367, 1 / 0.363);
  return m;
}

// The same row of chance numbers every time, each between a and b.
export const random = (seed) => (a = 0, b = 1) => {
  seed = (seed * 16807) % 2147483647; return a + ((b - a) * seed) / 2147483647;
};
