// A doll's house, 62 cm wide and 70 cm high, with its front to +z.
import * as THREE from 'three';
import { painted, random } from '../shapes.js';
import { bead, block, rod, upright } from '../lean.js';
import { cut, parts } from '../toys.js';

const X = 0.29, Z = 0.15, EAVES = 0.42, TOP = 0.66, MID = [0, 0.351, 0.0082];
export default {
  mass: 6.5, rel: 0.09, low: 0.5, make,
  parts: parts(MID, [-0.31, 0.31, 0, 0.03, -0.17, 0.19], [-X, X, 0.03, EAVES, -Z, Z], [-0.2, 0.2, EAVES, 0.53, -Z, Z], [-0.1, 0.1, 0.53, 0.64, -Z, Z], [0.13, 0.19, 0.5, 0.7, -0.08, -0.02]),
};

function make(K) {
  const pink = [], white = [], roof = [], glass = [], green = [], brick = [], teal = [], gold = [], bloom = [[], []], rnd = random(21);
  green.push(block(-0.31, 0.31, 0, 0.03, -0.17, 0.19, 0.006)); white.push(block(-0.055, 0.055, 0.03, 0.045, Z, Z + 0.036, 0.003), block(-0.055, 0.055, 0.0305, 0.037, Z + 0.03, Z + 0.039, 0.002));
  pink.push(cut([[-X, 0.03], [X, 0.03], [X, EAVES], [0, TOP], [-X, EAVES]], -Z, Z, 0.002));
  for (const s of [-1, 1]) for (const e of [-1, 1]) white.push(block(s * X - 0.012, s * X + 0.006 * s + (s > 0 ? 0 : 0.012), 0.03, EAVES, e * Z - 0.012, e * Z + 0.012, 0.002));
  white.push(block(-X - 0.004, X + 0.004, 0.226, 0.24, -Z - 0.005, Z + 0.006, 0.002));
  // rows of shingles on both slopes. Small flat things here are plain boxes: there are hundreds
  const slab = (a, b, c, d, e, f) => new THREE.BoxGeometry(b - a, d - c, f - e).translate((a + b) / 2, (c + d) / 2, (e + f) / 2);
  const long = Math.hypot(X + 0.03, TOP - EAVES + 0.025), tilt = Math.atan2(TOP - EAVES, X), rows = 9;
  for (const s of [-1, 1]) {
    roof.push(block(0, long, 0, 0.007, -Z - 0.028, Z + 0.028, 0.001).rotateZ(-tilt).translate(0, TOP + 0.006, 0).rotateY(s > 0 ? 0 : Math.PI));
    for (let i = 0; i < rows; i++) for (let k = 0; k < 12; k++) {
      const a = (i / rows) * long, b = a + long / rows + 0.004, w = (2 * Z + 0.054) / 12, z = -Z - 0.027 + k * w + (i % 2 ? 0 : 0.0005);
      roof.push(slab(a, b, 0.005, 0.0105 + rnd(0, 0.002), z + 0.0008, z + w - 0.0008).rotateZ(-0.018).rotateZ(-tilt).translate(0, TOP + 0.006, 0).rotateY(s > 0 ? 0 : Math.PI));
    }
    const edge = [[0, TOP - 0.004], [X + 0.026, EAVES - 0.026]], g = rod(0.007, [edge[0][0], edge[0][1], 0], [edge[1][0], edge[1][1], 0], 10);
    for (const z of [-Z - 0.02, Z + 0.02]) white.push(g.clone().rotateY(s > 0 ? 0 : Math.PI).translate(0, 0, z));
  }
  roof.push(rod(0.009, [0, TOP + 0.013, -Z - 0.028], [0, TOP + 0.013, Z + 0.028], 12));
  brick.push(block(0.13, 0.19, 0.46, 0.685, -0.08, -0.02, 0.002)); white.push(block(0.124, 0.196, 0.683, 0.694, -0.086, -0.014, 0.002)); brick.push(upright(0.012, 0.016, 0.16, 0.694, -0.05, 16));
  // windows: glass, a frame with a cross, shutters, a box of flowers. Front, then back
  const pane = (x, y, w, h, f, more) => {
    const z = (a, b) => (f > 0 ? [Z + a, Z + b] : [-Z - b, -Z - a]);
    glass.push(block(x - w, x + w, y - h, y + h, ...z(-0.001, 0.0015), 0.0006));
    for (const [a, b, c, d] of [[-w - 0.006, w + 0.006, h - 0.001, h + 0.007], [-w - 0.008, w + 0.008, -h - 0.008, -h + 0.001], [-w - 0.006, -w + 0.001, -h, h], [w - 0.001, w + 0.006, -h, h], [-0.0018, 0.0018, -h, h], [-w, w, -0.0018, 0.0018]]) white.push(block(x + a, x + b, y + c, y + d, ...z(0, 0.007), 0.0012));
    if (!more) return;
    for (const s of [-1, 1]) { const a = x + s * (w + 0.024); teal.push(block(a - 0.016, a + 0.016, y - h, y + h, ...z(0, 0.006), 0.0015)); for (let q = -h + 0.01; q < h - 0.006; q += 0.011) teal.push(slab(a - 0.012, a + 0.012, y + q, y + q + 0.006, ...z(0.004, 0.008))); }
    teal.push(block(x - w - 0.004, x + w + 0.004, y - h - 0.028, y - h - 0.01, ...z(0.002, 0.026), 0.002));
    for (let q = 0; q < 7; q++) { const u = x - w + (q * w) / 3; green.push(bead(0.0085, u, y - h - 0.006, Z + 0.015, [1, 0.8, 1], 10)); bloom[q % 2].push(bead(0.006, u + rnd(-0.003, 0.003), y - h + 0.003, Z + 0.017 + rnd(-0.003, 0.004), [1, 1, 1], 10)); }
  };
  for (const s of [-1, 1]) { pane(s * 0.175, 0.145, 0.042, 0.05, 1, true); pane(s * 0.175, 0.325, 0.042, 0.048, 1, true); for (const y of [0.13, 0.325]) pane(s * 0.14, y, 0.05, 0.05, -1); }
  pane(0, 0.325, 0.03, 0.048, 1); glass.push(upright(0.03, 0.004, 0, 0, 0, 28).rotateX(Math.PI / 2).translate(0, 0.525, Z)); white.push(new THREE.TorusGeometry(0.031, 0.005, 10, 32).translate(0, 0.525, Z + 0.002), block(-0.03, 0.03, 0.523, 0.527, Z, Z + 0.005, 0.001), block(-0.002, 0.002, 0.495, 0.555, Z, Z + 0.005, 0.001));
  // the door under a little roof on two posts
  teal.push(block(-0.034, 0.034, 0.045, 0.176, Z - 0.001, Z + 0.006, 0.002)); for (const [a, b] of [[0.058, 0.102], [0.112, 0.166]]) for (const s of [-1, 1]) teal.push(block(s * 0.016 - 0.011, s * 0.016 + 0.011, a, b, Z + 0.004, Z + 0.0085, 0.0015));
  gold.push(bead(0.0042, 0.027, 0.108, Z + 0.011)); for (const s of [-1, 1]) white.push(block(s * 0.04 - 0.006, s * 0.04 + 0.006, 0.045, 0.184, Z, Z + 0.008, 0.001), upright(0.0045, 0.142, s * 0.048, 0.116, Z + 0.031, 14));
  roof.push(cut([[-0.062, 0.186], [0.062, 0.186], [0, 0.216]], Z - 0.001, Z + 0.043, 0.001)); white.push(cut([[-0.048, 0.189], [0.048, 0.189], [0, 0.212]], Z + 0.042, Z + 0.0445, 0.0005));
  for (const s of [-1, 1]) for (const x of [0.1, 0.16, 0.22, 0.275]) green.push(bead(0.021, s * x, 0.038, Z + 0.02, [1.1, 0.9, 0.8], 14));
  return painted(K, [['#eab3ac', pink], ['#f8f4ea', white], ['#a13c33', roof], ['#29424f', glass], ['#5d9a45', green], ['#b0604a', brick], ['#2c7a7c', teal], ['#d0a03a', gold], ['#f3b50c', bloom[0]], ['#d8325a', bloom[1]]], { roughness: 0.45 }, { porous: 0.15 });
}
