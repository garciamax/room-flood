// A humming top of printed tin, 20 cm across, with the knob you pump. It stands on its foot in the shop.
import * as THREE from 'three';
import { lathe, painted } from '../shapes.js';
import { bead, ringed, rod, upright } from '../lean.js';
import { parts } from '../toys.js';

const MID = [0, 0.115, 0];
export default {
  mass: 0.34, rel: 0.2, low: 0.6, shape: 'cylinder', make,
  parts: parts(MID, [-0.05, 0.05, 0, 0.05, -0.05, 0.05], [-0.09, 0.09, 0.05, 0.115, -0.09, 0.09], [-0.022, 0.022, 0.115, 0.23, -0.022, 0.022]),
};

function make(K) {
  const line = new THREE.CatmullRomCurve3([[0.012, 0.014], [0.04, 0.026], [0.078, 0.052], [0.099, 0.078], [0.1, 0.084], [0.088, 0.1], [0.055, 0.126], [0.024, 0.142], [0.012, 0.147]].map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal').getSpacedPoints(50);
  const slice = (a, b) => lathe(line.slice(Math.round(a * 50), Math.round(b * 50) + 1).map((p) => [p.x, p.y]), 40);
  const dots = [], a = new THREE.Vector3();
  for (let i = 0; i < 16; i++) { const p = line[36], k = (i / 16) * Math.PI * 2; a.set(Math.cos(k) * p.x, p.y, Math.sin(k) * p.x); dots.push(bead(0.0055, a.x, a.y, a.z, [1, 0.55, 1], 12)); }
  return painted(K, [
    ['#1c5fa8', slice(0, 0.2)], ['#f3b50c', slice(0.2, 0.3)], ['#c9281b', slice(0.3, 0.46)], ['#f4efe2', slice(0.46, 0.54)],
    ['#2f8f3e', slice(0.54, 0.64)], ['#c9281b', slice(0.64, 0.82)], ['#f3b50c', slice(0.82, 1)], ['#f4efe2', dots],
    ['#c1c6c8', upright(0.006, 0.07, 0, 0.18, 0, 16), ringed(0.1, 0.0018).rotateX(Math.PI / 2).translate(0, 0.0815, 0), rod(0.0045, [0, 0.147, 0], [0, 0.216, 0], 12)],
    ['#c9281b', bead(0.0165, 0, 0.2195, 0, [1, 0.62, 1])], ['#33383b', upright(0.05, 0.006, 0, 0.003, 0, 36, 0.046), upright(0.02, 0.014, 0, 0.012, 0, 24, 0.014)],
  ], { roughness: 0.2, metalness: 0.25 });
}
