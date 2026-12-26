// A heavy office book, lying flat: cloth boards, a spine with ribs, and a strap with a clasp.
import { painted } from '../shapes.js';
import { block, along } from '../toys.js';

const X = 0.12, Z = 0.165;                         // half its size; the spine is on the -x side
export const tome = (H, cloth, spine, metal) => ({
  mass: 1.5 * (H / 0.05), rel: 0.72, make: (K) => {
    const ribs = [-0.11, -0.05, 0.05, 0.11].map((z) => along(0.0035, 0.004, 0, 0, 0, 8).scale(1, H / 0.0075, 1).translate(-X - 0.001, H / 2, z));
    const lines = Array.from({ length: Math.round(H / 0.004) - 2 }, (_, i) => 0.008 + i * 0.004).filter((y) => y < H - 0.008);
    return painted(K, [
      [cloth, block(-X, X, 0, 0.005, -Z, Z, 0.002), block(-X, X, H - 0.005, H, -Z, Z, 0.002)],
      [spine, block(-X - 0.004, -X + 0.012, 0.0005, H - 0.0005, -Z, Z, 0.004), ...ribs,
        ...[-1, 1].flatMap((s) => [[0, 0.0056], [H - 0.0056, H]].map(([a, b]) => block(X - 0.05, X + 0.0005, a - 0.0004, b + 0.0004, Math.min(s * Z, s * (Z - 0.05)), Math.max(s * Z, s * (Z - 0.05)), 0.002)))],
      ['#e6d6b0', block(-X + 0.008, X - 0.007, 0.004, H - 0.004, -Z + 0.007, Z - 0.007, 0.001)],
      ['#cbb88c', ...lines.map((y) => block(-X + 0.01, X - 0.0066, y, y + 0.0012, -Z + 0.0066, Z - 0.0066, 0.0004))],
      [metal, block(X - 0.03, X + 0.004, H - 0.001, H + 0.0025, -0.02, 0.02, 0.001), block(X + 0.001, X + 0.0045, -0.001, H + 0.002, -0.02, 0.02, 0.001)],
    ], { roughness: 0.62 }, { porous: 0.4 });
  },
});
export default tome(0.052, '#28472b', '#5e2217', '#c2a25a');
