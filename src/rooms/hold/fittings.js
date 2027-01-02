// What is fixed in the hold: the bench, the locker, the stove, the shored-up plank, and all that hangs on the beams.
import * as THREE from 'three';
import { ROOM } from '../../config.js';
import { lathe, merge } from '../../shapes.js';
import { bead, block, ringed, rod, swept, upright } from '../../lean.js';
import { noise } from '../../rock.js';
import { BEAM, BENCH, FISH, LAMPS, LOCKER, SEAM, SLINGS, STOVE } from './layout.js';

const { z0, h } = ROOM;

export function addBench(scene, { beam, plank, frame, iron }, rnd) {
  const { x: [a, b], z: [c, d], top } = BENCH, wood = [], dark = [], metal = [], n = 3, s = (d - c) / n;
  for (let i = 0; i < n; i++) wood.push(beam(a, b, top - 0.055 - rnd(0, 0.002), top - rnd(0, 0.002), c + i * s + 0.002, c + (i + 1) * s - 0.002));
  for (let x = a + 0.03; x < b - 0.05; x += 0.158) wood.push(beam(x + 0.002, Math.min(b - 0.03, x + 0.156), 0.06, top - 0.16, d - 0.06, d - 0.035 - rnd(0, 0.004)));
  dark.push(beam(a + 0.01, b - 0.01, top - 0.16, top - 0.055, d - 0.07, d - 0.02), beam(a + 0.03, b - 0.03, 0, 0.06, d - 0.07, d - 0.03));
  for (const x of [a + 0.01, b - 0.09]) dark.push(beam(x, x + 0.08, 0, top - 0.055, d - 0.1, d - 0.01));
  for (const [p, q] of [[a, a + 0.03], [b - 0.03, b]]) wood.push(beam(p + 0.005, q - 0.005, 0, top - 0.055, c, d - 0.09));
  for (const [k, e] of [[0.3, 0], [0.7, 0]]) { const x = a + (b - a) * k + e; metal.push(ringed(0.03, 0.005).translate(x, top - 0.115, d - 0.012), bead(0.008, x, top - 0.085, d - 0.014, [1, 1, 1], 10)); }
  merge(wood, plank, scene); merge(dark, frame, scene); merge(metal, iron, scene);
}

// A sea locker of planks, with rope handles.
export function addLocker(scene, { beam, plank, frame, iron, rope }) {
  const { x: [a, b], z: [c, d], top } = LOCKER, wood = [], dark = [], metal = [], n = 3, s = (top - 0.05) / n;
  for (let i = 0; i < n; i++) {
    const y = i * s + 0.002, t = (i + 1) * s - 0.002;
    wood.push(beam(a + 0.012, b - 0.012, y, t, c + 0.01, c + 0.035), beam(a + 0.012, b - 0.012, y, t, d - 0.035, d - 0.01));
    wood.push(beam(a + 0.01, a + 0.035, y, t, c + 0.035, d - 0.035), beam(b - 0.035, b - 0.01, y, t, c + 0.035, d - 0.035));
  }
  wood.push(beam(a, b, top - 0.048, top, c, d));
  for (const x of [a, b - 0.05]) for (const z of [c, d - 0.05]) dark.push(beam(x, x + 0.05, 0, top - 0.05, z, z + 0.05));
  for (const z of [c + 0.25, d - 0.25]) metal.push(block(a - 0.002, a + 0.012, top - 0.16, top - 0.02, z - 0.02, z + 0.02, 0.002));
  const mid = (c + d) / 2;
  merge([swept([[a + 0.01, 0.42, mid - 0.1, 0.009], [a - 0.02, 0.38, mid - 0.07, 0.009], [a - 0.025, 0.35, mid, 0.01], [a - 0.02, 0.38, mid + 0.07, 0.009], [a + 0.01, 0.42, mid + 0.1, 0.009]], 24, 10)], rope, scene);
  merge(wood, plank, scene); merge(dark, frame, scene); merge(metal, iron, scene);
}

// A little iron stove on three feet. Its pipe goes up through the deck.
export function addStove(scene, { iron, rust }) {
  const { x, z, r, top, pipe } = STOVE, list = [];
  const body = lathe([[0.001, 0.14], [0.13, 0.14], [0.165, 0.17], [0.17, 0.2], [0.158, 0.215], [0.15, 0.3], [0.15, 0.48], [0.158, 0.55], [0.17, 0.565], [0.17, 0.585], [r, 0.6], [r, top - 0.008], [r - 0.008, top], [0.001, top]], 40);
  list.push(body.translate(x, 0, z));
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / 3, c = Math.cos(a), s = Math.sin(a);
    list.push(swept([[x + c * 0.11, 0.17, z + s * 0.11, 0.022], [x + c * 0.16, 0.12, z + s * 0.16, 0.018], [x + c * 0.165, 0.05, z + s * 0.165, 0.013], [x + c * 0.19, 0.012, z + s * 0.19, 0.015], [x + c * 0.19, 0.001, z + s * 0.19, 0.012]], 22, 12));
  }
  list.push(block(x - 0.075, x + 0.075, 0.28, 0.45, z + 0.125, z + 0.162, 0.008), block(x - 0.05, x + 0.05, 0.2, 0.24, z + 0.13, z + 0.172, 0.005));
  for (let i = 0; i < 4; i++) list.push(block(x - 0.055, x + 0.055, 0.305 + i * 0.033, 0.32 + i * 0.033, z + 0.16, z + 0.167, 0.002));
  list.push(rod(0.006, [x + 0.06, 0.37, z + 0.16], [x + 0.06, 0.37, z + 0.195], 10), bead(0.011, x + 0.06, 0.37, z + 0.198, [1, 1, 1], 12), ringed(0.07, 0.004).rotateX(Math.PI / 2).translate(x, top, z + 0.04));
  merge(list, iron, scene);
  const p = z - 0.1, tube = [upright(pipe, h - top, x, (h + top) / 2, p, 24)];
  for (const y of [top + 0.02, 1.3, 1.95]) tube.push(upright(pipe + 0.006, 0.035, x, y, p, 24)); tube.push(upright(0.11, 0.012, x, h - 0.006, p, 28));
  merge(tube, rust, scene);
}

// The sprung plank: a black, wet seam with oakum hanging out of it. A board held by two props shuts it; whoever
// knocks them out lets the sea in. Returns what moves them.
export function addSeam(scene, { beam, plank, frame, dark, rope }, rnd) {
  const { x: [a, b], y } = SEAM, rags = [];
  const gap = new THREE.Shape(); const n = 24, wide = (i) => 0.003 + 0.014 * Math.sin((i / n) * Math.PI) * (0.6 + 0.8 * noise(i * 0.9, 2, 7));
  for (let i = 0; i <= n; i++) gap[i ? 'lineTo' : 'moveTo'](a + ((b - a) * i) / n, y + wide(i)); for (let i = n; i >= 0; i--) gap.lineTo(a + ((b - a) * i) / n, y - wide(i + 3));
  merge([new THREE.ShapeGeometry(gap).translate(0, 0, z0 + 0.003)], dark, scene).castShadow = false;
  for (let i = 0; i < 7; i++) { const x = rnd(a + 0.05, b - 0.05), l = rnd(0.05, 0.13); rags.push(swept([[x, y, z0, 0.004], [x + rnd(-0.01, 0.01), y - 0.01, z0 + 0.016, 0.005], [x + rnd(-0.02, 0.02), y - l, z0 + 0.008, 0.0015]], 10, 6)); }
  merge(rags, rope, scene);
  const shore = new THREE.Group(); shore.position.set(a - 0.04, y - 0.1, z0 + 0.02); scene.add(shore);
  merge([beam(0, b - a + 0.08, 0, 0.2, 0, 0.035)], plank, shore);
  merge([0.14, b - a - 0.06].map((x) => beam(x - 0.03, x + 0.03, -0.05, 0.25, 0.035, 0.065)), frame, shore);
  return (open) => { shore.rotation.z = -open * 1.2; shore.position.y = y - 0.1 - open * 0.02; };   // it swings down on the nail at one end
}

// Hooks, coils over a beam, old nets, and a sailor's washing.
export function addRigging(scene, K, { iron, rope, net, linen }, rnd) {
  const metal = [], lines = [], mesh = [];
  const eye = (x, y, z) => { metal.push(ringed(0.02, 0.005).translate(x, y, z), rod(0.006, [x, y + 0.02, z], [x, BEAM.y + 0.01, z], 8)); };
  for (const p of [...SLINGS.flat(), ...FISH]) eye(...p);
  for (const [x, y, z] of LAMPS) {                 // a short chain
    metal.push(rod(0.006, [x, BEAM.y - 0.03, z], [x, BEAM.y + 0.01, z], 8));
    const n = 4, l = (BEAM.y - 0.02 - y) / n;
    for (let i = 0; i < n; i++) metal.push(new THREE.TorusGeometry(l * 0.42, 0.0035, 6, 14).scale(0.6, 1.3, 1).rotateY(i % 2 ? Math.PI / 2 : 0).translate(x, y + (i + 0.5) * l, z));
  }
  // a hank: turns of rope hung over a beam, each a little different
  const hank = (x, z, turns, drop) => {
    for (let i = 0; i < turns; i++) {
      const o = z + (i - turns / 2) * 0.021, l = drop + rnd(-0.05, 0.05), b = BEAM.half + 0.011, k = rnd(-0.03, 0.03), t = h - 0.01;
      lines.push(swept([[x - b, t, o, 0.01], [x - b, BEAM.y, o, 0.01], [x - b * 0.8, BEAM.y - l * 0.6, o + k, 0.01], [x, BEAM.y - l, o + k * 1.5, 0.01], [x + b * 0.8, BEAM.y - l * 0.6, o + k, 0.01], [x + b, BEAM.y, o, 0.01], [x + b, t, o, 0.01]], 44, 8));
    }
  };
  hank(0.9, 0.62, 9, 0.17); hank(0.9, -2.0, 7, 0.12); hank(-3.3, 1.1, 10, 0.2); hank(2.3, 2.0, 8, 0.16); hank(2.3, -0.9, 6, 0.1);
  for (const [x, z] of [[-1.9, -1.35], [2.3, 0.55]]) {   // and a line along a beam, in bights
    const pts = []; for (let i = 0; i <= 12; i++) pts.push([x + BEAM.half + 0.013, BEAM.y + 0.16 - (i % 2) * 0.13 - rnd(0, 0.03), z + i * 0.07 - 0.42, 0.008]); lines.push(swept(pts, 90, 8));
  }
  merge(metal, iron, scene); merge(lines, rope, scene);

  // a net slung between two beams on the port side
  const A = [-1.8, -0.6], C = [-2.1, -1.75], nx = 20, nz = 7, at = (i, k) => {
    const u = i / nx, v = k / nz, dip = 0.3 * 4 * u * (1 - u) * (0.75 + 0.5 * v);
    return [A[0] + (A[1] - A[0]) * u, BEAM.y - 0.02 - dip + (noise(i * 0.4, k * 0.5, 3) - 0.5) * 0.08, C[0] + (C[1] - C[0]) * v + Math.sin(u * 9) * 0.02, 0.0024];
  };
  for (let k = -nx; k <= nx; k++) for (const s of [0, 1]) {
    const pts = []; for (let j = 0; j <= nz; j++) { const i = s ? k + j : nx - k - j; if (i >= 0 && i <= nx) pts.push(at(i, j)); } if (pts.length > 1) mesh.push(swept(pts, pts.length * 2, 4));
  }
  for (const k of [0, nz]) mesh.push(swept(Array.from({ length: nx + 1 }, (_, i) => [...at(i, k).slice(0, 3), 0.006]), 60, 6));
  merge(mesh, net, scene);

  // washing over a line between the last two beams
  const line = (x) => BEAM.y - 0.1 - 0.05 * Math.sin(((x + 3.3) / 1.4) * Math.PI), lz = 0.15, cloth = [];
  merge([swept(Array.from({ length: 9 }, (_, i) => [-3.3 + i * 0.175, line(-3.3 + i * 0.175), lz, 0.005]), 40, 7)], rope, scene);
  for (const [x, w, a, b] of [[-3.02, 0.3, 0.42, 0.3], [-2.55, 0.36, 0.55, 0.38]]) {
    const g = new THREE.PlaneGeometry(w, a + b, 16, 40), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i) + (a + b) / 2 - a, side = v < 0 ? 1 : -1, d = Math.abs(v);   // v: along the cloth from the line
      const turn = Math.min(1, d / 0.016), sway = Math.sin(u * 26 + x * 7) * 0.016 * Math.min(1, d * 3);
      p.setXYZ(i, x + u * (1 - d * 0.18), line(x + u) + 0.007 - Math.max(0, d - 0.008), lz + side * (turn * 0.009 + d * 0.03) + sway); uv.setXY(i, u * 5, v * 5);
    }
    g.computeVertexNormals(); cloth.push(g);
  }
  merge(cloth, linen, scene);
}
