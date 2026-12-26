// A freshly sawn pine plank, 136 x 22 x 4 cm.
import { assemble, random } from '../shapes.js';
import { carpenter } from '../timber.js';

export default { mass: 4.5, rel: 0.55, make };

async function make(K) {
  const { beam } = carpenter(random(41209));
  const wood = await K.surf('wood_planks', { color: 0xdfb882 }, { porous: 0.55 });
  return assemble([wood, beam(-0.68, 0.68, -0.02, 0.02, -0.11, 0.11, 1.1)]);
}
