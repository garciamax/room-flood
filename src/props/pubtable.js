// A heavy table of oak planks on two trestles.
import { Color } from 'three';
import { assemble, random } from '../shapes.js';
import { carpenter } from '../timber.js';

const L = 0.8, W = 0.36, H = 0.76, T = 0.045, END = 0.56;
export const oak = (K) => K.surf('wood_table_001', { color: new Color(1.5, 1.7, 1.15), roughness: 1 }, { porous: 0.35 });
export default {
  mass: 36, rel: 0.6, make,
  parts: [[0, H / 2 - T / 2, 0, L, T / 2, W],
    ...[-END, END].flatMap((x) => [[x, -0.02, 0, 0.035, 0.31, 0.09], [x, -H / 2 + 0.04, 0, 0.045, 0.04, 0.3], [x, H / 2 - T - 0.04, 0, 0.035, 0.04, 0.3]]),
    [0, -0.12, 0, END, 0.045, 0.02]],
};

async function make(K) {
  const { beam } = carpenter(random(4177)), list = [], n = 5, w = (2 * W) / n;
  for (let i = 0; i < n; i++) list.push(beam(-L + (i % 2) * 0.004, L - (i % 3) * 0.003, H - T, H, -W + i * w + 0.0015, -W + (i + 1) * w - 0.0015));
  for (const x of [-END, END]) {
    list.push(beam(x - 0.035, x + 0.035, 0.08, H - T - 0.08, -0.09, 0.09), beam(x - 0.045, x + 0.045, 0.012, 0.08, -0.3, 0.3), beam(x - 0.035, x + 0.035, H - T - 0.08, H - T, -0.3, 0.3));
    for (const s of [-1, 1]) list.push(beam(x - 0.05, x + 0.05, 0, 0.02, s * 0.25 - 0.05, s * 0.25 + 0.05));
    const o = Math.sign(x) * 0.055; list.push(beam(x + o - 0.018, x + o + 0.018, 0.2, 0.32, -0.02, 0.02));    // the wedge that holds the rail
  }
  list.push(beam(-END - 0.09, END + 0.09, 0.215, 0.305, -0.02, 0.02));
  return assemble([await oak(K), ...list]);
}
