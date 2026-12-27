// The china pig from the window of the butcher's, 38 cm long, in a cook's hat and a striped apron. It is hollow. Looks along +x.
import * as THREE from 'three';
import { merge, painted } from '../shapes.js';
import { bead, across, ringed, swept, upright } from '../lean.js';
import { blotch } from '../meat.js';

export default {
  mass: 2.1, rel: 0.36, low: 0.3, make,
  parts: [[-0.035, -0.05, 0, 0.125, 0.072, 0.072], [0.115, -0.015, 0, 0.06, 0.058, 0.055], [-0.03, -0.145, 0, 0.09, 0.03, 0.055]],
};

function make(K) {
  const pink = [], deep = [], white = [], ink = [], blue = [], g = new THREE.Group();
  pink.push(bead(0.1, -0.03, 0.135, 0, [1.35, 0.9, 0.86]), bead(0.07, 0.115, 0.175, 0, [1, 0.96, 0.96]), across(0.033, 0.03, 0, 0, 0).rotateY(Math.PI / 2).translate(0.184, 0.163, 0));
  for (const x of [-0.105, 0.055]) for (const s of [-1, 1]) { pink.push(upright(0.021, 0.075, x, 0.045, s * 0.047, 24, 0.029)); deep.push(upright(0.0205, 0.016, x, 0.008, s * 0.047, 24, 0.0212)); }
  for (const s of [-1, 1]) {
    pink.push(bead(0.03, 0.093, 0.234, s * 0.045, [0.42, 1.05, 0.8])); deep.push(bead(0.02, 0.104, 0.236, s * 0.045, [0.3, 1, 0.75]));
    ink.push(bead(0.0065, 0.1715, 0.193, s * 0.027), bead(0.0055, 0.1985, 0.163, s * 0.0115, [0.35, 1.3, 0.8])); deep.push(bead(0.013, 0.162, 0.158, s * 0.041, [0.5, 0.8, 0.8]));
  }
  pink.push(swept([[-0.155, 0.16, 0, 0.007], [-0.176, 0.173, 0.008, 0.006], [-0.18, 0.19, -0.004, 0.0055], [-0.168, 0.186, -0.012, 0.005], [-0.172, 0.17, -0.008, 0.0045], [-0.188, 0.176, 0.002, 0.002]], 40, 10));
  ink.push(swept([[0.178, 0.137, -0.022, 0.0015], [0.183, 0.128, -0.008, 0.0022], [0.183, 0.128, 0.008, 0.0022], [0.178, 0.137, 0.022, 0.0015]], 14, 6));
  // the hat, a little to one side
  const hat = [upright(0.04, 0.035, 0, 0.017, 0, 40, 0.042), bead(0.026, 0.024, 0.052, 0), bead(0.026, -0.024, 0.052, 0), bead(0.026, 0, 0.052, 0.024), bead(0.026, 0, 0.052, -0.024), bead(0.03, 0, 0.06, 0)];
  white.push(...hat.map((q) => q.rotateX(0.12).translate(0.104, 0.232, 0)));
  // the apron is a skin over its belly
  const skin = (a, b) => new THREE.SphereGeometry(0.1, 12, 24, a, b - a, 0.9, 2.2).scale(1.37, 0.92, 0.88).translate(-0.03, 0.135, 0);
  for (let i = 0; i < 11; i++) (i % 2 ? white : blue).push(skin(2.05 + i * 0.2 - 0.01, 2.25 + i * 0.2)); blue.push(ringed(0.072, 0.004).rotateY(Math.PI / 2).scale(1, 0.98, 0.98).translate(0.062, 0.15, 0));
  merge(pink.map((q) => blotch(q, '#eda9a0', '#f4c0b4', 0.09)), K.std({ vertexColors: true, roughness: 0.16 }, { porous: 0 }), g);
  g.add(painted(K, [['#d9827c', deep], ['#f6f2e8', white], ['#17191b', ink], ['#27497c', blue]], { roughness: 0.18, side: THREE.DoubleSide }).children[0]);
  return g;
}
