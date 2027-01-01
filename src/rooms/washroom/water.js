// Everything water comes out of: the marble slab with its tap and trap, the shower, the toilet.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BASINS, ROOM } from '../../config.js';
import { bowl, loft } from '../../basins.js';
import { lathe, merge } from '../../shapes.js';
import { block, rod, swept, upright } from '../../lean.js';
import { CISTERN, SHOWER, TAP, TRAP } from './layout.js';
import { planar } from './parts.js';

const [SLAB, LOO] = BASINS;
// The inside of a vessel, exactly what the water stands on.
const inside = (B, n = 20) => Array.from({ length: n }, (_, i) => {
  const o = B.wall + B.slope * (1 - Math.cos(((i + 1) / n) * Math.PI / 2)); return [o, bowl(B, o)];
});
// A part that turns about the point `at`.
const moving = (scene, at, rows) => {
  const g = new THREE.Group(); g.position.set(...at); scene.add(g); for (const [mat, ...list] of rows) merge(list, mat, g); return g;
};

export function addSink(scene, { keep }, M) {
  const B = SLAB, y = B.rim, end = Math.min(...B.half) - 0.012, low = 0.69;
  const skin = [[end, low], [0.03, low], [0.006, low], [0.001, low + 0.005], [0, low + 0.02], [0, y - 0.02], [0.001, y - 0.005]];
  const top = [[0.006, y], [0.02, y], [B.wall - 0.012, y], [B.wall - 0.003, y - 0.0005]];
  const [out, face, pan] = loft(B, [...skin, ...top, ...inside(B), [end, B.floor]], [skin.length - 1, skin.length + top.length - 1], 240);
  keep(M.marbleOut, planar(out)); keep(M.marble, planar(face)); keep(M.china, pan);
  const { x, z, out: o } = TAP, c = B.at[1] + B.shift[1];
  keep(M.chrome, upright(0.026, 0.005, x, B.floor + 0.0025, c, 28)); keep(M.dark, upright(0.016, 0.002, x, B.floor + 0.006, c, 20));
  // a square brass tap
  keep(M.brass, block(x - 0.022, x + 0.022, y, y + 0.135, z - 0.022, z + 0.022, 0.003), block(x - 0.018, x + 0.018, y + 0.118, y + 0.136, o - 0.016, z, 0.003));
  const lever = moving(scene, [x, y + 0.138, z], [[M.brass, block(-0.021, 0.021, 0, 0.012, -0.021, 0.021, 0.002), block(-0.012, 0.012, 0.008, 0.017, -0.085, 0.01, 0.002)]]);

  // the trap: down from the bowl, round the bend and back into the wall
  const t = TRAP, r = 0.024, mid = (t.z + t.back) / 2, bend = (t.back - t.z) / 2;
  const u = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [x, t.low - Math.sin(a) * bend * 0.9, mid - Math.cos(a) * bend, r]; });
  const corner = [0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 5) * Math.PI / 2; return [x, t.y - 0.04 + Math.sin(a) * 0.04, t.back + 0.04 - Math.cos(a) * 0.04, r]; });
  keep(M.chrome, rod(0.027, [x, low, t.z], [x, t.low + 0.09, t.z], 28), swept([[x, t.low + 0.12, t.z, r], ...u, ...corner, [x, t.y, ROOM.z1, r]], 130, 24));
  const nut = (a, b, k = 0.034) => keep(M.chrome, rod(k, a, b, 12));
  nut([x, low, t.z], [x, low - 0.022, t.z], 0.04); nut([x, t.low + 0.13, t.z], [x, t.low + 0.09, t.z]); nut([x, t.low + 0.07, t.z], [x, t.low + 0.058, t.z], 0.031);
  nut([x, t.y, ROOM.z1], [x, t.y, ROOM.z1 - 0.012], 0.05); nut([x, t.y, ROOM.z1 - 0.06], [x, t.y, ROOM.z1 - 0.072], 0.031);
  const ring = moving(scene, [x, t.low + 0.07, t.back], [[M.chrome, upright(0.034, 0.036, 0, 0, 0, 8)]]);
  return { sink: (k) => { lever.rotation.y = k * 0.7; }, trap: (k) => { ring.rotation.y = k * 2.4; ring.position.y = t.low + 0.07 - k * 0.018; } };
}

export function addShower(scene, { keep }, M) {
  const { x, y, z, mixer: [mx, my] } = SHOWER, w = ROOM.z1 - 0.012;
  keep(M.steel, block(x - 0.15, x + 0.15, y + 0.004, y + 0.018, z - 0.15, z + 0.15, 0.003), upright(0.02, 0.035, x, y + 0.03, z, 20));
  keep(M.steel, swept([[x, y + 0.04, z, 0.0125], [x, y + 0.09, z + 0.005, 0.0125], [x, y + 0.115, z + 0.04, 0.0125], [x, y + 0.118, z + 0.2, 0.0125], [x, y + 0.118, w, 0.0125]], 60, 16), rod(0.032, [x, y + 0.118, w], [x, y + 0.118, w - 0.01], 24));
  keep(M.dark, block(x - 0.135, x + 0.135, y + 0.002, y + 0.0045, z - 0.135, z + 0.135, 0.001));
  // mixer on a plate, and a hand shower on a rail beside it
  keep(M.steel, block(mx - 0.06, mx + 0.06, my - 0.1, my + 0.1, w - 0.01, w, 0.003));
  const h = mx - 0.24, s = w - 0.05;
  keep(M.steel, rod(0.009, [h, 0.95, s], [h, 1.65, s], 14), rod(0.008, [h, 0.97, s], [h, 0.97, w], 10), rod(0.008, [h, 1.63, s], [h, 1.63, w], 10));
  keep(M.steel, rod(0.011, [h, 1.36, s - 0.03], [h, 1.58, s - 0.07], 14), rod(0.045, [h, 1.575, s - 0.065], [h, 1.56, s - 0.095], 28), block(h - 0.014, h + 0.014, 1.42, 1.46, s - 0.06, s + 0.012, 0.003));
  keep(M.steel, swept([[h, 1.37, s - 0.03, 0.006], [h + 0.01, 1.1, s - 0.05, 0.006], [h + 0.06, 0.78, s - 0.05, 0.006], [h + 0.13, 0.74, s - 0.03, 0.006], [h + 0.18, 0.85, s - 0.01, 0.006], [h + 0.2, 0.96, w, 0.006]], 70, 10));
  // a long gully at the back wall
  keep(M.steel, block(ROOM.x0 + 0.06, ROOM.x0 + 0.13, 0.001, 0.006, 0.35, 1.5, 0.001)); keep(M.dark, block(ROOM.x0 + 0.064, ROOM.x0 + 0.074, 0.001, 0.0065, 0.354, 1.496, 0.001));
  const knob = moving(scene, [mx, my, w - 0.01], [[M.steel, rod(0.034, [0, 0, 0], [0, 0, -0.035], 28), block(-0.007, 0.007, -0.01, 0.085, -0.036, -0.024, 0.002)]]);
  return { shower: (k) => { knob.rotation.z = k * 1.5; } };
}

export function addToilet(scene, { keep, slab }, M) {
  const B = LOO, y = B.rim, [cx, cz] = B.at, end = Math.min(...B.half) - 0.01, [a, b, c, back, top] = CISTERN;
  const out = [[end, 0.115], [0.11, 0.117], [0.075, 0.128], [0.045, 0.165], [0.022, 0.23], [0.008, 0.31], [0.002, y - 0.03], [0.001, y - 0.008], [0.006, y - 0.001]];
  const [skin, lip] = loft(B, [...out, [0.016, y], [B.wall - 0.008, y], [B.wall - 0.002, y - 0.003], ...inside(B, 18), [end, B.floor]], [out.length - 1], 120);
  keep(M.chinaOut, skin); keep(M.china, lip);
  keep(M.chinaOut, new RoundedBoxGeometry(0.3, 0.285, cz - 0.1 - back, 4, 0.025).translate(cx, 0.262, (back + cz - 0.1) / 2));
  // seat down, lid up
  keep(M.seat, loft(B, [[0.002, y + 0.006], [-0.004, y + 0.012], [-0.002, y + 0.02], [0.012, y + 0.026], [0.04, y + 0.025], [0.056, y + 0.018], [0.058, y + 0.01], [0.05, y + 0.006], [0.002, y + 0.006]], [], 100, true)[0]);
  const lid = loft({ ...B, at: [0, 0] }, [[end, 0], [0.01, 0], [0, 0.005], [0, 0.013], [0.01, 0.018], [end, 0.02]], [], 100)[0];
  keep(M.seat, lid.rotateX(-Math.PI / 2 - 0.1).rotateY(Math.PI).translate(cx, y + 0.29, cz - 0.265));
  keep(M.chrome, rod(0.01, [cx - 0.09, y + 0.022, cz - 0.235], [cx + 0.09, y + 0.022, cz - 0.235], 14));
  // the low wall with the cistern in it, a marble top, and the plate to flush
  slab(M.navy, a, b, 0, top - 0.03, c, back); slab(M.marbleWhite, a - 0.015, b + 0.015, top - 0.03, top, c, back + 0.015);
  keep(M.brass, block(cx - 0.12, cx + 0.12, 0.92, 1.07, back, back + 0.008, 0.003));
  const key = (x, w) => moving(scene, [x, 0.995, back + 0.008], [[M.brass, block(-w, w, -0.055, 0.055, -0.002, 0.005, 0.002)]]);
  const big = key(cx - 0.035, 0.066); key(cx + 0.073, 0.034);
  // paper on a brass bar
  const px = b - 0.1, pz = back + 0.075, py = 0.75;
  keep(M.brass, rod(0.006, [px - 0.075, py, pz], [px + 0.07, py, pz], 12), rod(0.006, [px - 0.072, py, pz], [px - 0.072, py, back], 12), rod(0.02, [px - 0.072, py, back + 0.006], [px - 0.072, py, back], 20));
  keep(M.paper, lathe([[0.02, 0], [0.052, 0], [0.053, 0.003], [0.053, 0.097], [0.052, 0.1], [0.02, 0.1], [0.02, 0]], 40).rotateZ(Math.PI / 2).translate(px + 0.05, py - 0.014, pz));
  keep(M.paper, block(px - 0.049, px + 0.049, py - 0.15, py - 0.01, pz + 0.0515, pz + 0.053, 0.0005));
  return { toilet: (k) => { big.position.z = back + 0.008 - k * 0.004; } };
}
