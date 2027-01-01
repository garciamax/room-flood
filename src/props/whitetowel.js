import { TOWEL, folded } from './bluetowel.js';

export default { ...TOWEL, make: (K) => folded(K, 0xe9ecf4) };
