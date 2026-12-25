// What the shop is fitted out with: shelves, the window stage, the train table, the counter and the ball bin.
import * as THREE from 'three';
import { merge, painted } from '../../shapes.js';
import { across, bead, block, rod, upright } from '../../lean.js';
import { picture, write } from '../../toys.js';
import { AWNING, BIN, BOARDS, COUNTER, PLINTH, SHELVES, SIDE, STAGE, TABLE, THICK } from './layout.js';

export const INK = { red: '#c4362a', cream: '#f4ecd8', teal: '#1f6468', yellow: '#efb32c', blue: '#2b6cab', green: '#4a9657' };
const TINTS = ['#e9b44c', '#5aa5b5', '#d9705c', '#7fb069', '#e9b44c'];

// A painted board with letters on it, facing +z. More than one colour: a letter each.
export function sign(K, text, wide, high, { paper = INK.cream, ink = [INK.red], edge = INK.red } = {}) {
  const map = picture(Math.min(1024, Math.round((256 * wide) / high)), 256, (g, w, h) => {
    g.fillStyle = edge; g.fillRect(0, 0, w, h); g.fillStyle = paper; g.beginPath(); g.roundRect(12, 12, w - 24, h - 24, 26); g.fill();
    let size = h * 0.6; const font = (s) => { g.font = `bold ${s}px Arial Rounded MT Bold, Arial, sans-serif`; };
    font(size); size *= Math.min(1, (w * 0.84) / g.measureText(text).width); font(size);
    let x = (w - g.measureText(text).width) / 2;
    [...text].forEach((c, i) => { font(size); const a = g.measureText(c).width; write(g, c, x + a / 2, h * 0.53, size, ink[i % ink.length]); x += a; });
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(wide, high, 0.02), K.std({ map, roughness: 0.5 }, { porous: 0.1 }));
  m.receiveShadow = true; return m;        // flat against something: it needs no shadow
}

// Shelves: birch boards between uprights, a coloured back behind every bay, a price rail, and what is sold there.
export function addShelves(scene, K, { birch }) {
  const pale = [], rail = [], tags = [], backs = TINTS.map((c) => [c]), top = BOARDS.at(-1);
  for (const { axis, ends, at: [n0, n1], signs } of SHELVES) {
    const x = axis === 'x', out = x ? -1 : 1, front = x ? n0 : n1, wall = x ? n1 : n0;
    const put = (a, b, y0, y1, c, d, mat, k) => (x ? K.box(a, b, y0, y1, Math.min(c, d), Math.max(c, d), mat, k) : K.box(Math.min(c, d), Math.max(c, d), y0, y1, a, b, mat, k));
    const slim = (list, a, b, y0, y1, c, d, r = 0.003) => list.push(x ? block(a, b, y0, y1, Math.min(c, d), Math.max(c, d), r) : block(Math.min(c, d), Math.max(c, d), y0, y1, a, b, r));
    const a0 = ends[0], a1 = ends.at(-1) + SIDE, off = (k) => front + out * k;   // k: how far out from the front edge
    slim(pale, a0, a1, 0, PLINTH - 0.022, off(-0.03), wall); put(a0, a1, PLINTH - 0.022, PLINTH, front, wall, birch, x ? 1 : -1);
    for (const e of ends) put(e, e + SIDE, PLINTH, top - THICK, front, wall, birch, 1);
    ends.slice(1).forEach((e, i) => {
      const a = ends[i] + SIDE, list = []; slim(list, a, e, PLINTH, top - THICK, wall + out * 0.012, wall, 0.002); backs[(i + (x ? 0 : 2)) % TINTS.length].push(...list);
      const m = sign(K, signs[i], 0.86, 0.23, { ink: [INK.red, INK.blue, INK.green, '#d98a12'], edge: INK.teal }), mid = (a + e) / 2;
      m.position.set(x ? mid : wall + 0.012, 2.28, x ? wall - 0.012 : mid); m.rotation.y = x ? Math.PI : Math.PI / 2; scene.add(m);
    });
    for (const y of BOARDS) {
      put(a0, a1, y - THICK, y, front, wall, birch, x ? 1 : -1); slim(rail, a0, a1, y - THICK - 0.004, y + 0.004, off(0), off(0.008), 0.002);
      for (let e = a0 + 0.24; e < a1 - 0.1; e += 0.3) slim(tags, e, e + 0.055, y - 0.032, y + 0.002, off(0.008), off(0.0105), 0.0008);
    }
  }
  scene.add(painted(K, [[INK.cream, pale], [INK.red, rail], ['#fffdf4', tags], ...backs], { roughness: 0.45 }, { porous: 0.15 }));
}

// The stage in the window, with a cloth-red top, and the low table the train drives on.
export function addTables(scene, K, { birch, felt, grass }) {
  const [a, b, c, d, t] = STAGE, cream = [], red = [], yellow = [];
  K.box(a, b, t - 0.03, t, c, d, felt, 1); cream.push(block(a + 0.02, b - 0.02, 0.07, t - 0.03, c, d - 0.02, 0.004)); red.push(block(a + 0.04, b - 0.04, 0, 0.07, c, d - 0.05, 0.003), block(a, b, t - 0.045, t - 0.004, d - 0.001, d + 0.006, 0.003));
  const n = 18; for (let i = 0; i < n; i++) (i % 2 ? red : yellow).push(across(0.05, 0.012, a + ((i + 0.5) * (b - a)) / n, 0.225, d - 0.018, 36));
  const [e, f, g, h, u] = TABLE; K.box(e + 0.05, f - 0.05, u - 0.03, u, g + 0.05, h - 0.05, grass, 1);
  for (const [p, q, r, s] of [[e, f, g, g + 0.05], [e, f, h - 0.05, h], [e, e + 0.05, g + 0.05, h - 0.05], [f - 0.05, f, g + 0.05, h - 0.05]]) K.box(p, q, 0.03, u + 0.0005, r, s, birch, q - p > 1 ? 1 : -1);
  red.push(block(e + 0.05, f - 0.05, 0, 0.03, g + 0.05, h - 0.05, 0.002));
  // trees round the track
  const leaf = [], bark = [], two = [];
  for (const [x, z, k] of [[-1.07, -1.38, 1], [-0.98, -1.29, 0.75], [1.66, -1.37, 1.05], [1.58, -1.28, 0.7], [-1.06, 0.36, 0.9], [1.68, 0.36, 0.85], [1.57, 0.4, 1.05], [-0.62, -1.02, 0.8], [1.2, -0.95, 0.9], [1.28, -0.03, 0.8], [-0.7, 0.02, 1]]) {
    bark.push(upright(0.007 * k, 0.03 * k, x, u + 0.015 * k, z, 10)); [[0.04, 0.05], [0.032, 0.078], [0.022, 0.104]].forEach(([r, y], i) => (i % 2 ? two : leaf).push(new THREE.ConeGeometry(r * k, 0.05 * k, 18).translate(x, u + y * k, z)));
  }
  // a small station beside the rails
  const [sx, sz] = [0.3, 0.375]; cream.push(block(sx - 0.11, sx + 0.11, u, u + 0.075, sz + 0.02, sz + 0.075, 0.002)); red.push(block(sx - 0.125, sx + 0.125, u + 0.075, u + 0.083, sz - 0.02, sz + 0.085, 0.002)); bark.push(block(sx - 0.2, sx + 0.2, u, u + 0.012, sz - 0.005, sz + 0.085, 0.002));
  for (const i of [-1, 1]) { bark.push(upright(0.003, 0.065, sx + i * 0.11, u + 0.043, sz - 0.01, 10)); two.push(block(sx + i * 0.055 - 0.02, sx + i * 0.055 + 0.02, u + 0.03, u + 0.06, sz + 0.017, sz + 0.021, 0.001)); }
  yellow.push(block(sx - 0.016, sx + 0.016, u + 0.012, u + 0.06, sz + 0.016, sz + 0.021, 0.001));
  scene.add(painted(K, [[INK.cream, cream], [INK.red, red], [INK.yellow, yellow], ['#3d7d45', leaf], ['#56995a', two], ['#7a5230', bark]], { roughness: 0.5 }, { porous: 0.15 }));
}

// The counter with a birch top, under a striped awning that hangs on rods from the ceiling.
export function addCounter(scene, K, { birch }, high) {
  const [a, b, c, d, t] = COUNTER, cream = [], red = [], teal = [], steel = [];
  K.box(a - 0.02, b + 0.02, t - 0.04, t, c - 0.02, d + 0.02, birch, -1); teal.push(block(a + 0.03, b - 0.01, 0, 0.09, c + 0.03, d - 0.03, 0.003));
  const n = 14; for (let i = 0; i < n; i++) (i % 2 ? red : cream).push(block(a, b, 0.09, t - 0.04, c + ((d - c) * i) / n, c + ((d - c) * (i + 1)) / n, 0.004));
  const { x: [p, q], z: [e, f], y: [lo, hi] } = AWNING, m = 12, slope = Math.atan2(hi - lo - 0.06, q - p), long = Math.hypot(hi - lo - 0.06, q - p);
  for (let i = 0; i < m; i++) {
    const z0 = e + ((f - e) * i) / m, z1 = e + ((f - e) * (i + 1)) / m, list = i % 2 ? cream : red, w = (z1 - z0) / 2;
    list.push(new THREE.BoxGeometry(long, 0.008, z1 - z0).rotateZ(slope).translate((p + q) / 2, (lo + hi) / 2 + 0.03, (z0 + z1) / 2));
    list.push(new THREE.BoxGeometry(0.008, 0.14, z1 - z0).translate(p, lo - 0.01, (z0 + z1) / 2), new THREE.CylinderGeometry(w, w, 0.008, 24, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI).rotateY(Math.PI / 2).translate(p, lo - 0.08, (z0 + z1) / 2));
  }
  for (const z of [e + 0.02, f - 0.02]) steel.push(rod(0.009, [p, lo + 0.06, z], [p, high, z], 12), rod(0.01, [p, lo + 0.055, z], [q, lo + 0.055, z], 12)); steel.push(rod(0.01, [p, lo + 0.055, e], [p, lo + 0.055, f], 12));
  scene.add(painted(K, [[INK.cream, cream], [INK.red, red], [INK.teal, teal], ['#b9bfc1', steel]], { roughness: 0.5 }, { porous: 0.25 }));
}

// The ball bin: a cage of wire on small feet, open at the top.
export function addBin(scene, K) {
  const { x: [a, b], z: [c, d], top } = BIN, wire = [], t = 0.01, bar = (r, p, q) => wire.push(rod(r, p, q, 6));
  for (const x of [a + t, b - t]) for (const z of [c + t, d - t]) { wire.push(rod(0.0095, [x, 0.012, z], [x, top, z], 12), bead(0.014, x, top, z), upright(0.018, 0.012, x, 0.006, z, 16)); }
  for (const y of [0.02, top]) for (const s of [0, 1]) { const z = s ? d - t : c + t, x = s ? b - t : a + t; bar(0.0075, [a + t, y, z], [b - t, y, z]); bar(0.0075, [x, y, c + t], [x, y, d - t]); }
  for (let y = 0.12; y < top - 0.05; y += 0.1) for (const s of [0, 1]) { const z = s ? d - t : c + t, x = s ? b - t : a + t; bar(0.0025, [a + t, y, z], [b - t, y, z]); bar(0.0025, [x, y, c + t], [x, y, d - t]); }
  const n = 7; for (let i = 1; i < n; i++) { const x = a + ((b - a) * i) / n, z = c + ((d - c) * i) / n; for (const s of [0, 1]) { bar(0.0025, [x, 0.02, s ? d - t : c + t], [x, top, s ? d - t : c + t]); bar(0.0025, [s ? b - t : a + t, 0.02, z], [s ? b - t : a + t, top, z]); } }
  merge(wire, K.std({ color: 0xd8dcdc, roughness: 0.35, metalness: 0.7 }, { porous: 0 }), scene);
  const m = sign(K, 'BALLS', 0.46, 0.17, { ink: [INK.red, INK.blue, INK.green] }); m.position.set((a + b) / 2, 0.62, c - 0.012); m.rotation.y = Math.PI; scene.add(m);
}
