// A blue-grey box plaited from broad strips, with a lid.
import { painted } from '../shapes.js';
import { block } from '../lean.js';

const X = 0.2, Z = 0.145, H = 0.24, N = [12, 9], ROWS = 8;
export default { mass: 1.4, rel: 0.3, make };

function make(K) {
  const light = [], dark = [], h = H / ROWS;
  for (let r = 0; r < ROWS; r++) for (const [n, half, flip] of [[N[0], X, 0], [N[1], Z, 1]]) for (let i = 0; i < n; i++) {
    const w = (half * 2) / n, a = -half + i * w, out = (i + r) % 2, d = out ? 0.006 : 0.002, e = flip ? X : Z;
    for (const s of [-1, 1]) {
      const [p, q] = s > 0 ? [e - 0.01, e - 0.006 + d] : [-e + 0.006 - d, -e + 0.01];
      const at = [r * h + 0.0015, (r + 1) * h - 0.0015], k = 0.001;
      (out ? light : dark).push(flip ? block(p, q, ...at, a + k, a + w - k, 0.001) : block(a + k, a + w - k, ...at, p, q, 0.001));
    }
  }
  const core = block(-X + 0.007, X - 0.007, 0, H, -Z + 0.007, Z - 0.007, 0.001), lid = block(-X - 0.004, X + 0.004, H, H + 0.028, -Z - 0.004, Z + 0.004, 0.006);
  return painted(K, [['#7d8fb4', light], ['#66779c', dark], ['#414d6b', core], ['#8b9cc0', lid]], { roughness: 0.75 }, { porous: 0.35 });
}
