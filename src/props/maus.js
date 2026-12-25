// A die-cast Panzer VIII Maus, one twenty-fourth of the real one, 42 cm long with its gun.
// It is a thin metal shell that fills with water, so it sinks. The real one crossed rivers on the bottom.
import { GUN, toyMaus } from '../tank.js';
import { parts } from '../toys.js';

const S = 24, MID = [0.475, 1.872, 0];             // the middle of its bounds, in metres of the real tank
export default {
  mass: 2.6, rel: 2.4, low: 0.5, make: (K) => toyMaus(K, S),
  parts: parts(MID,
    [-4.2, 4.1, 0, 0.98, -1.855, 1.855], [-4.4, 4.4, 0.98, 1.5, -1.855, 1.855],
    [-4.05, 3.3, 1.5, 2.37, -1.78, 1.78], [-3.9, 0.4, 2.37, 3.1, -1.4, 1.4],
    [-3.5, 0.1, 3.1, 3.66, -1.05, 1.05], [0.3, GUN.end, 2.88, 3.2, -0.26, 0.06],
  ).map((r) => r.map((v) => v / S)),
};
