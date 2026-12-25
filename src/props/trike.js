// A child's tricycle of red steel, 68 cm long. It drives along +x.
import * as THREE from 'three';
import { lathe, painted } from '../shapes.js';
import { across, bead, block, ringed, rod, swept } from '../lean.js';
import { parts } from '../toys.js';

const F = [0.2, 0.15, 0], B = [-0.23, 0.095], MID = [0.0172, 0.2817, 0];
export default {
  mass: 4.2, rel: 1.6, low: 0.5, make,
  parts: parts(MID, [0.05, 0.35, 0, 0.3, -0.022, 0.022], [-0.325, -0.135, 0, 0.19, -0.2, 0.2], [-0.2, 0.15, 0.2, 0.27, -0.03, 0.03],
    [-0.21, 0, 0.33, 0.38, -0.075, 0.075], [0.06, 0.16, 0.49, 0.57, -0.2, 0.2], [0.1, 0.17, 0.3, 0.49, -0.02, 0.02], [-0.13, -0.08, 0.25, 0.33, -0.02, 0.02]),
};

function wheel(list, rim, steel, r, w, x, y, z) {
  const k = r - w * 0.75;
  list.push(ringed(r - w / 2, w / 2).translate(x, y, z));
  rim.push(lathe([[k - 0.006, -w * 0.32], [k + 0.002, -w * 0.32], [k + 0.002, w * 0.32], [k - 0.006, w * 0.32], [k - 0.006, -w * 0.32]], 32).rotateX(Math.PI / 2).translate(x, y, z));
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; steel.push(rod(0.0018, [x, y, z + (i % 2 ? 0.012 : -0.012)], [x + Math.cos(a) * k, y + Math.sin(a) * k, z], 6)); }
  steel.push(across(0.013, 0.04, x, y, z, 18));
}

function make(K) {
  const red = [], rubber = [], cream = [], steel = [], leather = [], tassel = [[], [], []];
  wheel(rubber, cream, steel, 0.15, 0.03, ...F); for (const s of [-1, 1]) wheel(rubber, cream, steel, 0.095, 0.026, ...B, s * 0.185);
  // a fork, the handlebar and its grips
  const top = [0.118, 0.46, 0];
  for (const s of [-1, 1]) {
    red.push(swept([[F[0], F[1], s * 0.032, 0.009], [0.175, 0.24, s * 0.033, 0.0095], [0.158, 0.315, s * 0.024, 0.0095], [0.152, 0.335, 0, 0.0095]], 24, 14));
    steel.push(swept([[...top, 0.0085], [0.112, 0.49, s * 0.05, 0.0085], [0.1, 0.535, s * 0.1, 0.0085], [0.075, 0.548, s * 0.185, 0.0085]], 28, 14));
    rubber.push(rod(0.0135, [0.0855, 0.544, s * 0.135], [0.072, 0.549, s * 0.198], 18)); cream.push(bead(0.0145, 0.071, 0.549, s * 0.199));
    for (let i = 0; i < 9; i++) { const a = i * 0.7; tassel[i % 3].push(swept([[0.071, 0.549, s * 0.205, 0.0015], [0.071 + Math.cos(a) * 0.014, 0.53, s * 0.216 + Math.sin(a) * 0.007, 0.0017], [0.071 + Math.cos(a) * 0.022, 0.47 - (i % 4) * 0.007, s * 0.217 + Math.sin(a) * 0.009, 0.0013]], 8, 6)); }
    // pedals
    const px = F[0] + s * 0.045, py = F[1] + s * -0.05; steel.push(rod(0.006, [F[0], F[1], s * 0.045], [px, py, s * 0.05], 12), rod(0.0045, [px, py, s * 0.05], [px, py, s * 0.115], 10));
    rubber.push(block(px - 0.026, px + 0.026, py - 0.009, py + 0.009, s * 0.085 - 0.027, s * 0.085 + 0.027, 0.004));
  }
  steel.push(across(0.008, 0.1, F[0], F[1], 0, 14)); red.push(rod(0.014, [0.156, 0.32, 0], top, 20)); steel.push(rod(0.0165, [0.15, 0.345, 0], [0.128, 0.427, 0], 20));
  red.push(rod(0.012, top, [0.113, 0.482, 0], 16)); steel.push(bead(0.018, 0.128, 0.497, 0.045, [1, 0.75, 1]));   // the bell
  // the frame, the step at the back, the saddle
  red.push(swept([[0.142, 0.37, 0, 0.0145], [0.08, 0.33, 0, 0.0145], [-0.02, 0.26, 0, 0.0145], [-0.14, 0.21, 0, 0.0145], [-0.21, 0.125, 0, 0.0145], [-0.23, 0.096, 0, 0.0145]], 48, 18));
  red.push(across(0.011, 0.35, ...B, 0, 16), block(-0.3, -0.165, 0.112, 0.122, -0.14, 0.14, 0.004)); for (let i = -4; i <= 4; i++) steel.push(block(-0.29, -0.175, 0.1215, 0.1245, i * 0.028 - 0.003, i * 0.028 + 0.003, 0.001));
  steel.push(rod(0.01, [-0.095, 0.23, 0], [-0.105, 0.335, 0], 14));
  leather.push(new THREE.SphereGeometry(1, 24, 14).scale(0.085, 0.024, 0.074).translate(-0.128, 0.355, 0), new THREE.SphereGeometry(1, 20, 12).scale(0.09, 0.02, 0.032).translate(-0.07, 0.352, 0));
  // a mudguard over the front wheel
  const arc = Array.from({ length: 15 }, (_, i) => { const a = 0.35 + (i / 14) * 2.1; return [F[0] + Math.cos(a) * 0.166, F[1] + Math.sin(a) * 0.166, 0, 0.004]; });
  red.push(swept(arc, 40, 14, 5.4));
  return painted(K, [['#c4231a', red], ['#1b1c1d', rubber], ['#f1ead8', cream], ['#c1c6c8', steel], ['#3a2417', leather],
    ['#f3b50c', tassel[0]], ['#1c5fa8', tassel[1]], ['#f6f2e6', tassel[2]]], { roughness: 0.26, metalness: 0.15 });
}
