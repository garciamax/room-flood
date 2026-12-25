// A wooden skittle, 32 cm tall.
import { lathe, painted } from '../shapes.js';
import * as THREE from 'three';

const H = 0.32, SIDE = [[0.026, 0], [0.031, 0.006], [0.042, 0.055], [0.0475, 0.1], [0.041, 0.155], [0.024, 0.205], [0.0185, 0.23], [0.021, 0.255], [0.0265, 0.283], [0.022, 0.307], [0.009, 0.319], [0.0005, H]];
export default {
  mass: 0.65, rel: 0.62, low: 0.3, shape: 'cylinder', make,
  parts: [[0, -0.075, 0, 0.042, 0.085, 0.042], [0, 0.085, 0, 0.024, 0.075, 0.024]],
};

function make(K) {
  const line = new THREE.CatmullRomCurve3(SIDE.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal').getSpacedPoints(44);
  const slice = (a, b) => lathe(line.filter((p) => p.y >= a - 0.004 && p.y <= b + 0.004).map((p) => [Math.max(0.0005, p.x) + (a > 0 && b < H ? 0.0004 : 0), p.y]), 24);
  return painted(K, [
    ['#f4efe2', lathe([[0.0005, 0], ...line.map((p) => [Math.max(0.0005, p.x), p.y])], 36)],
    ['#c9281b', slice(0.206, 0.216), slice(0.226, 0.236)],
  ], { roughness: 0.2 }, { porous: 0.05 });
}
