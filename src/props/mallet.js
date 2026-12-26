// A carpenter's beechwood joiner's mallet, 32 cm long.
import { assemble, random } from '../shapes.js';
import { carpenter } from '../timber.js';

export default {
  mass: 0.65, rel: 0.68, make,
  parts: [
    [0, 0.11, 0, 0.075, 0.045, 0.036],
    [0, -0.05, 0, 0.018, 0.115, 0.014],
  ],
};

async function make(K) {
  const { beam } = carpenter(random(29173));
  const head = await K.surf('wood_table_worn', { color: 0xd0a272 }, { porous: 0.55 });
  const handle = await K.surf('wood_planks', { color: 0xe6c89c }, { porous: 0.55 });
  // Head slightly tapered at faces, handle passing through the mortise.
  const h = beam(-0.075, 0.075, 0.065, 0.155, -0.036, 0.036, 1.8);
  const p = h.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setX(i, x * (1 + (y - 0.11) * 0.9));
  }
  h.computeVertexNormals();
  return assemble([head, h], [handle, beam(-0.017, 0.017, -0.165, 0.16, -0.013, 0.013, 1.8)]);
}
