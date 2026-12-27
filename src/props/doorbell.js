// The bell over a shop door, cast in brass, 11 cm across. It hangs by its loop, and its clapper moves on its own, see
// src/bell.js.
import * as THREE from 'three';
import { assemble, lathe } from '../shapes.js';

export const LOOP = 0.0525;                        // the loop above its middle, where it hangs
export default {
  mass: 0.5, rel: 8.4, make,
  parts: [[0, -0.026, 0, 0.042, 0.022, 0.042], [0, 0.018, 0, 0.026, 0.022, 0.026]],
};

// Up the inside is out of sight, so the line starts there: down to the lip, and up the outside.
const WALL = [
  [0, 0.079], [0.017, 0.076], [0.024, 0.066], [0.029, 0.045], [0.037, 0.02], [0.05, 0.003], [0.053, 0], [0.055, 0.003],
  [0.053, 0.009], [0.043, 0.022], [0.035, 0.045], [0.031, 0.066], [0.025, 0.079], [0.013, 0.085], [0, 0.086],
];

function make(K) {
  const brass = K.std({ color: 0xd9ab4a, roughness: 0.2, metalness: 1 }, { porous: 0 });
  const iron = K.std({ color: 0x3a3b3c, roughness: 0.5, metalness: 0.8 }, { porous: 0 });
  const ribs = [[0.0452, 0.02], [0.0322, 0.062]].map(([r, y]) => new THREE.TorusGeometry(r, 0.0012, 6, 48).rotateX(Math.PI / 2).translate(0, y, 0));
  const bell = assemble([brass, lathe(WALL, 48), ...ribs,
    new THREE.CylinderGeometry(0.005, 0.007, 0.01, 14).translate(0, 0.089, 0),
    new THREE.TorusGeometry(0.0085, 0.0025, 8, 22).translate(0, 0.099, 0)]);
  const tongue = assemble([iron,
    new THREE.CylinderGeometry(0.0016, 0.0016, 0.068, 8).translate(0, -0.034, 0),
    new THREE.SphereGeometry(0.0085, 16, 12).translate(0, -0.0725, 0)]);
  tongue.name = 'clapper'; tongue.position.y = 0.077; bell.add(tongue); return bell;
}
