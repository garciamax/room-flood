// Wooden rings on a peg, the largest at the bottom.
import * as THREE from 'three';
import { painted } from '../shapes.js';
import { bead, upright } from '../toys.js';

const RINGS = [[0.066, '#c9281b'], [0.059, '#f07a10'], [0.052, '#f3b50c'], [0.045, '#2f8f3e'], [0.038, '#1c5fa8']];
export default {
  mass: 0.42, rel: 0.6, low: 0.5, shape: 'cylinder', make,
  parts: [[0, -0.075, 0, 0.064, 0.042, 0.064], [0, 0.005, 0, 0.046, 0.038, 0.046], [0, 0.08, 0, 0.02, 0.037, 0.02]],
};

function make(K) {
  const rows = RINGS.map(([r, color], i) => [color, new THREE.TorusGeometry(r - 0.014, 0.0145, 16, 40).rotateX(Math.PI / 2).translate(0, 0.031 + i * 0.0275, 0)]);
  return painted(K, [...rows, ['#d8b27c', upright(0.062, 0.016, 0, 0.008, 0, 40), upright(0.011, 0.19, 0, 0.11, 0, 20)],
    ['#c9281b', bead(0.02, 0, 0.214, 0)]], { roughness: 0.38 }, { porous: 0.15 });
}
