// A steel keg for fifty litres, empty and shut.
import * as THREE from 'three';
import { lathe, merge } from '../shapes.js';
import { block, ringed, upright } from '../lean.js';

const R = 0.19, H = 0.53;
export default { mass: 11, rel: 0.19, shape: 'cylinder', make };

function make(K) {
  const steel = K.std({ color: 0xb9bdbd, roughness: 0.34, metalness: 0.85, side: THREE.DoubleSide }, { porous: 0 });
  const paint = K.std({ color: 0xa3261b, roughness: 0.45 }, { porous: 0 }), g = new THREE.Group();
  const body = lathe([[0.001, 0.045], [0.12, 0.05], [0.165, 0.07], [0.178, 0.1], [0.18, 0.165], [0.189, 0.172], [0.189, 0.186], [0.18, 0.193], [0.18, 0.337], [0.189, 0.344], [0.189, 0.358], [0.18, 0.365], [0.178, 0.43], [0.165, 0.46], [0.12, 0.48], [0.001, 0.485]], 48);
  // a collar at either end to stand on and to carry it by
  const collar = (a, b) => lathe([[R - 0.02, a], [R - 0.006, a], [R - 0.004, b], [R - 0.016, b], [R - 0.02, a]], 48);
  const list = [body, collar(0.004, 0.095), collar(0.435, H - 0.004), ringed(R - 0.0085, 0.0085).rotateX(Math.PI / 2).translate(0, 0.0085, 0), ringed(R - 0.0085, 0.0085).rotateX(Math.PI / 2).translate(0, H - 0.0085, 0)];
  list.push(upright(0.034, 0.022, 0, 0.495, 0, 28), upright(0.026, 0.012, 0, 0.511, 0, 24)); merge(list, steel, g);
  merge([lathe([[0.1802, 0.2], [0.1812, 0.202], [0.1812, 0.328], [0.1802, 0.33]], 48)], paint, g);
  const dark = [upright(0.012, 0.004, 0, 0.518, 0, 16)];     // the valve, and the holes for the hands
  for (const s of [-1, 1]) dark.push(block(-0.048, 0.048, 0.468, 0.498, s * (R - 0.0075) - 0.012, s * (R - 0.0075) + 0.012, 0.01));
  merge(dark, K.mats.dark, g); return g;
}
