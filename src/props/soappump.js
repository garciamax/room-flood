// Pink liquid soap in a bottle with a pump.
import { painted } from '../shapes.js';
import { block, rod, upright } from '../lean.js';

export default {
  mass: 0.35, rel: 0.85, low: 0.3, make,
  parts: [[0, -0.03, 0, 0.034, 0.06, 0.026], [0, 0.06, 0, 0.012, 0.03, 0.012]],
};

function make(K) {
  return painted(K, [
    ['#ff5f86', block(-0.034, 0.034, 0, 0.115, -0.026, 0.026, 0.012)],
    ['#ffd7e0', block(-0.024, 0.024, 0.03, 0.085, 0.0245, 0.0268, 0.001), upright(0.013, 0.014, 0, 0.12, 0, 24)],
    ['#d9dde4', upright(0.005, 0.035, 0, 0.142, 0, 12), upright(0.011, 0.012, 0, 0.163, 0, 20), rod(0.0045, [0, 0.165, 0], [0, 0.161, 0.042], 10)],
  ], { roughness: 0.2 });
}
