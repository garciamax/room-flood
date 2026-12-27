// A butcher's block: thick end-grain maple on four legs, hollowed by years of work. The legs are the heavier oak. It is wood, so it floats.
import * as THREE from 'three';
import { assemble, legs, random } from '../shapes.js';
import { carpenter } from '../timber.js';
import { ringed } from '../lean.js';

const W = 0.23, TOP = 0.8, LOW = 0.46, LEG = 0.08, IN = W - LEG - 0.02;
export default {
  mass: 65, rel: 0.55, low: 0.1, make,
  parts: [[0, (TOP + LOW) / 2 - TOP / 2, 0, W, (TOP - LOW) / 2, W], ...legs(IN, IN, LOW / 2 - TOP / 2, LOW / 2, LEG)],
};

async function make(K) {
  const rnd = random(6151), { beam } = carpenter(rnd), n = 7, s = (2 * W) / n, pale = [], dark = [], iron = [];
  const [one, two] = await Promise.all([[[2, 1.72, 1.3], 0.62], [[1.5, 1.2, 0.84], 0.66]].map(([color, roughness]) => K.surf('plywood', { color: new THREE.Color(...color), roughness }, { porous: 0.45 })));
  const dip = (x, z) => 0.016 * Math.max(0, 1 - Math.hypot(x - 0.04, z + 0.02) / 0.3);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = -W + i * s, z = -W + j * s, g = beam(x, x + s, LOW, TOP, z, z + s, 2.2), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) if (p.getY(k) > TOP - 0.01) p.setY(k, TOP - dip(p.getX(k), p.getZ(k)));
    (rnd() < 0.55 ? pale : dark).push(g);
  }
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) pale.push(beam(x * IN - LEG, x * IN + LEG, 0, LOW + 0.002, z * IN - LEG, z * IN + LEG, 1.6));
  for (const k of [-1, 1]) dark.push(beam(-IN, IN, 0.14, 0.2, k * IN - 0.018, k * IN + 0.018, 1.6), beam(k * IN - 0.018, k * IN + 0.018, 0.14, 0.2, -IN, IN, 1.6));
  for (const y of [LOW + 0.045, TOP - 0.06]) for (const k of [-1, 1]) {   // iron bands
    iron.push(new THREE.BoxGeometry(2 * W + 0.006, 0.026, 0.003).translate(0, y, k * (W + 0.0015)), new THREE.BoxGeometry(0.003, 0.026, 2 * W + 0.006).translate(k * (W + 0.0015), y, 0));
  }
  for (const k of [-1, 1]) iron.push(ringed(0.03, 0.005).translate(0, TOP - 0.125, k * (W + 0.005)));
  return assemble([one, ...pale], [two, ...dark], [K.std({ color: 0x3a3b3c, roughness: 0.5, metalness: 0.75 }, { porous: 0 }), ...iron]);
}
