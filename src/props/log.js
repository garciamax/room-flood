// A pit prop: a trunk sawn to length, to hold up a roof.
import { assemble, random } from '../shapes.js';
import { carpenter } from '../timber.js';

export default { mass: 14, rel: 0.55, shape: 'cylinder', make };

async function make(K) {
  const wood = await K.surf('rough_wood', { color: 0xa39c92 }, { porous: 0.6 });
  return assemble([wood, carpenter(random(646375400)).trunk(0.075, [0, -0.6, 0], [0, 0.6, 0], 0.004)]);
}
