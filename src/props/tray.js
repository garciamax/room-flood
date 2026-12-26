// A letter tray of painted wood with a stack of papers in it.
import * as THREE from 'three';
import { painted, random } from '../shapes.js';
import { block } from '../toys.js';

const X = 0.13, Z = 0.175, H = 0.075, T = 0.009;
export default { mass: 1.3, rel: 0.45, make };

function make(K) {
  const rnd = random(33), sheets = [];
  for (let i = 0; i < 9; i++) {
    const g = new THREE.BoxGeometry(0.205, 0.0022, 0.285).rotateY(rnd(-0.05, 0.05));
    sheets.push(g.translate(rnd(-0.008, 0.008), T + 0.002 + i * 0.0042, rnd(-0.012, 0.012)));
  }
  return painted(K, [
    ['#d9cfb4', block(-X, X, 0, T, -Z, Z, 0.002), block(-X, -X + T, 0, H, -Z, Z, 0.002), block(X - T, X, 0, H, -Z, Z, 0.002),
      block(-X, X, 0, H, -Z, -Z + T, 0.002), block(-X, -0.045, 0, H, Z - T, Z, 0.002), block(0.045, X, 0, H, Z - T, Z, 0.002), block(-0.05, 0.05, 0, 0.03, Z - T, Z, 0.002)],
    ['#efe6cd', ...sheets.filter((_, i) => i % 3)], ['#d8c79c', ...sheets.filter((_, i) => i % 3 === 0)],
  ], { roughness: 0.7 }, { porous: 0.4 });
}
