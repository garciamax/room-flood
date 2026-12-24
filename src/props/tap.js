// The kitchen tap, torn off by the water.
import * as THREE from 'three';
import { assemble } from '../shapes.js';

export default {
  mass: 0.9, rel: 6, make,
  parts: [[0, -0.03, -0.08, 0.018, 0.12, 0.018], [0, 0.09, 0.01, 0.014, 0.05, 0.1]],
};

const NECK = [[0, 0, 0], [0, 0.16, 0], [0, 0.24, 0.02], [0, 0.29, 0.08], [0, 0.29, 0.14], [0, 0.24, 0.19], [0, 0.2, 0.195]];

function make(K) {
  const chrome = K.std({ color: 0xdde1e2, roughness: 0.13, metalness: 1 }, { porous: 0 });
  const neck = new THREE.CatmullRomCurve3(NECK.map((p) => new THREE.Vector3(...p)));
  return assemble([chrome,
    new THREE.TubeGeometry(neck, 48, 0.013, 16),
    new THREE.CylinderGeometry(0.019, 0.019, 0.05, 24).translate(0, 0.02, 0),
    new THREE.CylinderGeometry(0.017, 0.017, 0.022, 24).translate(0, 0.195, 0.195)]);
}
