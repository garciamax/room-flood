// The bench that goes with the oak table.
import { assemble, random } from '../shapes.js';
import { carpenter } from '../timber.js';
import { oak } from './pubtable.js';

const L = 0.8, W = 0.15, H = 0.46, T = 0.042, END = 0.6;
export default {
  mass: 13, rel: 0.6, make,
  parts: [[0, H / 2 - T / 2, 0, L, T / 2, W], ...[-END, END].map((x) => [x, -T / 2, 0, 0.025, (H - T) / 2, 0.125]), [0, 0.08, 0, END, 0.04, 0.016]],
};

async function make(K) {
  const { beam } = carpenter(random(9203)), list = [];
  for (const s of [-1, 1]) list.push(beam(-L, L, H - T, H, s > 0 ? 0.0015 : -W, s > 0 ? W : -0.0015));
  for (const x of [-END, END]) {
    list.push(beam(x - 0.025, x + 0.025, 0.09, H - T, -0.125, 0.125));
    for (const s of [-1, 1]) list.push(beam(x - 0.025, x + 0.025, 0, 0.09, s > 0 ? 0.045 : -0.125, s > 0 ? 0.125 : -0.045));
  }
  list.push(beam(-END, END, 0.27, 0.35, -0.016, 0.016)); return assemble([await oak(K), ...list]);
}
