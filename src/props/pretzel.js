// A soft pretzel with coarse salt.
import * as THREE from 'three';
import { painted, random } from '../shapes.js';
import { swept } from '../toys.js';

export default { mass: 0.11, rel: 0.35, make };

// One half from the middle of the belly to the tip of its arm: [x, y, z, radius]. The other half is its mirror.
const HALF = [[0.03, 0, 0.064, 0.0145], [0.058, 0, 0.046, 0.0135], [0.077, 0, 0.012, 0.0115], [0.07, 0, -0.025, 0.0105], [0.044, 0.001, -0.043, 0.01], [0.018, 0.003, -0.03, 0.0095],
  [-0.001, 0.0065, -0.011, 0.009], [-0.0095, 0, 0.001, 0.009], [0, -0.0055, 0.013, 0.009], [0.016, 0.001, 0.029, 0.0085], [0.031, 0.008, 0.047, 0.008], [0.04, 0.011, 0.06, 0.006], [0.043, 0.0105, 0.065, 0.001]];
const flip = ([x, y, z, r], i) => [-x, i > 4 && i < 9 ? -y : y, z, r];

function make(K) {
  const line = [...HALF.map(flip).reverse(), [0, 0, 0.069, 0.0148], ...HALF], dough = swept(line, 150, 14), p = dough.attributes.position;
  const rnd = random(511), salt = [], crack = [], low = Math.min(...Array.from({ length: p.count }, (_, i) => p.getY(i)));
  for (let i = 0; i < 46; i++) {
    const k = rnd(-1, 1), at = line[Math.round((k * 0.36 + 0.5) * (line.length - 1))], next = line[Math.min(line.length - 1, line.indexOf(at) + 1)], t = rnd();
    const [x, y, z, r] = at.map((v, j) => v + (next[j] - v) * t), a = rnd(-0.7, 0.7);
    salt.push(new THREE.BoxGeometry(rnd(0.0018, 0.0034), 0.0022, rnd(0.0016, 0.003)).rotateY(rnd(0, 3)).translate(x + Math.sin(a) * r * 0.6, y + Math.cos(a) * r * 0.99, z + Math.sin(a) * r * 0.6));
  }
  crack.push(swept([[-0.036, 0.0095, 0.066, 0.001], [-0.018, 0.0125, 0.0715, 0.0045], [0, 0.0135, 0.0735, 0.0052], [0.018, 0.0125, 0.0715, 0.0045], [0.036, 0.0095, 0.066, 0.001]], 24, 10));
  const g = painted(K, [['#8a4515', dough], ['#e3bd80', crack], ['#fbf8ef', salt]], { roughness: 0.42 }, { porous: 0.4 });
  g.children[0].geometry.translate(0, -low, 0); return g;
}
