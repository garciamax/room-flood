// A dapple grey rocking horse, 96 cm long, on two bows of red wood. It looks along +x.
import * as THREE from 'three';
import { painted } from '../shapes.js';
import { across, bead, block, rod, swept } from '../lean.js';
import { parts } from '../toys.js';

const MID = [0, 0.4046, 0], R = 1.05;           // R: how round the bows are
export default {
  mass: 11, rel: 0.45, low: 0.5, make,
  parts: parts(MID, [-0.3, 0.3, 0, 0.05, -0.16, 0.16], [-0.47, 0.47, 0.05, 0.11, -0.16, 0.16], [-0.24, 0.24, 0.4, 0.6, -0.085, 0.085],
    [0.17, 0.3, 0.58, 0.76, -0.045, 0.045], [0.24, 0.42, 0.62, 0.76, -0.045, 0.045],
    ...[[-0.33, -0.2], [0.2, 0.33]].flatMap(([a, b]) => [-0.1, 0.1].map((z) => [a, b, 0.11, 0.42, z - 0.025, z + 0.025]))),
};

const bow = (x) => R - Math.sqrt(R * R - x * x);    // its height above the floor

function make(K) {
  const grey = [], pale = [], red = [], black = [], gold = [], leather = [], mane = [];
  grey.push(swept([[-0.265, 0.51, 0, 0.002], [-0.255, 0.51, 0, 0.05], [-0.2, 0.507, 0, 0.092], [-0.06, 0.492, 0, 0.096], [0.09, 0.495, 0, 0.1], [0.2, 0.52, 0, 0.09], [0.245, 0.535, 0, 0.052], [0.258, 0.538, 0, 0.002]], 60, 32, 0.9));
  grey.push(swept([[0.15, 0.5, 0, 0.075], [0.205, 0.58, 0, 0.078], [0.248, 0.66, 0, 0.062], [0.275, 0.72, 0, 0.05], [0.3, 0.742, 0, 0.03]], 36, 26, 0.72));
  grey.push(swept([[0.236, 0.725, 0, 0.004], [0.245, 0.727, 0, 0.036], [0.285, 0.727, 0, 0.055], [0.34, 0.69, 0, 0.041], [0.395, 0.65, 0, 0.032], [0.42, 0.633, 0, 0.03], [0.434, 0.624, 0, 0.004]], 40, 24, 0.78));
  for (const s of [-1, 1]) {
    // legs that reach out to the bows, and hooves
    for (const [x, d] of [[0.17, 1], [-0.19, -1]]) {
      grey.push(swept([[x - d * 0.02, 0.5, s * 0.055, 0.045], [x + d * 0.015, 0.42, s * 0.082, 0.05], [x + d * 0.07, 0.31, s * 0.103, 0.028], [x + d * 0.09, 0.25, s * 0.112, 0.027], [x + d * 0.115, 0.17, s * 0.125, 0.018], [x + d * 0.125, 0.135, s * 0.13, 0.02]], 34, 18));
      black.push(swept([[x + d * 0.124, 0.142, s * 0.13, 0.022], [x + d * 0.13, 0.12, s * 0.133, 0.027], [x + d * 0.136, 0.092, s * 0.135, 0.03]], 8, 18));
    }
    const arc = Array.from({ length: 21 }, (_, i) => -0.48 + i * 0.048), side = [...arc.map((x) => [x, bow(x)]), ...arc.reverse().map((x) => [x, bow(x) + 0.036])];
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(side.map((p) => new THREE.Vector2(...p))), { depth: 0.032, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 });
    red.push(g.translate(0, 0.003, s * 0.139 - 0.016)); gold.push(...[-0.46, 0.46].map((x) => bead(0.024, x, bow(x) + 0.02, s * 0.139)));
    for (const [x, y, z, r] of [[-0.2, 0.55, 0.074, 0.022], [-0.15, 0.49, 0.085, 0.018], [-0.23, 0.5, 0.07, 0.016], [-0.16, 0.44, 0.075, 0.015], [0.14, 0.45, 0.079, 0.017], [0.19, 0.49, 0.081, 0.02], [0.215, 0.56, 0.061, 0.018], [0.2, 0.62, 0.052, 0.014], [0.245, 0.65, 0.041, 0.012], [-0.09, 0.42, 0.063, 0.014], [0.05, 0.415, 0.061, 0.014]]) pale.push(bead(r, x, y, s * z, [1, 1, 0.25], 11));
    black.push(bead(0.0095, 0.312, 0.727, s * 0.0375, [1, 1, 0.55], 16), bead(0.0045, 0.417, 0.642, s * 0.019, [1, 1, 0.6], 10));
    grey.push(new THREE.ConeGeometry(0.015, 0.046, 16).scale(1, 1, 0.55).rotateZ(0.25).translate(0.254, 0.787, s * 0.022));
    // bridle, stirrup
    leather.push(rod(0.0045, [0.375, 0.697, s * 0.026], [0.39, 0.628, s * 0.0255], 8), rod(0.0045, [0.383, 0.66, s * 0.0285], [0.27, 0.755, s * 0.0415], 8), swept([[0.385, 0.65, s * 0.03, 0.004], [0.29, 0.6, s * 0.075, 0.004], [0.14, 0.61, s * 0.06, 0.004], [0.075, 0.625, 0, 0.004]], 24, 8)); gold.push(new THREE.TorusGeometry(0.012, 0.0028, 8, 20).translate(0.385, 0.652, s * 0.031));
    leather.push(block(-0.012, 0.012, 0.33, 0.56, s * 0.097 - 0.003, s * 0.097 + 0.003, 0.002)); gold.push(new THREE.TorusGeometry(0.026, 0.004, 8, 24, Math.PI).translate(0, 0.302, s * 0.098), rod(0.004, [-0.026, 0.302, s * 0.098], [0.026, 0.302, s * 0.098], 8));
  }
  for (const x of [-0.31, 0.3]) red.push(across(0.015, 0.25, x, bow(x) + 0.045, 0, 18)); red.push(block(-0.13, 0.13, 0.044, 0.062, -0.15, 0.15, 0.005));
  // saddle on a cloth
  red.push(swept([[-0.125, 0.5, 0, 0.094], [-0.12, 0.499, 0, 0.1], [0.075, 0.5, 0, 0.106], [0.08, 0.501, 0, 0.1]], 20, 32, 0.9));
  leather.push(new THREE.SphereGeometry(1, 30, 18).scale(0.09, 0.024, 0.062).translate(-0.025, 0.606, 0), new THREE.SphereGeometry(1, 24, 14).scale(0.018, 0.032, 0.055).translate(-0.105, 0.618, 0), bead(0.018, 0.055, 0.63, 0));
  // hair: strands down the neck and a tail
  for (let i = 0; i < 17; i++) { const k = i / 16, x = 0.262 - k * 0.135, y = 0.775 - k * 0.15; for (const s of [-1, 1]) mane.push(swept([[x, y, s * 0.004, 0.007], [x - 0.02, y - 0.01, s * 0.032, 0.0095], [x - 0.018, y - 0.06, s * (0.05 + k * 0.012), 0.008], [x - 0.012, y - 0.1, s * (0.052 + k * 0.016), 0.001]], 10, 8)); }
  mane.push(swept([[0.262, 0.78, 0, 0.012], [0.3, 0.788, 0, 0.013], [0.325, 0.755, 0.006, 0.009], [0.333, 0.735, 0.008, 0.001]], 12, 10));
  for (let i = 0; i < 9; i++) { const z = (i - 4) * 0.009; mane.push(swept([[-0.25, 0.56, z * 0.3, 0.01], [-0.31, 0.57, z * 0.8, 0.014], [-0.36, 0.5, z * 1.4, 0.013], [-0.375 + Math.abs(z) * 0.4, 0.36, z * 1.7, 0.009], [-0.36, 0.28 + (i % 3) * 0.015, z * 1.5, 0.001]], 18, 8)); }
  return painted(K, [['#7f8583', grey], ['#c9ccc8', pale], ['#b3261c', red], ['#1b1a19', black], ['#d0a03a', gold], ['#5a2f17', leather], ['#efe8d8', mane]], { roughness: 0.34 }, { porous: 0.1 });
}
