// The loft bed: a play house below, a mattress on top, stairs with drawers, and the slide.
import * as THREE from 'three';
import { painted, stretch, terry } from '../../shapes.js';
import { across, bead, block, cut, rod } from '../../toys.js';
import { LOFT as F, SLIDE as L, STAIRS } from './layout.js';

export async function addLoft(scene, K, { birch, grip }) {
  const { box } = K, white = [], red = [], yellow = [], blue = [], green = [], dark = [];
  const P = 0.03;                                  // water that runs over an edge hangs in front of the boards
  // the deck, and the walls under it
  box(F.x0, F.x1 - 0.01, F.top - 0.035, F.top, F.bed, F.z1 - 0.045, birch, 1);
  white.push(block(F.x0, F.x1 - P, 0, F.top - 0.035, F.z0, F.z1 - P, 0.004));
  blue.push(block(-3.4, F.x1, F.top - 0.075, F.top - 0.03, F.z1 - 0.05, F.z1, 0.006), block(F.x1 - 0.05, F.x1, F.top - 0.075, F.top - 0.03, F.z0, L.z0 - 0.05, 0.006));
  for (const x of [-3.385, F.x1 - 0.04]) blue.push(block(x - 0.015, x + 0.045, 0, F.top + 0.33, F.z1 - 0.05, F.z1 + 0.005, 0.008));

  // the guard along the deck: a board with round windows that are painted on, and a rail
  white.push(block(-3.36, F.x1 - 0.03, F.top - 0.03, 1.47, F.z1 - 0.042, F.z1 - 0.008, 0.006));
  blue.push(block(-3.4, F.x1, 1.465, 1.5, F.z1 - 0.05, F.z1, 0.01));
  for (let i = 0; i < 6; i++) [red, yellow, green][i % 3].push(across(0.062, 0.042, -3.23 + i * 0.185, 1.335, F.z1 - 0.025, 36));

  // the play house: a door with an arch, a window with shutters, a flower box
  const front = F.z1 - P, arch = (r, h, x) => [[x - r, 0.02], [x + r, 0.02], ...Array.from({ length: 13 }, (_, i) => [x + Math.cos((i * Math.PI) / 12) * r, h + Math.sin((i * Math.PI) / 12) * r])];
  yellow.push(cut(arch(0.245, 0.62, -3.02), front - 0.004, front + 0.014, 0.003)); red.push(cut(arch(0.205, 0.62, -3.02), front, front + 0.022, 0.003));
  for (const x of [-3.12, -3.02, -2.92]) dark.push(block(x - 0.0015, x + 0.0015, 0.04, 0.76, front + 0.02, front + 0.0232, 0.0004));
  yellow.push(bead(0.02, -2.88, 0.42, front + 0.036)); dark.push(across(0.055, 0.006, -3.02, 0.63, front + 0.022, 32));
  dark.push(block(-2.62, -2.36, 0.5, 0.8, front - 0.002, front + 0.004, 0.001)); white.push(block(-2.496, -2.484, 0.5, 0.8, front, front + 0.012, 0.002), block(-2.62, -2.36, 0.645, 0.657, front, front + 0.012, 0.002));
  yellow.push(...[[-2.64, -2.34, 0.8, 0.825], [-2.64, -2.34, 0.475, 0.5], [-2.64, -2.615, 0.48, 0.82], [-2.365, -2.34, 0.48, 0.82]].map(([a, b, c, d]) => block(a, b, c, d, front - 0.002, front + 0.018, 0.003)));
  red.push(block(-2.64, -2.34, 0.37, 0.46, front, front + 0.075, 0.006));
  for (let i = 0; i < 5; i++) { const x = -2.6 + i * 0.055; green.push(rod(0.004, [x, 0.45, front + 0.04], [x, 0.5 + (i % 2) * 0.02, front + 0.045])); [yellow, blue, red][i % 3].push(bead(0.02, x, 0.51 + (i % 2) * 0.02, front + 0.047, [1, 0.6, 1])); }

  // headboard with a rounded top, and the mattress
  white.push(cut([[2.1, F.top], [3, F.top], [3, 1.62], [2.93, 1.7], [2.17, 1.7], [2.1, 1.62]].map(([z, y]) => [-z, y]).reverse(), 0, 0.05, 0.006).rotateY(-Math.PI / 2).translate(F.x1, 0, 0));
  for (const [z, c] of [[-2.34, red], [-2.55, yellow], [-2.76, green]]) c.push(new THREE.CylinderGeometry(0.06, 0.06, 0.056, 32).rotateZ(Math.PI / 2).translate(F.x1 - 0.025, 1.52, z));
  const soft = (x0, x1, y0, y1, z0, z1, r) => stretch(block(x0, x1, y0, y1, z0, z1, r), x1 - x0, z1 - z0);
  const [sheet, quilt] = await Promise.all([terry(K, 0xf4f1ea), terry(K, 0x3c78a8)]);
  const put = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; scene.add(o); };
  put(soft(F.x0 + 0.02, F.x1 - 0.06, F.top, F.mattress - 0.008, F.z0 + 0.02, F.bed - 0.01, 0.045), sheet);
  put(soft(-3.2, F.x1 - 0.055, F.top + 0.02, F.mattress + 0.004, F.z0 + 0.012, F.bed, 0.04), quilt);
  put(soft(-3.26, -3.06, F.mattress - 0.03, F.mattress + 0.012, F.z0 + 0.014, F.bed - 0.002, 0.018), sheet);

  // stairs: every step is a box with a drawer
  STAIRS.forEach(([x0, x1, z0, z1, t], i) => {
    white.push(block(x0, x1 - P, 0, t - 0.03, z0, z1 - P, 0.004)); box(x0, x1, t - 0.03, t, z0, z1, birch, 1); box(x1 - 0.055, x1 - 0.02, t, t + 0.002, z0 + 0.03, z1 - 0.03, grip); box(x0 + 0.05, x1 - 0.055, t, t + 0.002, z1 - 0.06, z1 - 0.035, grip);
    const c = [red, yellow, green, blue][i], a = Math.max(0.03, t - 0.26);
    for (let y = a; y > -0.1 && y > 0.02; y -= 0.24) { c.push(block(x1 - P - 0.004, x1 - P + 0.012, y, y + 0.2, z0 + 0.02, z1 - 0.045, 0.004)); white.push(bead(0.016, x1 - P + 0.024, y + 0.1, (z0 + z1) / 2 - 0.012)); }
  });

  // the slide: a yellow chute between two red sides
  const end = L.x1, slope = [[L.x0 - 0.02, F.top - 0.06], [end, L.low - 0.04], [end + 0.04, 0], [end + 0.04, L.low - 0.012], [end, L.low], [L.x0, F.top], [L.x0 - 0.02, F.top]];
  const g = painted(K, [['#f0b012', cut(slope, L.z0, L.z1, 0.001)]], { roughness: 0.18 }); scene.add(g);
  for (const [a, b] of [[L.z0 - 0.045, L.z0], [L.z1, L.z1 + 0.045]]) {
    red.push(cut([[L.x0, 0], [end + 0.03, 0], [end + 0.05, 0.05], [end + 0.03, L.low + L.rail - 0.03], [end - 0.03, L.low + L.rail + 0.02], [L.x0 + 0.06, F.top + L.rail - 0.04], [L.x0, F.top + L.rail]], a, b, 0.008));
    for (const [x, y, r] of [[-1.95, 0.72, 0.13], [-1.55, 0.5, 0.11], [-1.2, 0.33, 0.085]]) yellow.push(across(r, 0.049, x, y, (a + b) / 2, 40));
  }
  scene.add(painted(K, [['#f2efe6', white], ['#c9382b', red], ['#efb428', yellow], ['#3a78ad', blue], ['#4b9a5c', green], ['#2b3a42', dark]], { roughness: 0.42 }, { porous: 0.12 }));
}
