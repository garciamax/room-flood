// Pallet racking: blue posts with holes in front, orange beams, and shelves of wire mesh that water falls through.
import * as THREE from 'three';
import { merge } from '../../shapes.js';

const bar = (x0, x1, y0, y1, z0, z1) =>
  new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
// A thin strut between two points in the plane of a frame.
const strut = (x, [y0, z0], [y1, z1], r) => {
  const l = Math.hypot(y1 - y0, z1 - z0);
  return new THREE.BoxGeometry(r, l, r * 1.6).rotateX(Math.atan2(z1 - z0, y1 - y0)).translate(x, (y0 + y1) / 2, (z0 + z1) / 2);
};

export function addRack(scene, { posts, z0, z1, top, shelves, face }, { blue, orange, wire, dark }) {
  const steel = [], beams = [], mesh = [], holes = [], out = face === z0 ? -1 : 1;
  for (const x of posts) {
    for (const z of [z0, z1 - 0.1]) {                // an open profile: a front and two sides
      const near = z === z0 ? z : z + 0.094, far = z === z0 ? z + 0.1 : z;
      steel.push(bar(x - 0.05, x + 0.05, 0.008, top, near, near + 0.006));
      for (const s of [-1, 1]) {
        const a = x + s * 0.047; steel.push(bar(a - 0.003, a + 0.003, 0.008, top, Math.min(near, far), Math.max(near, far)));
      }
      steel.push(bar(x - 0.075, x + 0.075, 0, 0.008, z - 0.02, z + 0.12));
    }
    const front = out < 0 ? z0 - 0.001 : z1 + 0.001;
    for (let y = 0.12; y < top - 0.05; y += 0.075) for (const s of [-1, 1]) holes.push(bar(x + s * 0.022 - 0.006, x + s * 0.022 + 0.006, y, y + 0.032, front - 0.001, front + 0.001));
    const a = z0 + 0.06, b = z1 - 0.06, n = Math.round(top / 0.62);
    for (let i = 0; i < n; i++) {                    // the zigzag that keeps a frame square
      const lo = 0.15 + (i * (top - 0.3)) / n, hi = 0.15 + ((i + 1) * (top - 0.3)) / n;
      steel.push(strut(x, i % 2 ? [lo, b] : [lo, a], i % 2 ? [hi, a] : [hi, b], 0.022));
    }
    for (const y of [0.15, top - 0.15]) steel.push(bar(x - 0.012, x + 0.012, y - 0.018, y + 0.018, a, b));
  }
  for (const y of shelves) posts.slice(1).forEach((x1, i) => {
    const a = posts[i] + 0.05, b = x1 - 0.05;
    for (const z of [z0 + 0.005, z1 - 0.055]) {
      beams.push(bar(a, b, y - 0.105, y - 0.004, z, z + 0.05));
      for (const x of [a, b - 0.012]) beams.push(bar(x, x + 0.012, y - 0.15, y + 0.03, z - 0.004, z + 0.054));
    }
    for (let x = a + 0.05; x < b; x += 0.06) mesh.push(bar(x - 0.0025, x + 0.0025, y - 0.005, y, z0 + 0.01, z1 - 0.01));
    for (let z = z0 + 0.1; z < z1 - 0.08; z += 0.1) mesh.push(bar(a, b, y - 0.01, y - 0.005, z - 0.003, z + 0.003));
    for (let x = a + 0.4; x < b - 0.2; x += 0.55) mesh.push(bar(x - 0.02, x + 0.02, y - 0.045, y - 0.01, z0 + 0.05, z1 - 0.05));
  });
  const g = new THREE.Group(); scene.add(g);
  merge(steel, blue, g); merge(beams, orange, g); merge(mesh, wire, g); merge(holes, dark, g).castShadow = false;
}
