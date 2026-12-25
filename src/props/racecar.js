// A wooden racing car, 28 cm long, with its driver.
import { painted } from '../shapes.js';
import { across, along, bead, block, rod, swept, upright, wheels } from '../lean.js';
import { parts } from '../toys.js';

const MID = [0.001, 0.0645, 0];
export default {
  mass: 0.5, rel: 0.5, low: 0.5, make,
  parts: parts(MID, [-0.12, 0.135, 0.02, 0.082, -0.034, 0.034], [-0.065, -0.02, 0.082, 0.128, -0.018, 0.018],
    ...[-0.082, 0.085].map((x) => [x - 0.033, x + 0.033, 0, 0.066, -0.072, 0.072])),
};

function make(K) {
  const blue = [], cream = [], steel = [], dark = [], skin = [], brown = [];
  blue.push(swept([[-0.14, 0.052, 0, 0.001], [-0.125, 0.052, 0, 0.012], [-0.08, 0.053, 0, 0.029], [-0.02, 0.053, 0, 0.034], [0.05, 0.052, 0, 0.031], [0.115, 0.05, 0, 0.0245], [0.135, 0.05, 0, 0.0225]], 60, 28, 1.05));
  steel.push(along(0.0238, 0.006, 0.137, 0.05, 0, 28)); dark.push(along(0.0195, 0.0062, 0.138, 0.05, 0, 28));
  for (let i = -2; i <= 2; i++) steel.push(block(0.139, 0.1425, 0.034, 0.066, i * 0.0068 - 0.0009, i * 0.0068 + 0.0009, 0.0005));
  steel.push(across(0.0045, 0.12, 0.085, 0.033, 0, 14), across(0.0045, 0.12, -0.082, 0.033, 0, 14));
  // the cockpit, a windscreen, the driver
  dark.push(bead(0.024, -0.035, 0.081, 0, [1.25, 0.3, 0.9])); brown.push(bead(0.018, -0.066, 0.086, 0, [0.5, 0.8, 1.1]));
  skin.push(bead(0.0145, -0.04, 0.108, 0)); brown.push(bead(0.0158, -0.0425, 0.1115, 0, [1, 1, 1.02])); dark.push(across(0.0105, 0.018, -0.0335, 0.1105, 0, 16));
  cream.push(bead(0.0175, -0.043, 0.09, 0, [1, 0.7, 1.1])); dark.push(...[-1, 1].map((s) => bead(0.0045, -0.0265, 0.111, s * 0.0062, [0.6, 1, 1], 12)));
  steel.push(rod(0.0014, [-0.002, 0.083, -0.02], [-0.006, 0.101, -0.014]), rod(0.0014, [-0.002, 0.083, 0.02], [-0.006, 0.101, 0.014]), rod(0.0014, [-0.006, 0.101, -0.014], [-0.006, 0.101, 0.014]));
  for (const s of [-1, 1]) {                        // exhaust pipes along the bonnet
    steel.push(rod(0.004, [0.055, 0.058, s * 0.041], [-0.1, 0.048, s * 0.041], 14));
    for (const x of [0.05, 0.03, 0.01]) steel.push(rod(0.0028, [x, 0.062, s * 0.029], [x - 0.006, 0.056, s * 0.041], 10));
  }
  for (const x of [0.045, 0.06, 0.075, 0.09]) dark.push(block(x, x + 0.006, 0.0796 - x * 0.03, 0.0812 - x * 0.03, -0.012, 0.012, 0.0005));
  cream.push(upright(0.0075, 0.004, 0.022, 0.0855, 0, 16));
  return painted(K, [['#1f56a3', blue], ['#f1ead8', cream], ['#b9bfc1', steel], ['#191c1e', dark], ['#e0ac82', skin], ['#7a4524', brown],
    ...wheels(0.033, 0.022, [-0.082, 0.085], 0.061, '#1b1c1d', '#c9281b')], { roughness: 0.25 });
}
