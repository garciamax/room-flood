// The round and blunt parts of toys.js with only as many faces as their size deserves, for toys that stand in
// a room by the dozen. The last number of each is the most faces it may have; a small part gets fewer.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { lathe, merge, stretch, tinted } from './shapes.js';
import * as full from './toys.js';

// The gap between a circle and its flat sides grows with radius / sides², so this keeps it the same for all.
export const sides = (r, most = 40) => Math.min(most, Math.round(4 + 85 * Math.sqrt(r)));

export const block = (x0, x1, y0, y1, z0, z1, r = 0.004) => {
  const size = [x1 - x0, y1 - y0, z1 - z0], g = r < 0.0018 ? new THREE.BoxGeometry(...size) : new RoundedBoxGeometry(...size, 1, r);
  return g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
};
export const across = (r, w, x, y, z, n) => full.across(r, w, x, y, z, sides(r, n));
export const along = (r, l, x, y, z, n, r2 = r) => full.along(r, l, x, y, z, sides(Math.max(r, r2), n), r2);
export const upright = (r, h, x, y, z, n, r2 = r) => full.upright(r, h, x, y, z, sides(Math.max(r, r2), n), r2);
export const rod = (r, from, to, n) => full.rod(r, from, to, sides(r, n));
export const bead = (r, x, y, z, by = [1, 1, 1], n = 40) => full.bead(r, x, y, z, by, Math.max(6, Math.min(n, Math.round(4 + 70 * Math.sqrt(r * Math.max(...by))))));
export const swept = (points, seg = 48, n = 20, flat = 1) =>
  full.swept(points, Math.max(points.length * 2, Math.round(seg * 0.5)), sides(Math.max(...points.map((p) => p[3])) * Math.max(1, flat), n), flat);
export const ringed = (R, r, arc) =>               // a torus
  new THREE.TorusGeometry(R, r, Math.max(5, Math.round(sides(r) * 0.8)), Math.round(sides(R) * (arc ? Math.max(0.3, arc / 6.283) : 1.1)), arc);

// Rows for painted(), like wheels() in toys.js.
const tyre = (r, w, x, y, z) => {
  const k = r * 0.62, e = w / 2, list = [lathe([[k, -e], [r * 0.9, -e], [r * 0.975, -e * 0.7], [r * 0.975, e * 0.7], [r * 0.9, e], [k, e]], 24)];
  for (let i = 0; i < 16; i++) list.push(new THREE.BoxGeometry(r * 0.06, w * 0.8, r * 0.18).translate(r * 0.97, 0, 0).rotateY((i / 16) * Math.PI * 2));
  return list.map((g) => g.rotateX(Math.PI / 2).translate(x, y, z));
};
const hub = (r, w, x, y, z, s) => [across(r * 0.63, w * 0.7, x, y, z, 20), across(r * 0.26, w * 0.2, x, y, z + s * w * 0.4, 12)];
export const wheels = (r, w, xs, z, rubber, rim) => {
  const both = xs.flatMap((x) => [-1, 1].map((s) => [r, w, x, r, s * z, s]));
  return [[rubber, ...both.flatMap((a) => tyre(...a))], [rim, ...both.flatMap((a) => hub(...a))]];
};

// Short-pile plush in several colours, in one mesh. rows: [colour, geometry, ...]
export const plush = async (K, rows, dy = 0) => {
  for (const [, ...list] of rows) for (const g of list.flat()) stretch(g.translate(0, dy, 0), 1.5, 1.15);
  const look = { color: 0xffffff, vertexColors: true, roughness: 1, normalScale: new THREE.Vector2(1.15, 1.15) };
  const g = new THREE.Group(); merge(tinted(rows), await K.surf('curly_teddy_natural', look, { porous: 0.6 }), g); return g;
};
