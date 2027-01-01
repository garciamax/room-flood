// The wall ahead: shower glass, navy cupboards with the oak tower between them; and what hangs on the walls.
import * as THREE from 'three';
import { ROOM } from '../../config.js';
import { glassMaterial } from '../../glass.js';
import { block, rod } from '../../lean.js';
import { CUPBOARD, FRONT, GLASS, KERB, SHELVES, TOWER } from './layout.js';
import { sheet } from './parts.js';

export function addGlass(scene, K, { keep, slab }, M) {
  const { z0, z1 } = GLASS, x = (GLASS.x0 + GLASS.x1) / 2, h = ROOM.h, t = 0.006;
  slab(M.stone, ...KERB.slice(0, 2), 0, KERB[4], KERB[2], KERB[3]);
  const pane = (a, b, px) => block(px - t, px + t, KERB[4] + 0.012, h - 0.05, a, b, 0.001);
  const glass = new THREE.MeshStandardMaterial({ color: 0x1457c8, roughness: 0.03, transparent: true, opacity: 0.2, depthWrite: false });
  const seam = 1.27;
  for (const g of [pane(z0, seam - 0.002, x), pane(seam + 0.002, z1 - 0.02, x)]) { const m = new THREE.Mesh(g, glass); m.renderOrder = 1; scene.add(m); }
  // black frame: along the top, the kerb and the wall, and a post at the free edge
  const f = 0.016;
  keep(M.black, block(x - f, x + f, h - 0.055, h, CUPBOARD.z, z1, 0.002), block(x - f, x + f, KERB[4], KERB[4] + 0.016, z0, z1, 0.002));
  keep(M.black, block(x - f, x + f, KERB[4], h, z1 - 0.028, z1 - 0.012, 0.002), block(x - f, x + f, KERB[4], h, z0, z0 + 0.014, 0.002));
  // a brushed grip near the way in, on both sides of the glass
  for (const s of [-1, 1]) keep(M.steel, block(x + s * 0.02 - 0.009, x + s * 0.02 + 0.009, 1.02, 1.3, z0 + 0.09, z0 + 0.165, 0.004));
}

export function addCupboards({ keep, slab }, M) {
  const { x0 } = ROOM, T = TOWER, t = T.thick, top = CUPBOARD.top, h = ROOM.h, F = FRONT, oak = 0.03, back = F - 0.03;
  for (const [a, b] of [[ROOM.z0, T.z0], [T.z1, CUPBOARD.z]]) {
    slab(M.navy, x0, back, 0, top, a, b); slab(M.marbleWhite, x0, F - 0.004, top + 0.03, h, a, b);
    slab(M.brass, x0, F + 0.004, top, top + 0.03, a, b); slab(M.black, x0, back + 0.006, 0, 0.08, a, b);
    const n = Math.max(1, Math.round((b - a) / 0.45)), w = (b - a) / n;
    for (let i = 0; i < n; i++) keep(M.navy, block(back - 0.002, F, 0.085, top - 0.003, a + i * w + 0.002, a + (i + 1) * w - 0.002, 0.0015));
  }
  slab(M.blue, x0, F - 0.03, 0, h, CUPBOARD.z, CUPBOARD.z + 0.012);   // tiles on the side of the shower
  // the tower: a back, two sides, the boards, and a front edge that stands out a little
  slab(M.oakDark, x0, T.x0 + 0.004, 0, h, T.z0, T.z1);
  for (const s of [0, 1]) { const z = s ? T.z1 : T.z0, a = s ? z - 0.004 : z - oak, b = s ? z + oak : z + 0.004; slab(M.oak, T.x0, F + 0.012, 0, h, a, b); }
  slab(M.oak, T.x0, F + 0.006, 0, SHELVES[0], T.z0, T.z1);
  for (const y of SHELVES.slice(1)) slab(M.oak, T.x0, F + 0.006, y - t, y, T.z0, T.z1);
  slab(M.oak, T.x0, F + 0.006, T.top, h, T.z0, T.z1);
}

export function addTowels({ keep }, M) {
  // two brass hooks on the cupboard, a bath towel on one of them
  const hooks = [-0.17, -0.39], y = 1.64;
  for (const z of hooks) keep(M.brass, block(FRONT, FRONT + 0.008, y - 0.03, y + 0.07, z - 0.016, z + 0.016, 0.002), block(FRONT, FRONT + 0.05, y - 0.012, y + 0.002, z - 0.011, z + 0.011, 0.002), block(FRONT + 0.04, FRONT + 0.05, y - 0.012, y + 0.03, z - 0.011, z + 0.011, 0.002));
  const long = 0.92, z0 = hooks[0];
  for (const side of [0, 1]) keep(M.towelBlue, sheet(44, 40, (u, v) => {
    const s = u * 2 - 1, wide = 0.018 + 0.125 * Math.min(1, v * 1.5) ** 0.6, fold = Math.sin(u * 17 + side * 2) * 0.014 * (0.5 + v * 0.7);
    return [FRONT + 0.03 + side * 0.026 + fold * (1 - s * s * 0.5) + (side ? 0.012 : -0.005) * v, y + 0.012 - v * long * (side ? 0.93 : 1) - s * s * 0.03 * (1 - v), z0 - 0.02 + s * wide];
  }, 0.5, 1));
  // a brass frame beside the mirror, a hand towel through it
  const fx = 0.02, fy = 1.55, w = ROOM.z1, zf = w - 0.085, a = fx - 0.09, b = fx + 0.09;
  for (const q of [a, b]) keep(M.brass, block(q - 0.009, q + 0.009, fy - 0.14, fy + 0.14, zf - 0.009, zf + 0.009, 0.002));
  for (const q of [fy - 0.14, fy + 0.14]) keep(M.brass, block(a - 0.009, b + 0.009, q - 0.009, q + 0.009, zf - 0.009, zf + 0.009, 0.002));
  keep(M.brass, block(fx - 0.02, fx + 0.02, fy + 0.12, fy + 0.16, zf, w, 0.002));
  const bar = fy - 0.131, half = 0.068;
  keep(M.towelWhite, sheet(28, 60, (u, v) => {     // up at the back, over the bar, down in front
    const s = u * 2 - 1, l = v * 0.86 - 0.37, r = 0.017, arc = Math.PI * r / 2, k = Math.min(1, Math.max(-1, l / arc));
    const drop = Math.max(0, Math.abs(l) - arc), wide = half * (1 + Math.min(0.5, drop * 1.6) * 0.35), wave = Math.sin(u * 13 + 1) * 0.022 * Math.min(1, drop * 3);
    return [fx + s * wide, bar + Math.cos(k * Math.PI / 2) * r - drop, zf - Math.sin(k * Math.PI / 2) * r - (l > 0 ? wave : wave * 0.4)];
  }, 0.2, 0.9));
}

// An oval mirror in a gold frame over the sink, and the switches by it.
export function addMirror(scene, { keep }, M) {
  const x = 0.72, y = 1.52, a = 0.3, b = 0.46, z = ROOM.z1;
  const ring = new THREE.TorusGeometry(1, 0.03, 12, 96), p = ring.attributes.position;
  for (let i = 0; i < p.count; i++) {              // keeps the frame equally thick all round
    const u = p.getX(i), v = p.getY(i), l = Math.hypot(u, v), o = (l - 1) * 0.45;
    p.setXYZ(i, (u / l) * (a + o), (v / l) * (b + o), p.getZ(i) * 0.55);
  }
  ring.computeVertexNormals(); keep(M.brass, ring.translate(x, y, z - 0.02));
  const face = new THREE.Shape(); face.absellipse(0, 0, a, b, 0, Math.PI * 2);
  keep(M.dark, new THREE.ShapeGeometry(face, 48).rotateY(Math.PI).translate(x, y, z - 0.014));
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(face, 64), glassMaterial());
  glass.position.set(x, y, z - 0.02); glass.rotation.y = Math.PI; scene.add(glass); glass.updateMatrixWorld();
  const sx = 1.72; keep(M.white, block(sx - 0.042, sx + 0.042, 1.06, 1.36, z - 0.022, z - 0.012, 0.003));
  for (const sy of [1.11, 1.21, 1.31]) keep(M.white, block(sx - 0.028, sx + 0.028, sy - 0.036, sy + 0.036, z - 0.026, z - 0.02, 0.002));
  return glass;
}

export function addSpots({ keep }, M, spots) {
  const h = ROOM.h;
  for (const [x, z] of spots) { keep(M.white, rod(0.055, [x, h, z], [x, h - 0.006, z], 32)); keep(M.glow, rod(0.04, [x, h - 0.004, z], [x, h - 0.008, z], 28)); }
}
