// What the wagons of the toy train share: wheels with their couplings, and an arched roof. Rows for painted().
import { across, block, cut } from './toys.js';

export const bogies = (L) => {
  const steel = [], black = [block(-L + 0.004, L - 0.004, 0.022, 0.031, -0.02, 0.02, 0.002)];
  for (const s of [-1, 1]) {
    const x = s * (L - 0.028), end = s * (L + 0.005);
    for (const z of [-1, 1]) {
      steel.push(across(0.0125, 0.007, x, 0.0125, z * 0.0285, 24), across(0.0145, 0.002, x, 0.0145, z * 0.0245, 24));
      black.push(across(0.005, 0.002, x, 0.0125, z * 0.0325, 14), block(x - 0.018, x + 0.018, 0.021, 0.027, z * 0.029 - 0.004, z * 0.029 + 0.004, 0.001));
    }
    black.push(across(0.003, 0.05, x, 0.0125, 0, 10), block(Math.min(end - 0.006, end + 0.006), end + (s > 0 ? 0.006 : 0) + (s > 0 ? 0 : 0.006), 0.025, 0.031, -0.004, 0.004, 0.001));
  }
  return [['#565c60', steel], ['#1b1d1f', black]];
};

// Half the length, half the width, where it starts, how far it arches up.
export const roof = (L, W, y, rise) => {
  const n = 12, top = Array.from({ length: n + 1 }, (_, i) => { const a = -1 + (2 * i) / n; return [a * W, y + rise * (1 - a * a) + 0.003]; });
  const g = cut([...top.reverse(), [-W, y], [W, y]].filter((p, i, l) => !i || p[0] !== l[i - 1][0] || p[1] !== l[i - 1][1]), -L, L, 0.0008);
  return [g.rotateY(Math.PI / 2)];
};
