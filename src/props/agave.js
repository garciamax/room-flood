// A small agave in a square stone pot.
import * as THREE from 'three';
import { painted, random } from '../shapes.js';
import { block } from '../lean.js';

export default {
  mass: 1.3, rel: 0.85, low: 0.6, make,
  parts: [[0, -0.05, 0, 0.055, 0.055, 0.055], [0, 0.05, 0, 0.05, 0.05, 0.05]],
};

// A leaf: a narrow pyramid with a fold, bent outwards.
function leaf(l, w, lean, turn) {
  const g = new THREE.ConeGeometry(w, l, 6, 6).scale(1, 1, 0.35).translate(0, l / 2, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = p.getY(i) / l; p.setZ(i, p.getZ(i) + k * k * l * 0.3); }
  g.computeVertexNormals(); return g.rotateX(lean).rotateY(turn).translate(0, 0.1, 0);
}

function make(K) {
  const rnd = random(907), outer = [], inner = [];
  for (let i = 0; i < 26; i++) {
    const k = i / 25, g = leaf(rnd(0.085, 0.105), 0.0105, 0.95 - k * 0.85, i * 2.39996);
    (i < 15 ? outer : inner).push(g);
  }
  return painted(K, [
    ['#8c96ac', block(-0.055, 0.055, 0, 0.1, -0.055, 0.055, 0.005)], ['#3a2c22', block(-0.046, 0.046, 0.09, 0.1025, -0.046, 0.046, 0.001)],
    ['#2c7d6a', outer], ['#4aa887', inner],
  ], { roughness: 0.55 }, { porous: 0.2 });
}
