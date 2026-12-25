// A wooden tugboat, 26 cm long, with a tall funnel. Its bow points along +x.
import { painted } from '../shapes.js';
import { across, bead, block, ringed, rod, upright } from '../lean.js';
import { cut, parts } from '../toys.js';

const MID = [0, 0.0975, 0];
export default {
  mass: 0.42, rel: 0.42, low: 0.4, make,
  parts: parts(MID, [-0.126, 0.085, 0, 0.056, -0.05, 0.05], [0.085, 0.13, 0.01, 0.07, -0.026, 0.026],
    [-0.056, 0.05, 0.056, 0.128, -0.032, 0.032], [-0.052, -0.016, 0.128, 0.195, -0.018, 0.018]),
};

// The hull from above: round at the back, pointed in front. k: how wide, against the deck.
const plan = (k) => {
  const side = [[0.13, 0], [0.108, 0.024], [0.076, 0.041], [0.03, 0.05], [-0.06, 0.05], [-0.1, 0.043], [-0.12, 0.024], [-0.126, 0]];
  return [...side.map(([x, z]) => [x * (k + 1) / 2, z * k]), ...side.slice(1, -1).reverse().map(([x, z]) => [x * (k + 1) / 2, -z * k])];
};
const layer = (k, y0, y1) => cut(plan(k), y0, y1, 0.0015).rotateX(-Math.PI / 2);

function make(K) {
  const red = [layer(0.9, 0, 0.02)], navy = [layer(0.97, 0.02, 0.044)], cream = [layer(1, 0.044, 0.05)], wood = [layer(0.93, 0.05, 0.054)];
  const white = [], yellow = [], black = [], steel = [];
  navy.push(block(0.094, 0.121, 0.052, 0.068, -0.014, 0.014, 0.004));
  // the wheelhouse and its roof, portholes and windows
  white.push(block(-0.056, 0.05, 0.053, 0.088, -0.032, 0.032, 0.004), block(-0.004, 0.044, 0.088, 0.123, -0.026, 0.026, 0.003));
  red.push(block(-0.009, 0.053, 0.123, 0.129, -0.032, 0.032, 0.002)); wood.push(block(-0.058, 0.053, 0.087, 0.0905, -0.0345, 0.0345, 0.001));
  for (const s of [-1, 1]) {
    for (const x of [-0.038, -0.012, 0.014]) { yellow.push(across(0.0085, 0.003, x, 0.07, s * 0.0325)); black.push(across(0.006, 0.0036, x, 0.07, s * 0.0325)); }
    black.push(block(0.004, 0.036, 0.099, 0.116, s * 0.0262 - 0.0008, s * 0.0262 + 0.0008, 0));
    for (const x of [-0.075, -0.02, 0.035]) black.push(ringed(0.0125, 0.0045).translate(x, 0.034, s * 0.0525));   // tyres along the side
    black.push(block(0.0438, 0.0448, 0.099, 0.116, s * 0.0115 - 0.009, s * 0.0115 + 0.009, 0));
  }
  // funnel, mast, a post for the tow rope, a lamp
  red.push(upright(0.0175, 0.05, -0.034, 0.114, 0)); white.push(upright(0.0178, 0.017, -0.034, 0.147, 0)); red.push(upright(0.0175, 0.018, -0.034, 0.164, 0));
  black.push(upright(0.0185, 0.022, -0.034, 0.184, 0), upright(0.007, 0.016, -0.092, 0.061, 0), upright(0.01, 0.004, -0.092, 0.069, 0));
  steel.push(rod(0.0018, [0.022, 0.128, 0], [0.022, 0.178, 0]), rod(0.0014, [0.022, 0.16, -0.013], [0.022, 0.16, 0.013])); yellow.push(bead(0.005, 0.022, 0.18, 0));
  return painted(K, [['#c4362a', red], ['#23415f', navy], ['#f4ecd8', cream], ['#c99a5e', wood], ['#f7f3e8', white], ['#efb32c', yellow], ['#1b1d1f', black], ['#b9bfc1', steel]],
    { roughness: 0.32 }, { porous: 0.08 });
}
