// Three folded towels in a pile.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { assemble, stretch, terry } from '../shapes.js';

export default { mass: 1.6, rel: 0.55, make };

// Two layers of cloth, the lower one at height y, k smaller than the largest towel.
const fold = (y, k) => [0, 1].map((i) => {
  const g = new RoundedBoxGeometry(0.4 - k, 0.033, 0.27 - k, 5, 0.0155);
  return stretch(g.translate(0, y + 0.0165 + i * 0.032, 0), 0.4, 0.27);
});

async function make(K) {
  const [teal, cream] = await Promise.all([terry(K, 0x2f6b62), terry(K, 0xeadfca)]);
  return assemble([teal, ...fold(0, 0), ...fold(0.132, 0.012)], [cream, ...fold(0.066, 0.006)]);
}
