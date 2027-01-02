// A crab pot: a slatted floor, three hoops, a net over them, and its line thrown on top. 84 cm long.
import * as THREE from 'three';
import { merge } from '../shapes.js';
import { bead, block, rod, swept } from '../lean.js';

const X = 0.4, Z = 0.27, FOOT = 0.05, UP = 0.4, MID = 0.24;
export default {
  mass: 7, rel: 0.7, make,
  parts: [[0, 0.03 - MID, 0, X, 0.03, Z], [0, 0.17 - MID, 0, X, 0.11, Z * 0.94], [0, 0.35 - MID, 0, X, 0.08, Z * 0.66]],
};
// The net: a half round over the floor. a from 0 to PI, from one side to the other.
const over = (x, a, r = 1) => [x, FOOT + Math.sin(a) ** 0.85 * UP * r, Math.cos(a) * (Z - 0.015) * r];

async function make(K) {
  const wood = await K.surf('kitchen_wood', { color: 0x8a6b48, roughness: 0.85 }, { porous: 0.5 }), g = new THREE.Group();
  const net = K.std({ color: 0x8c4f28, roughness: 0.95 }, { porous: 0.5 });
  const line = K.std({ color: 0xa39249, roughness: 0.9 }, { porous: 0.5 }), slats = [], cord = [], rope = [];
  for (let i = 0; i < 6; i++) slats.push(block(-X, X, 0.024, 0.044, -Z + i * 0.0985, -Z + 0.0475 + i * 0.0985, 0.003));
  for (const x of [-X + 0.03, 0, X - 0.03]) {
    slats.push(block(x - 0.022, x + 0.022, 0, 0.024, -Z, Z, 0.003));
    slats.push(swept(Array.from({ length: 11 }, (_, i) => [...over(x, (i / 10) * Math.PI, 0.985), 0.011]), 44, 10));
  }
  for (const a of [0.5, 1.2, Math.PI - 1.2, Math.PI - 0.5]) {
    slats.push(rod(0.009, over(-X + 0.01, a, 0.97), over(X - 0.01, a, 0.97), 8));
  }
  // two sets of cords, aslant, make the meshes
  const run = X * 2 - 0.06, lean = 0.42, n = 22;
  for (const s of [-1, 1]) for (let i = -10; i < n + 10; i++) {
    const pts = [];
    for (let k = 0; k <= 14; k++) {
      const x = s * (-X + 0.03 + (i / n) * run + (k / 14 - 0.5) * lean * 1.6), a = (k / 14) * Math.PI;
      if (Math.abs(x) <= X - 0.02) pts.push([...over(x, a, 1.005), 0.0026]);
    }
    if (pts.length > 2) cord.push(swept(pts, pts.length * 3, 4));
  }
  for (const s of [-1, 1]) for (let i = 1; i < 12; i++) {    // the ends, drawn to a small hole
    const a = (i / 12) * Math.PI, hole = [s * (X - 0.1), 0.22 + Math.sin(a) * 0.05, Math.cos(a) * 0.05];
    cord.push(rod(0.0026, over(s * (X - 0.03), a, 0.98), hole, 4));
  }
  // the line: loose loops over one end, and a cork float
  const loops = Array.from({ length: 64 }, (_, i) => {
    const t = i / 63, a = t * Math.PI * 9, r = 0.1 + 0.05 * Math.sin(t * 21);
    const x = 0.17 + Math.cos(a) * r * 1.1, z = Math.sin(a) * (r + 0.07), y = over(0, Math.acos(Math.max(-1, Math.min(1, z / (Z - 0.01)))))[1];
    return [x, y + 0.014 + 0.018 * (i % 5) / 4, z, 0.0085];
  });
  rope.push(swept(loops, 260, 10));
  merge(slats, wood, g); merge(cord, net, g); merge(rope, line, g);
  merge([bead(0.045, -0.12, FOOT + UP + 0.03, 0.03, [1.5, 1, 1], 20)], K.std({ color: 0x9a3b1f, roughness: 0.7 }, { porous: 0.3 }), g);
  return g;
}
