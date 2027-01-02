// A sack of ship's biscuit meal, tied at the neck. It stands 72 cm tall and sags a little.
import * as THREE from 'three';
import { merge } from '../shapes.js';
import { ringed, swept } from '../lean.js';
import { noise } from '../rock.js';

const MID = 0.36;
export default {
  mass: 30, rel: 1.15, low: 0.3, make,
  parts: [[0, 0.17 - MID, 0, 0.2, 0.17, 0.15], [0, 0.45 - MID, 0, 0.15, 0.12, 0.11], [0, 0.63 - MID, 0, 0.05, 0.08, 0.05]],
};

async function make(K) {
  const cloth = await K.surf('hessian_230', { color: 0xa8875c, side: THREE.DoubleSide }, { porous: 0.6 }), g = new THREE.Group();
  const body = swept([
    [0, 0, 0, 0.002], [0, 0.003, 0, 0.14], [0, 0.04, 0, 0.205], [0, 0.16, 0, 0.222], [0.005, 0.3, 0, 0.205], [0.012, 0.43, 0, 0.17],
    [0.016, 0.53, 0, 0.115], [0.016, 0.585, 0, 0.042], [0.014, 0.61, 0, 0.036], [0.01, 0.66, 0, 0.068], [0.004, 0.72, 0, 0.088],
  ], 120, 48, 0.76), p = body.attributes.position, uv = body.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), up = Math.min(1, y / 0.06);
    const lump = (noise(x * 9 + 4, y * 8, z * 9) - 0.5) * 0.12 * up;
    const pleat = Math.max(0, y - 0.44) * 0.34 * Math.sin(a * 11 + y * 6);
    const k = 1 + lump + pleat; p.setXYZ(i, x * k, y, z * k);
    uv.setXY(i, a * 0.5, y * 2.4);
  }
  body.computeVertexNormals(); merge([body], cloth, g);
  const cord = [0, 0.011, 0.022].map((d) => ringed(0.041, 0.006).rotateX(Math.PI / 2).scale(1, 1, 0.8).translate(0.015, 0.587 + d, 0));
  merge(cord, K.std({ color: 0xcdb88a, roughness: 0.95 }, { porous: 0.5 }), g); return g;
}
