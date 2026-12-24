// Loo roll, on its paper tube.
import { assemble, lathe } from '../shapes.js';

export default { mass: 0.12, rel: 0.13, shape: 'cylinder', make };

export const paper = (K) => K.std({ color: 0xf6f3ec, roughness: 0.95 }, { porous: 0.35 });
const SIDE = [[0.021, 0], [0.052, 0], [0.055, 0.003], [0.055, 0.099], [0.052, 0.102], [0.021, 0.102]];
export const roll = (s = 1) => lathe(SIDE, 40).scale(s, 1, s);

function make(K) {
  const card = K.std({ color: 0x9a7650, roughness: 0.95 }, { porous: 0.5 });
  const tube = [lathe([[0.021, 0.101], [0.021, 0.001]], 32), lathe([[0.0195, 0.001], [0.0195, 0.101]], 32)];
  return assemble([paper(K), roll()], [card, ...tube]);
}
