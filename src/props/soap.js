import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { assemble } from '../shapes.js';

export default { mass: 0.1, rel: 0.85, make };

function make(K) {
  const green = K.std({ color: 0xc9d8b0, roughness: 0.35 }, { porous: 0 });
  return assemble([green, new RoundedBoxGeometry(0.088, 0.032, 0.058, 6, 0.014)]);
}
