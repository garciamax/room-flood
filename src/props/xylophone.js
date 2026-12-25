// A xylophone with eight coloured bars, 36 cm long, and its beater.
import { painted } from '../shapes.js';
import { bead, block, rod, upright } from '../lean.js';

const COLORS = ['#c9281b', '#ee6a12', '#f3b50c', '#8dbb2c', '#2f8f3e', '#1f9bb0', '#1c5fa8', '#6d3f9c'];
export default { mass: 0.7, rel: 0.5, make, parts: [[0, -0.0045, 0, 0.18, 0.022, 0.075]] };

function make(K) {
  const wood = [], pin = [], rows = [], half = (x) => 0.088 - (x + 0.16) * 0.11;
  for (const s of [-1, 1]) wood.push(block(-0.18, 0.18, 0, 0.022, -0.009, 0.009, 0.004).rotateY(s * 0.075).translate(0, 0, s * 0.044));
  for (const x of [-0.165, 0.165]) wood.push(block(x - 0.009, x + 0.009, 0.002, 0.018, -half(x) * 0.7, half(x) * 0.7, 0.003));
  COLORS.forEach((c, i) => {
    const x = -0.147 + i * 0.042, z = half(x); rows.push([c, block(x - 0.0165, x + 0.0165, 0.024, 0.032, -z, z, 0.003)]);
    for (const s of [-1, 1]) pin.push(upright(0.0042, 0.004, x, 0.033, s * (0.044 + x * -0.075), 12), bead(0.0042, x, 0.035, s * (0.044 + x * -0.075), [1, 0.5, 1], 12));
  });
  const beater = [rod(0.0035, [-0.12, 0.037, 0.018], [0.08, 0.041, -0.012], 12), bead(0.0105, 0.086, 0.0425, -0.013)];
  return painted(K, [...rows, ['#d6ab70', wood], ['#c1c6c8', pin], ['#e8cf9a', beater[0]], ['#c9281b', beater[1]]], { roughness: 0.3 }, { porous: 0.1 });
}
