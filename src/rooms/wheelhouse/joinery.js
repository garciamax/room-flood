// Woodwork and what hangs on it: boarded walls, deck beams, the chart table, the bench, round windows, flags, lamps.
import * as THREE from 'three';
import { merge } from '../../shapes.js';
import { bead, block, ringed, rod, swept, upright } from '../../lean.js';
import { picture, sticker, write } from '../../toys.js';
import { DOOR, ROOM, WINDOW } from '../../config.js';
import { BENCH, PORT, PORTS, SHELF, TABLE } from './layout.js';

export const DADO = 0.98, BACK = 0.014;            // how high the dark boards go, and how thick all boards are
const SERIF = 'Georgia, "Times New Roman", serif';

// Upright boards, flush with the walls of the room, so that the water ends where they do.
export function addBoards(scene, { mahogany, cream, beam }) {
  const { x0, x1, z0, z1, h } = ROOM, w = WINDOW, d = DOOR, low = [], high = [], gap = 0.0025;
  const run = (axis, at, out, a, b, y0, y1) => {
    const n = Math.max(1, Math.round((b - a) / 0.115)), s = (b - a) / n, p = Math.min(at, at + out * BACK), q = Math.max(at, at + out * BACK);
    for (let i = 0; i < n; i++) for (const [lo, hi, list] of [[0, DADO, low], [DADO, h, high]]) {
      const u = Math.max(lo, y0), v = Math.min(hi, y1), l = a + i * s + gap, r = a + (i + 1) * s - gap; if (v - u < 0.02) continue;
      list.push(axis === 'x' ? beam(l, r, u, v, p, q) : beam(p, q, u, v, l, r));
    }
  };
  run('z', x0, -1, z0, z1, 0, h); run('x', z1, 1, x0, x1, 0, h);
  run('x', z0, -1, x0, w.x0, 0, h); run('x', z0, -1, w.x1, x1, 0, h); run('x', z0, -1, w.x0, w.x1, 0, w.y0); run('x', z0, -1, w.x0, w.x1, w.y1, h);
  run('z', x1, 1, z0, d.z0, 0, h); run('z', x1, 1, d.z1, z1, 0, h); run('z', x1, 1, d.z0, d.z1, d.y1, h); run('z', x1, 1, d.z0, d.z1, 0, d.y0);
  // a rail where the colours meet, and a skirting board
  const c = 0.075; for (const [y0, y1, t] of [[DADO - 0.03, DADO + 0.03, 0.022], [0, 0.1, 0.016]]) {
    low.push(beam(x0, x0 + t, y0, y1, z0, z1), beam(x0, x1, y0, y1, z1 - t, z1), beam(x0, x1, y0, y1, z0, z0 + t), beam(x1 - t, x1, y0, y1, z0, d.z0 - c), beam(x1 - t, x1, y0, y1, d.z1 + c, z1));
  }
  // the boards end behind these at the sides and the top of the window
  const e = 0.012; low.push(beam(w.x0, w.x0 + e, w.y0, w.y1, z0 - 0.1, z0 + 0.004), beam(w.x1 - e, w.x1, w.y0, w.y1, z0 - 0.1, z0 + 0.004), beam(w.x0, w.x1, w.y1 - e, w.y1, z0 - 0.1, z0 + 0.004));
  // deck beams from side to side
  for (let z = -1.75; z < z1; z += 0.7) low.push(beam(x0, x1, h - 0.11, h, z - 0.045, z + 0.045));
  merge(low, mahogany, scene); merge(high, cream, scene);
}

export function addTable(scene, K, { mahogany, brass, beam }) {
  const { x: [a, b], z: [c, d], top } = TABLE, wood = [], metal = [], f = b - 0.03;
  wood.push(beam(a, b, top - 0.035, top, c, d), beam(a, f, 0.08, top - 0.035, c + 0.03, d - 0.03), beam(a, f - 0.04, 0, 0.08, c + 0.06, d - 0.06));
  const n = 5, y0 = 0.12, s = (top - 0.06 - y0) / n;   // flat drawers for charts, with a gap round each
  for (let i = 0; i < n; i++) for (const [p, q] of [[c + 0.06, (c + d) / 2 - 0.01], [(c + d) / 2 + 0.01, d - 0.06]]) {
    const y = y0 + i * s; wood.push(beam(f, f + 0.014, y + 0.005, y + s - 0.005, p, q));
    for (const k of [0.25, 0.75]) { const z = p + (q - p) * k; metal.push(block(f + 0.012, f + 0.017, y + s / 2 - 0.016, y + s / 2 + 0.016, z - 0.045, z + 0.045, 0.002), swept([[f + 0.015, y + s / 2, z - 0.032, 0.004], [f + 0.032, y + s / 2 - 0.008, z - 0.02, 0.004], [f + 0.032, y + s / 2 - 0.008, z + 0.02, 0.004], [f + 0.015, y + s / 2, z + 0.032, 0.004]], 20, 8)); }
  }
  // the shelf above it
  const S = SHELF; wood.push(beam(...S.x, S.top - S.t, S.top, ...S.z));
  for (const z of [S.z[0] + 0.15, S.z[1] - 0.15]) metal.push(rod(0.007, [S.x[0] + 0.004, S.top - 0.2, z], [S.x[1] - 0.03, S.top - S.t, z]), rod(0.007, [S.x[0] + 0.006, S.top - 0.22, z], [S.x[0] + 0.006, S.top - S.t, z]));
  merge(wood, mahogany, scene); merge(metal, brass, scene);
  const N = K.LITE ? 512 : 1024, map = chart(N), paper = sticker(K, 1.02, 0.66, map); paper.material.roughness = 0.9;
  paper.rotation.set(-Math.PI / 2, 0, Math.PI / 2); paper.position.set((a + b) / 2 + 0.02, top + 0.0015, -0.02); scene.add(paper);
  return map;
}

// A chart: depths, a coast, islands, a compass rose, and the course in red pencil.
const chart = (N) => picture(N, Math.round(N * 0.647), (g, W, H) => {
  g.scale(W / 1024, W / 1024); const w = 1024, h = 663; g.fillStyle = '#e9dfc3'; g.fillRect(0, 0, w, h);
  const blob = (x, y, r, k, wob) => { g.beginPath(); for (let i = 0; i <= 90; i++) { const a = (i / 90) * Math.PI * 2, q = r * (1 + wob * (Math.sin(a * 3 + k) * 0.5 + Math.sin(a * 5 + k * 2.3) * 0.3 + Math.sin(a * 11 + k * 4.1) * 0.13)); g.lineTo(x + Math.cos(a) * q * 1.35, y + Math.sin(a) * q); } g.closePath(); };
  const lands = [[70, 90, 210, 1.2, 0.4], [960, 610, 200, 3.1, 0.4], [520, 250, 52, 5.2, 0.6], [640, 330, 26, 2.2, 0.6], [350, 520, 40, 0.4, 0.6]];
  for (const [e, c] of [[52, '#cfdccf'], [26, '#b5d0cf']]) for (const [x, y, r, k, q] of lands) { g.fillStyle = c; blob(x, y, r + e, k, q); g.fill(); }
  for (const [x, y, r, k, q] of lands) { blob(x, y, r, k, q); g.fillStyle = '#d9bd7c'; g.fill(); g.strokeStyle = '#4c3a20'; g.lineWidth = 2.5; g.stroke(); }
  g.strokeStyle = 'rgba(60,70,80,.35)'; g.lineWidth = 1; for (let i = 1; i < 10; i++) { g.beginPath(); g.moveTo(i * 102.4, 0); g.lineTo(i * 102.4, h); g.moveTo(0, i * 82); g.lineTo(w, i * 82); g.stroke(); }
  for (let i = 0; i < 170; i++) write(g, `${3 + ((i * 37) % 58)}`, 30 + ((i * 193.7) % 964), 30 + ((i * 87.3) % 604), 11, 'rgba(40,50,60,.7)', SERIF);
  g.save(); g.translate(800, 170); g.strokeStyle = '#8c2f4a'; g.lineWidth = 1.5; for (const r of [88, 74]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
  for (let i = 0; i < 32; i++) { g.rotate(Math.PI / 16); g.beginPath(); g.moveTo(0, -74); g.lineTo(0, i % 8 === 7 ? -8 : -88); g.stroke(); } g.restore();
  g.strokeStyle = '#b3261c'; g.lineWidth = 3; g.setLineDash([14, 7]); g.beginPath(); for (const p of [[250, 330], [430, 400], [700, 440], [790, 520]]) g.lineTo(...p); g.stroke(); g.setLineDash([]);
  for (const [x, y] of [[250, 330], [430, 400], [700, 440]]) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.stroke(); }
  g.strokeStyle = '#2c2f33'; g.lineWidth = 7; g.strokeRect(14, 14, w - 28, h - 28); g.lineWidth = 1.5; g.strokeRect(24, 24, w - 48, h - 48);
  write(g, 'THE DRY ISLANDS', 520, 590, 30, '#2c2f33', SERIF); write(g, 'soundings in fathoms', 520, 616, 15, '#2c2f33', `italic ${SERIF}`);
});

export function addBench(scene, K, { mahogany, beam }) {
  const { x: [a, b], z: [c, d], top } = BENCH, wood = [], soft = [], n = 3, s = (b - a) / n, f = c + 0.02;
  wood.push(beam(a, b, top - 0.11, top - 0.08, c, d), beam(a + 0.02, b - 0.02, 0.07, top - 0.11, f, d), beam(a + 0.05, b - 0.05, 0, 0.07, c + 0.07, d));
  for (let i = 0; i < n; i++) { const p = a + i * s + 0.05, q = a + (i + 1) * s - 0.05; for (const [l, r, u, v] of [[p, q, 0.1, 0.14], [p, q, top - 0.17, top - 0.13], [p, p + 0.05, 0.14, top - 0.17], [q - 0.05, q, 0.14, top - 0.17]]) wood.push(beam(l, r, u, v, f - 0.012, f)); }
  for (let i = 0; i < n; i++) soft.push(block(a + i * s + 0.003, a + (i + 1) * s - 0.003, top - 0.08, top, c + 0.005, d, 0.022));
  merge(wood, mahogany, scene); merge(soft, K.std({ color: 0x173a34, roughness: 0.55 }, { porous: 0.4 }), scene);
}

// Round windows in brass, as thick as a hand, bolted to the boards. Behind the glass is the same sea.
export function addPorts(scene, { brass }, view) {
  const metal = [], panes = [], { y, r } = PORT;
  for (const [side, z] of PORTS) {
    const s = side === 'w' ? 1 : -1, x = side === 'w' ? ROOM.x0 : ROOM.x1, put = (g) => g.rotateY((s * Math.PI) / 2).translate(x, y, z);
    metal.push(put(ringed(r + 0.024, 0.026).scale(1, 1, 0.7)), put(ringed(r + 0.002, 0.013).translate(0, 0, 0.012)));
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39; metal.push(put(bead(0.0095, Math.cos(a) * (r + 0.026), Math.sin(a) * (r + 0.026), 0.018, [1, 1, 0.8], 10))); }
    metal.push(put(block(-0.03, 0.03, r + 0.03, r + 0.075, 0, 0.022, 0.005)), put(bead(0.017, 0, -r - 0.06, 0.02)));
    panes.push(put(new THREE.CircleGeometry(r, 40).translate(0, 0, 0.004)));
  }
  merge(metal, brass, scene); merge(panes, view, scene).castShadow = false;
}

// A steel door to the deck, with a round window and a dog at every corner.
export function addDoor(scene, { white, brass, iron }, view) {
  const d = DOOR, x = ROOM.x1, w = d.z1 - d.z0, h = d.y1 - d.y0, c = 0.07, z = -w / 2, metal = [], dark = [];
  merge([block(x - 0.03, x, d.y0 - 0.05, d.y1 + c, d.z0 - c, d.z0, 0.006), block(x - 0.03, x, d.y0 - 0.05, d.y1 + c, d.z1, d.z1 + c, 0.006), block(x - 0.03, x, d.y1, d.y1 + c, d.z0, d.z1, 0.006), block(x - 0.03, x, d.y0 - 0.05, d.y0, d.z0, d.z1, 0.006)], white, scene);
  const door = new THREE.Group(); door.position.set(x - 0.005, d.y0, d.z1); scene.add(door);
  merge([block(0, 0.045, 0.004, h - 0.004, 0.004 - w, -0.004, 0.012), block(-0.012, 0.002, 0.09, 0.13, 0.1 - w, -0.1, 0.004), block(-0.012, 0.002, 0.72, 0.76, 0.1 - w, -0.1, 0.004)], white, door);
  const turn = (g) => g.rotateY(-Math.PI / 2).translate(0, 1.4, z);
  metal.push(turn(ringed(0.17, 0.018)), turn(ringed(0.148, 0.01).translate(0, 0, 0.01))); for (let i = 0; i < 8; i++) metal.push(turn(bead(0.008, Math.cos(i * 0.785) * 0.172, Math.sin(i * 0.785) * 0.172, 0.016, [1, 1, 0.8], 10)));
  for (const y of [0.3, 1.0, 1.7]) for (const u of [0.07 - w, -0.07]) { dark.push(rod(0.016, [-0.03, y, u], [0.002, y, u], 14)); metal.push(swept([[-0.03, y + 0.03, u, 0.011], [-0.034, y, u, 0.013], [-0.04, y - 0.06, u, 0.01], [-0.045, y - 0.12, u, 0.008]], 20, 10)); }
  merge(metal, brass, door); merge(dark, iron, door);
  const pane = merge([turn(new THREE.CircleGeometry(0.148, 36).translate(0, 0, 0.003))], view, door); pane.castShadow = false;
  return door;
}

// Five flags of the signal code over the bench. Whoever can read them has been warned.
export function addFlags(scene, K, brass) {
  const { z1 } = ROOM, wide = 0.36, high = 0.28, y = 2.3, z = z1 - 0.02, a = -1.35, step = 0.56, N = 5, s = K.LITE ? 64 : 128;
  const map = picture(s * N, s, (g) => {
    g.scale(s / 100, s / 100); const R = '#c02a20', Y = '#f0c22e', B = '#1d3f8f', K0 = '#16181b', W0 = '#f2efe6';
    const tri = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach((q) => g.lineTo(...q)); g.fill(); }, sq = (c, ...q) => { g.fillStyle = c; g.fillRect(...q); };
    [() => { sq(W0, 0, 0, 100, 100); tri(R, [50, 0], [100, 50], [50, 100], [0, 50]); },
      () => { sq(Y, 0, 0, 100, 100); sq(K0, 50, 0, 50, 50); sq(K0, 0, 50, 50, 50); },
      ...[0, 1].map(() => () => { sq(Y, 0, 0, 100, 100); tri(R, [0, 0], [100, 0], [100, 100]); }),
      () => { sq(Y, 0, 0, 100, 100); sq(B, 0, 20, 100, 60); }].forEach((draw, i) => { g.save(); g.translate(i * 100, 0); draw(); g.restore(); });
  });
  const cloth = [];
  for (let i = 0; i < N; i++) {
    const g = new THREE.PlaneGeometry(wide, high, 14, 6), p = g.attributes.position, uv = g.attributes.uv;
    for (let k = 0; k < p.count; k++) { p.setZ(k, 0.008 * Math.sin(p.getX(k) * 22 + i * 2) * (0.6 - p.getY(k) / high)); uv.setX(k, (i + 0.004 + uv.getX(k) * 0.992) / N); }
    g.computeVertexNormals(); cloth.push(g.rotateY(Math.PI).translate(a + (N - 1 - i) * step, y - high / 2 - 0.012, z - 0.012));
  }
  merge(cloth, K.std({ map, roughness: 0.95, side: THREE.DoubleSide }, { porous: 0.6 }), scene);
  const l = a - 0.4, r = a + (N - 1) * step + 0.4; merge([rod(0.004, [l, y - 0.01, z - 0.012], [r, y - 0.01, z - 0.012], 8), bead(0.014, l, y - 0.01, z - 0.01), bead(0.014, r, y - 0.01, z - 0.01), rod(0.006, [l, y - 0.01, z1], [l, y - 0.01, z - 0.014], 8), rod(0.006, [r, y - 0.01, z1], [r, y - 0.01, z - 0.014], 8)], brass, scene);
}

// The name of the ship on a board over the window, and a framed chart by the bench.
export function addSigns(scene, K, { mahogany, brass, beam }, map) {
  const { z0, z1 } = ROOM, x = (WINDOW.x0 + WINDOW.x1) / 2, y = 2.47, N = K.LITE ? 512 : 1024;
  const name = sticker(K, 1.3, 0.16, picture(N, N / 8, (g, W, H) => { g.scale(W / 1024, W / 1024); g.fillStyle = '#2a120a'; g.fillRect(0, 0, 1024, 128); g.strokeStyle = '#d6a548'; g.lineWidth = 5; g.strokeRect(12, 12, 1000, 104); write(g, 'S. S.  WATERTIGHT', 512, 68, 72, '#e0b254', SERIF); }));
  name.position.set(x, y, z0 + 0.0225); scene.add(name);
  const wood = [block(x - 0.68, x + 0.68, y - 0.1, y + 0.1, z0, z0 + 0.021, 0.006)], fx = -1.95, fy = 1.6, w = 0.72, h = 0.466, c = 0.035;
  for (const [a, b, p, q] of [[-w / 2 - c, w / 2 + c, h / 2, h / 2 + c], [-w / 2 - c, w / 2 + c, -h / 2 - c, -h / 2], [-w / 2 - c, -w / 2, -h / 2, h / 2], [w / 2, w / 2 + c, -h / 2, h / 2]]) wood.push(beam(fx + a, fx + b, fy + p, fy + q, z1 - 0.022, z1));
  merge(wood, mahogany, scene); const paper = sticker(K, w, h, map); paper.rotation.y = Math.PI; paper.position.set(fx, fy, z1 - 0.008); scene.add(paper);
  // a barometer beside it
  const bx = 2.55, r = 0.085; merge([rod(r, [bx, 1.62, z1 - 0.045], [bx, 1.62, z1], 40), ringed(r - 0.003, 0.009).translate(bx, 1.62, z1 - 0.046), ringed(0.014, 0.004).translate(bx, 1.62 + r + 0.012, z1 - 0.02)], brass, scene);
  const face = new THREE.Mesh(new THREE.CircleGeometry(r - 0.008, 40), K.std({ color: 0x9a9a9a, roughness: 0.5, map: picture(256, 256, (g) => {
    g.fillStyle = '#f4f0e2'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); g.fillStyle = '#1c2733';
    for (let i = 0; i <= 30; i++) { g.save(); g.rotate(-2.3 + (i / 30) * 4.6); g.fillRect(-1, -112, 2, i % 5 ? 12 : 22); g.restore(); }
    write(g, 'RAIN', -52, -34, 20, '#1c2733', SERIF); write(g, 'CHANGE', 0, -70, 18, '#1c2733', SERIF); write(g, 'FAIR', 52, -34, 20, '#1c2733', SERIF);
    g.rotate(-2.1); g.fillStyle = '#b3261c'; g.beginPath(); g.moveTo(-4, 24); g.lineTo(4, 24); g.lineTo(0, -100); g.fill();
  }) }, { porous: 0 })); face.rotation.y = Math.PI; face.position.set(bx, 1.62, z1 - 0.047); scene.add(face);
}

// Ship's lamps under the beams: a glass in a brass cage.
export const LAMPS = [[-0.75, 0.7], [2.35, 0.7]], LAMP = 2.42;
export function addLamps(scene, K, { brass }) {
  const metal = [], glow = [], { h } = ROOM;
  for (const [x, z] of LAMPS) {
    glow.push(bead(0.052, x, LAMP, z, [1, 1.35, 1], 24)); metal.push(upright(0.075, 0.03, x, LAMP + 0.085, z, 32, 0.05), rod(0.012, [x, LAMP + 0.09, z], [x, h, z], 12), upright(0.055, 0.014, x, h - 0.007, z, 28));
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3, c = Math.cos(a), s = Math.sin(a); metal.push(swept([[0.066, 0.075], [0.076, 0.02], [0.068, -0.05], [0.03, -0.095], [0.001, -0.1]].map(([r, y]) => [x + c * r, LAMP + y, z + s * r, 0.003]), 20, 6)); }
    metal.push(ringed(0.077, 0.003).rotateX(Math.PI / 2).translate(x, LAMP + 0.01, z));
  }
  merge(metal, brass, scene).castShadow = false; merge(glow, K.std({ color: 0xfff0d4, emissive: 0xffcf8c, emissiveIntensity: 3, roughness: 0.3 }, { porous: 0 }), scene).castShadow = false;
}
