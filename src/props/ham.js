// A dry-cured leg of pork, seventy centimetres of it with the trotter on, and the cord it hangs by.
import * as THREE from 'three';
import { merge } from '../shapes.js';
import { ringed, swept, upright } from '../lean.js';
import { shade } from '../meat.js';
import { noise } from '../rock.js';

export default {
  mass: 8.2, rel: 1.15, make, loop: [0, 0.365, 0],
  parts: [[0, -0.21, 0, 0.115, 0.17, 0.075], [0, 0.02, 0, 0.07, 0.06, 0.055], [0, 0.17, 0, 0.033, 0.09, 0.033]],
};

const RIND = new THREE.Color('#a4602a'), DARK = new THREE.Color('#6b3315'), FAT = new THREE.Color('#dcb06c');
const LEAN = new THREE.Color('#5c1a16'), HOOF = new THREE.Color('#231a14');

function make(K) {
  const leg = swept([
    [0, 0.355, 0, 0.004], [0, 0.35, 0, 0.022], [0.004, 0.318, 0, 0.026], [0.004, 0.285, 0, 0.024], [0, 0.2, 0, 0.03], [-0.006, 0.12, 0, 0.041],
    [-0.006, 0.05, 0, 0.066], [0, -0.05, 0, 0.104], [0, -0.16, 0, 0.128], [0, -0.26, 0, 0.114], [0, -0.33, 0, 0.066], [0, -0.352, 0, 0.004],
  ], 110, 40, 0.68);
  const meat = shade(leg, (c, x, y, z) => {
    const n = noise(x * 16 + 3, y * 9, z * 16) * 0.6 + noise(x * 60, y * 40, z * 60) * 0.4;
    c.copy(RIND).lerp(DARK, THREE.MathUtils.smoothstep(n, 0.42, 0.75));
    // the side it was cut from: lean meat with a rim of yellow fat
    const cut = z - 0.034 - 0.012 * n - Math.max(0, y + 0.08) * 0.5;
    if (cut > -0.008) c.lerp(FAT, THREE.MathUtils.smoothstep(cut, -0.008, 0.002));
    if (cut > 0.012) c.lerp(LEAN, THREE.MathUtils.smoothstep(cut + (n - 0.5) * 0.016, 0.012, 0.02));
    if (y > 0.296) c.lerp(HOOF, THREE.MathUtils.smoothstep(y, 0.296, 0.306));
  });
  const g = new THREE.Group(); merge([meat], K.std({ vertexColors: true, roughness: 0.48 }, { porous: 0.15 }), g);
  const cord = [ringed(0.0265, 0.0035).rotateX(Math.PI / 2).translate(0.002, 0.268, 0), ringed(0.0265, 0.0035).rotateX(Math.PI / 2 + 0.12).translate(0.002, 0.26, 0)];
  for (const s of [-1, 1]) cord.push(swept([[s * 0.026, 0.264, 0, 0.003], [s * 0.031, 0.31, 0, 0.003], [s * 0.026, 0.36, 0, 0.003], [s * 0.011, 0.383, 0, 0.003], [0, 0.387, 0, 0.003]], 20, 8));
  cord.push(upright(0.006, 0.014, 0.027, 0.264, 0)); merge(cord, K.std({ color: 0xc9b184, roughness: 0.95 }, { porous: 0.5 }), g);
  return g;
}
