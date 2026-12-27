// A T-bone steak, two and a half centimetres thick.
import * as THREE from 'three';
import { merge } from '../shapes.js';
import { STEAK, steakFace, steakShape } from '../meat.js';

export default { mass: 0.48, rel: 1.15, make, parts: [[0, 0, 0, 0.095, STEAK.y / 2, 0.066]] };

function make(K) {
  const g = new THREE.Group(); merge([steakShape()], K.std({ map: steakFace(K), roughness: 0.3 }, { porous: 0.05 }), g); return g;
}
