// A red torch, lying along x.
import * as THREE from 'three';
import { painted } from '../shapes.js';
import { along, block } from '../lean.js';

export default {
  mass: 0.35, rel: 1.5, make,
  parts: [[-0.02, 0, 0, 0.08, 0.018, 0.018], [0.078, 0, 0, 0.024, 0.03, 0.03]],
};

function make(K) {
  const g = painted(K, [
    ['#d3202c', along(0.0185, 0.13, -0.022, 0, 0, 28), along(0.031, 0.03, 0.058, 0, 0, 28, 0.0185), along(0.031, 0.026, 0.086, 0, 0, 32)],
    ['#23262c', along(0.0195, 0.02, -0.092, 0, 0, 28), ...[-0.06, -0.045, -0.03, -0.015].map((x) => along(0.0195, 0.006, x, 0, 0, 28)), block(0.01, 0.034, 0.016, 0.0225, -0.006, 0.006, 0.002)],
    ['#c9ced6', along(0.0325, 0.006, 0.1, 0, 0, 32)],
  ], { roughness: 0.3 });
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.0285, 32), K.std({ color: 0xfff6dd, emissive: 0xffe9b0, emissiveIntensity: 0.6, roughness: 0.1 }, { porous: 0 }));
  lens.rotation.y = Math.PI / 2; lens.position.x = 0.1034; g.add(lens); return g;
}
