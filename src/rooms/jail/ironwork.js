// The cell: uprights through flat rails, square posts, and a door with a box lock.
import * as THREE from 'three';
import { merge } from '../../shapes.js';
import { ROOM } from '../../config.js';
import { BARS, JAMB, LEAF, UNDER, front, leafBars, posts, side } from './layout.js';

const { x: X, z: Z, r, rails } = BARS, A = LEAF.hinge, B = LEAF.hinge + LEAF.wide, W = LEAF.wide, F = 0.007, S = 0.026;
const slab = (a, b, c, d, e, f) => new THREE.BoxGeometry(b - a, d - c, f - e).translate((a + b) / 2, (c + d) / 2, (e + f) / 2);
// Texture coordinates in metres, or the rust would be stretched along the bars.
const wrap = (g, len, round) => { const q = g.attributes.uv, o = Math.abs(Math.sin(len * 91.7 + round * 47)); for (let i = 0; i < q.count; i++) q.setXY(i, q.getX(i) * round + o, q.getY(i) * len + o * 3); return g; };
const flatten = (g) => {                           // the same for flat irons: every face from where it is in the room
  const p = g.attributes.position, n = g.attributes.normal, q = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const [a, b, c] = [p.getX(i), p.getY(i), p.getZ(i)], u = Math.abs(n.getY(i)) > 0.6 ? a : Math.abs(n.getX(i)) > 0.6 ? c : a;
    q.setXY(i, u * 0.9 + b * 0.05, (Math.abs(n.getY(i)) > 0.6 ? c : b) * 0.9);
  }
  return g;
};
const pole = (a, b, k = r) => wrap(new THREE.CylinderGeometry(k, k, b - a, 12, 1, true).translate(0, (a + b) / 2, 0), (b - a) * 0.8, 0.12);
const rivet = (x, y, z) => new THREE.SphereGeometry(0.0085, 8, 6).scale(0.6, 1, 1).translate(x, y, z);

export function addCell(scene, K, { iron, plate }) {
  const list = [], flats = [], D = 0.02;
  for (const [z, a, b] of front) list.push(pole(a, b).translate(X, 0, z));
  for (const [x, a, b] of side) list.push(pole(a, b).translate(x, 0, Z));
  for (const [z, top] of posts) flats.push(slab(X - D, X + D, 0, top, z - D, z + D));
  // each rail is two flat irons with the uprights between them
  const rail = (y, a, b) => { for (const s of [-1, 1]) flats.push(slab(X + s * 0.0135 - F / 2, X + s * 0.0135 + F / 2, y - S, y + S, a, b)); };
  for (const y of rails) { rail(y, ROOM.z0, A - JAMB); rail(y, B + 0.03, Z); }
  for (const y of rails.slice(2)) rail(y, A - JAMB, B + 0.03);
  for (const y of [rails[0], rails[1], UNDER]) rail(y, Z, ROOM.z1);
  for (const s of [-1, 1]) for (const [y, a, b] of [[rails[2], X, 2.45], [rails[3], X, 3.3]]) flats.push(slab(a, b, y - S, y + S, Z + s * 0.0135 - F / 2, Z + s * 0.0135 + F / 2));
  for (const [z, a, b] of front) for (const y of [...rails, UNDER]) {
    if (y < a - 0.01 || y > b + 0.01 || (y === UNDER) !== (b === UNDER && y === b)) continue;
    for (const s of [-1, 1]) flats.push(rivet(X + s * 0.0175, y, z));
  }
  // what holds the lock's bolt, and the pins of the hinges
  flats.push(slab(X - 0.03, X + 0.03, rails[1] - 0.1, rails[1] + 0.1, B + 0.012, B + 0.05));
  for (const y of [0.28, 1.02, 1.8]) flats.push(new THREE.CylinderGeometry(0.017, 0.017, 0.1, 14).translate(X, y, A - 0.004), slab(X - 0.012, X + 0.012, y - 0.05, y - 0.005, A - JAMB, A));
  flats.forEach(flatten);
  merge(list, iron, scene); merge(flats, plate, scene);

  // --- the door, drawn from the foot of its axle
  const door = new THREE.Group(); door.position.set(X, 0, A); scene.add(door);
  const bars = leafBars.map((z) => pole(0.05, LEAF.top - 0.02).translate(0, 0, z)), frame = [], top = LEAF.top, lock = [];
  for (const z of [0.025, W - 0.025]) frame.push(slab(-0.017, 0.017, 0.04, top, z - 0.02, z + 0.02));
  for (const y of [0.066, rails[1], top - 0.026]) for (const s of [-1, 1]) {
    frame.push(slab(s * 0.0145 - F / 2, s * 0.0145 + F / 2, y - S, y + S, 0.006, W - 0.006));
    for (const z of leafBars) frame.push(rivet(s * 0.0185, y, z));
  }
  for (const y of [0.33, 1.07, 1.85]) frame.push(slab(-0.021, 0.021, y - 0.045, y, 0, 0.17));
  frame.push(slab(-0.027, 0.027, rails[1] - 0.11, rails[1] + 0.11, W - 0.2, W - 0.03));
  for (const s of [-1, 1]) for (const y of [-0.09, 0.09]) for (const z of [W - 0.185, W - 0.045]) frame.push(rivet(s * 0.028, rails[1] + y, z));
  frame.forEach(flatten);
  for (const s of [-1, 1]) {                       // keyhole and pull
    lock.push(new THREE.CylinderGeometry(0.011, 0.011, 0.004, 14).rotateZ(Math.PI / 2).translate(s * 0.0285, rails[1] - 0.02, W - 0.115), slab(s * 0.0285 - 0.002, s * 0.0285 + 0.002, rails[1] - 0.052, rails[1] - 0.02, W - 0.12, W - 0.11));
    frame.push(new THREE.TorusGeometry(0.045, 0.007, 8, 18, Math.PI).rotateZ(-Math.PI / 2).rotateY(s < 0 ? Math.PI : 0).translate(s * 0.027, rails[1] + 0.05, W - 0.115));
  }
  merge(bars, iron, door); merge(frame, plate, door); merge(lock, K.mats.dark, door);
  return (angle) => { door.rotation.y = angle; };
}
