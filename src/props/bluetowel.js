// One folded bath towel. The shelf of the washroom holds them in piles, so that a flood takes them one by one.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { assemble, stretch, terry } from '../shapes.js';

export const TOWEL = { mass: 0.55, rel: 0.5 };
export default { ...TOWEL, make: (K) => folded(K, 0x7fb4ea) };

// Three layers, the folded edge along x. The middle one is a little shorter.
export async function folded(K, color) {
  const layer = (i) => {
    const k = i === 1 ? 0.01 : 0, g = new RoundedBoxGeometry(0.4 - k, 0.0235, 0.27 - k, 3, 0.011);
    return stretch(g.translate(0, i * 0.0225, 0), 0.4, 0.27);
  };
  return assemble([await terry(K, color), layer(0), layer(1), layer(2)]);
}
