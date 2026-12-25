// A swimming ring full of air, 66 cm across, lying flat: red and white, with a yellow rope.
import * as THREE from 'three';
import { painted, ring } from '../shapes.js';
import { upright } from '../lean.js';

const R = 0.245, T = 0.085;
export default {
  mass: 0.7, rel: 0.022, make,
  parts: ring(R, T * 0.86, T * 0.94).map(([x, y, z, a, b, c]) => [x, z, y, a, c, b]),
};

function make(K) {
  const red = [], white = [], n = 8, step = (Math.PI * 2) / n;
  for (let i = 0; i < n; i++) (i % 2 ? white : red).push(new THREE.TorusGeometry(R, T, 20, 7, step).rotateZ(i * step).rotateX(Math.PI / 2));
  const seam = [new THREE.TorusGeometry(R + T, 0.002, 4, 56), new THREE.TorusGeometry(R - T, 0.002, 4, 56)].map((g) => g.rotateX(Math.PI / 2));
  const a = 0.4, x = Math.cos(a) * R, z = Math.sin(a) * R;
  return painted(K, [['#dd3427', red], ['#f7f4ec', white, seam], ['#e9e5d8', upright(0.009, 0.012, x, T + 0.003, z, 18, 0.007)]], { roughness: 0.17 });
}
