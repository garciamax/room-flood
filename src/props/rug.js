// A carpet rolled up and tied with two cords. It stands on end, 90 cm tall.
import * as THREE from 'three';
import { merge } from '../shapes.js';
import { ringed } from '../lean.js';

const H = 0.45, R = 0.165, TURNS = 4.5, THICK = 0.0125, CORE = 0.03;
export default { mass: 11, rel: 0.55, shape: 'cylinder', make };

async function make(K) {
  const wool = await K.surf('hessian_230', { color: 0x6b4a44 }, { porous: 0.6 }), g = new THREE.Group();
  const spiral = (out) => Array.from({ length: 145 }, (_, i) => {
    const t = i / 144, a = t * TURNS * Math.PI * 2, r = CORE + (R - CORE) * t + out + 0.0016 * Math.sin(a * 2.7);
    return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
  });
  const shape = new THREE.Shape([...spiral(THICK), ...spiral(-THICK * 0.1).reverse()]);
  const roll = new THREE.ExtrudeGeometry(shape, { depth: H * 2, bevelEnabled: false, steps: 1 });
  const uv = roll.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.4, uv.getY(i) * 2.4);
  merge([roll.rotateX(-Math.PI / 2).translate(0, -H, 0)], wool, g);
  const cord = K.std({ color: 0xa98b5a, roughness: 0.95 }, { porous: 0.5 }), ties = [];
  for (const y of [-0.24, 0.24]) for (const d of [-0.007, 0.007]) {
    ties.push(ringed(R + 0.008, 0.006).rotateX(Math.PI / 2).translate(0, y + d, 0));
  }
  merge(ties, cord, g); return g;
}
