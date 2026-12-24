// A bath mat of wooden slats.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { assemble } from '../shapes.js';

export default { mass: 2.2, rel: 0.3, make };

async function make(K) {
  const wood = await K.surf('kitchen_wood', { color: 0x9a5a38 }, { porous: 0.4 }), slats = [];
  for (let i = 0; i < 9; i++) {
    slats.push(new RoundedBoxGeometry(0.82, 0.016, 0.046, 3, 0.004).translate(0, 0.02, -0.22 + i * 0.055));
  }
  for (const x of [-0.32, 0, 0.32]) slats.push(new THREE.BoxGeometry(0.04, 0.013, 0.47).translate(x, 0.0065, 0));
  return assemble([wood, ...slats]);
}
