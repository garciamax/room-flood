// The boat pond with the lighthouse in its middle, and the pipe that has burst in the corner.
import * as THREE from 'three';
import { bowl, loft } from '../../basins.js';
import { lathe, merge, painted } from '../../shapes.js';
import { bead, ringed, rod, swept, upright } from '../../lean.js';
import { LEAK, LIGHTHOUSE, POND } from './layout.js';

export function addPond(scene, K) {
  const B = POND, y = B.rim, end = Math.min(...B.half) - 0.012, { std } = K;
  const blue = std({ color: 0x5fb4c9, roughness: 0.2 }, { porous: 0 });
  // Its outside gets wet from what runs over, and it stands in the flood: a shell of its own.
  const skin = std({ color: 0xc4362a, roughness: 0.4 }, { porous: 0.05, shell: true }), lip = std({ color: 0xf4ecd8, roughness: 0.3 }, { porous: 0.05 });
  const inside = Array.from({ length: 22 }, (_, i) => { const o = B.wall + B.slope * (1 - Math.cos(((i + 1) / 22) * (Math.PI / 2))); return [o, bowl(B, o)]; });
  const out = [[end, 0], [0.05, 0], [0.045, 0.012], [0.04, 0.05], [0.04, 0.07], [0.028, 0.08], [0.028, y - 0.06]];
  const rim = [[0.012, y - 0.045], [0.003, y - 0.03], [0, y - 0.016], [0.006, y - 0.004], [0.018, y], [B.wall * 0.8, y], [B.wall * 0.95, y - 0.003]];
  const [a, b, c] = loft(B, [...out, ...rim, ...inside, [end, B.floor]], [out.length - 1, out.length + rim.length - 1], 112);
  for (const [g, m] of [[a, skin], [b, lip], [c, blue]]) merge([g], m, scene);

  // the lighthouse stands on rocks and spouts from under its gallery
  const [px, pz] = B.at, { r, spout, top } = LIGHTHOUSE, red = [], cream = [], dark = [], rock = [], brass = [], foot = B.floor;
  const wide = (h) => r - 0.028 * ((h - foot) / (spout - foot)), bands = 6;
  for (let i = 0; i < bands; i++) { const p = foot + ((spout - foot) * i) / bands, q = foot + ((spout - foot) * (i + 1)) / bands; (i % 2 ? cream : red).push(lathe([[0.001, p], [wide(p), p], [wide(q), q], [0.001, q]], 40)); }
  for (let i = 0; i < 13; i++) { const k = i * 2.4, d = r + 0.03 + (i % 3) * 0.035; rock.push(boulder(0.055 + (i % 4) * 0.013, i).scale(1, 0.75 + (i % 3) * 0.2, 1).rotateY(k).translate(Math.cos(k) * d, foot + 0.02 + (i % 2) * 0.02, Math.sin(k) * d)); }
  cream.push(upright(0.088, 0.016, 0, spout + 0.03, 0, 40)); brass.push(ringed(0.083, 0.003).rotateX(Math.PI / 2).translate(0, spout + 0.082, 0));
  for (let i = 0; i < 14; i++) { const k = (i / 14) * Math.PI * 2; brass.push(rod(0.002, [Math.cos(k) * 0.083, spout + 0.036, Math.sin(k) * 0.083], [Math.cos(k) * 0.083, spout + 0.082, Math.sin(k) * 0.083], 6)); }
  for (let i = 0; i < 4; i++) { const k = (i * Math.PI) / 2; brass.push(rod(0.0085, [Math.cos(k) * 0.05, spout - 0.012, Math.sin(k) * 0.05], [Math.cos(k) * 0.115, spout + 0.002, Math.sin(k) * 0.115], 14)); }
  red.push(upright(0.054, 0.012, 0, spout + 0.156, 0, 36), lathe([[0.001, spout + 0.162], [0.062, spout + 0.162], [0.045, spout + 0.19], [0.02, spout + 0.215], [0.001, spout + 0.222]], 36), bead(0.011, 0, top - 0.032, 0)); dark.push(upright(0.004, 0.03, 0, top - 0.015, 0, 8));
  for (let i = 0; i < 8; i++) { const k = (i / 8) * Math.PI * 2; dark.push(rod(0.003, [Math.cos(k) * 0.045, spout + 0.036, Math.sin(k) * 0.045], [Math.cos(k) * 0.045, spout + 0.152, Math.sin(k) * 0.045], 6)); }
  const g = painted(K, [['#c4362a', red], ['#f7f1e1', cream], ['#22282b', dark], ['#7d8280', rock], ['#cfa347', brass]], { roughness: 0.3 }); g.position.set(px, 0, pz); scene.add(g);
  const light = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.11, 28), std({ color: 0xfff0c4, roughness: 0.25, emissive: 0xffc766, emissiveIntensity: 1.8 }, { porous: 0 }));
  light.position.set(px, spout + 0.093, pz); scene.add(light);
}

// A stone: a ball cut flat by a few planes, so it has broad faces and blunt edges.
function boulder(r, seed) {
  const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new THREE.Vector3();
  const cuts = Array.from({ length: 11 }, (_, i) => {
    const y = 1 - (2 * i + 1) / 11, a = i * 2.4 + seed * 1.7, q = Math.sqrt(1 - y * y);
    return [new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q), 0.72 + 0.16 * Math.abs(Math.sin(i * 5.1 + seed * 2.3))];
  });
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); let k = 1;
    for (const [n, d] of cuts) { const c = v.dot(n); if (c > 0) k = Math.min(k, d / c); }
    v.multiplyScalar(k * r); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}

// A pipe up the corner, split where it bends to run along the wall. Returns its wheel.
export function addLeak(scene, K, high) {
  const { x, z, burst, valve } = LEAK, { copper, brass, steel, dark } = K.mats, pipe = [], ends = [], clips = [];
  pipe.push(rod(0.03, [x, 0, z], [x, high, z], 24)); for (const y of [0.05, valve - 0.09, valve + 0.09, burst - 0.08, burst + 0.08]) ends.push(upright(0.039, 0.042, x, y, z, 24));
  for (const y of [0.5, 1.75, 2.9]) clips.push(rod(0.01, [x, y, z], [-5, y, z], 10), upright(0.036, 0.02, x, y, z, 24));
  merge(pipe, copper, scene); merge(ends, brass, scene); merge(clips, steel, scene);
  merge([swept([[x + 0.022, burst - 0.05, z + 0.018, 0.001], [x + 0.022, burst, z + 0.018, 0.012], [x + 0.022, burst + 0.05, z + 0.018, 0.001]], 12, 10)], dark, scene);
  return K.addWheel(x + 0.11, valve, z);
}
