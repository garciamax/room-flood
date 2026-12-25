// A wooden biplane, 36 cm long and 42 cm across. Its nose points along +x.
import * as THREE from 'three';
import { painted } from '../shapes.js';
import { across, along, bead, block, rod, swept } from '../lean.js';
import { cut, parts } from '../toys.js';

const MID = [0.0007, 0.0774, 0], SPAN = 0.21;
export default {
  mass: 0.34, rel: 0.4, low: 0.4, make,
  parts: parts(MID, [-0.17, 0.165, 0.05, 0.104, -0.022, 0.022], [0.015, 0.1, 0.048, 0.062, -SPAN, SPAN], [0.03, 0.115, 0.142, 0.156, -SPAN, SPAN],
    [-0.175, -0.125, 0.082, 0.096, -0.075, 0.075], [0.05, 0.105, 0, 0.05, -0.06, 0.06], [-0.165, -0.145, 0, 0.05, -0.006, 0.006]),
};

// A wing with round tips, seen from above, that is a little thicker in front.
const wing = (x0, x1, y, half, t) => {
  const r = (x1 - x0) / 2, m = (x0 + x1) / 2, tip = (s) => Array.from({ length: 13 }, (_, i) => [m + Math.cos((i / 12) * Math.PI) * r * s, s * (half - r) + Math.sin((i / 12) * Math.PI) * r * s]);
  return cut([...tip(1), ...tip(-1)], -t / 2, t / 2, t * 0.4).rotateX(Math.PI / 2).translate(0, y, 0);
};

function make(K) {
  const red = [], cream = [], wood = [], dark = [], steel = [], skin = [];
  red.push(swept([[-0.178, 0.09, 0, 0.001], [-0.165, 0.089, 0, 0.008], [-0.09, 0.083, 0, 0.0175], [0, 0.078, 0, 0.0255], [0.08, 0.077, 0, 0.028], [0.13, 0.077, 0, 0.0265]], 60, 26, 0.92));
  steel.push(along(0.0275, 0.016, 0.137, 0.077, 0, 30)); dark.push(along(0.0225, 0.0166, 0.1375, 0.077, 0, 28));
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; steel.push(rod(0.0036, [0.143, 0.077, 0], [0.143, 0.077 + Math.cos(a) * 0.021, Math.sin(a) * 0.021], 8)); }
  cream.push(wing(0.015, 0.1, 0.055, SPAN, 0.007), wing(0.03, 0.115, 0.149, SPAN, 0.007), wing(-0.175, -0.125, 0.089, 0.075, 0.005));
  red.push(cut([[-0.178, 0.086], [-0.125, 0.092], [-0.135, 0.128], [-0.15, 0.142], [-0.168, 0.14], [-0.178, 0.12]], -0.0025, 0.0025, 0.001));
  for (const s of [-1, 1]) {
    for (const z of [0.065, 0.165]) for (const x of [0.03, 0.085]) wood.push(rod(0.0026, [x, 0.057, s * z], [x + 0.015, 0.147, s * z], 10));
    for (const [a, b] of [[0.065, 0.165], [0.165, 0.065]]) steel.push(rod(0.0007, [0.058, 0.058, s * a], [0.072, 0.146, s * b], 5));
    for (const x of [0.04, 0.09]) wood.push(rod(0.0024, [x, 0.1, s * 0.012], [x + 0.006, 0.147, s * 0.03], 10));
    wood.push(rod(0.003, [0.06, 0.056, s * 0.02], [0.078, 0.02, s * 0.052], 10), rod(0.003, [0.098, 0.056, s * 0.02], [0.078, 0.02, s * 0.052], 10));
    dark.push(across(0.02, 0.009, 0.078, 0.02, s * 0.057, 26)); red.push(across(0.0125, 0.0098, 0.078, 0.02, s * 0.057, 22));
    // rings on the wings
    for (const [r, c, y] of [[0.026, red, 0.1534], [0.017, cream, 0.154], [0.008, red, 0.1546]]) c.push(new THREE.CylinderGeometry(r, r, 0.0006, 30).translate(0.072, y, s * 0.15));
  }
  steel.push(across(0.0022, 0.11, 0.078, 0.02, 0, 10)); wood.push(rod(0.003, [-0.142, 0.078, 0], [-0.156, 0.003, 0], 10));
  dark.push(bead(0.018, -0.02, 0.1, 0, [1.3, 0.3, 0.85])); skin.push(bead(0.0115, -0.022, 0.116, 0)); wood.push(bead(0.0127, -0.024, 0.119, 0)); dark.push(across(0.006, 0.0165, -0.0145, 0.118, 0, 12));
  // the propeller
  wood.push(...[0.5, 0.5 + Math.PI].map((a) => new THREE.SphereGeometry(1, 16, 10).scale(0.0028, 0.036, 0.0075).rotateY(0.35).translate(0, 0.036, 0).rotateX(a).translate(0.156, 0.077, 0)));
  steel.push(along(0.008, 0.02, 0.156, 0.077, 0, 18, 0.004), bead(0.0065, 0.1665, 0.077, 0)); steel.push(along(0.0035, 0.018, 0.1705, 0.077, 0, 12, 0.001));
  return painted(K, [['#c22c1f', red], ['#f0dcae', cream], ['#9a6433', wood], ['#1c1e20', dark], ['#aab0b2', steel], ['#e0ac82', skin]], { roughness: 0.35 }, { porous: 0.1 });
}
