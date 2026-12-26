// A squared oak joinery timber, 96 x 11 x 11 cm.
import { assemble, random } from '../shapes.js';
import { carpenter } from '../timber.js';

export default { mass: 8, rel: 0.68, make };

async function make(K) {
  const { beam } = carpenter(random(88317));
  const oak = await K.surf('rough_wood', { color: 0xb98f60 }, { porous: 0.6 });
  return assemble([oak, beam(-0.48, 0.48, -0.055, 0.055, -0.055, 0.055, 1.2)]);
}
