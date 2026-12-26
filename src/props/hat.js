// A felt hat with a wide brim, turned up at the sides, and a crease in the crown.
import * as THREE from 'three';
import { lathe, merge } from '../shapes.js';

const H = 0.135;
export default {
  mass: 0.17, rel: 0.22, make,
  parts: [[0, -0.05, 0, 0.13, 0.018, 0.16], [0, 0.01, 0, 0.075, 0.055, 0.09]],
};

// From above everything is round; bend() makes it long, curls the brim and pinches the crown.
const bend = (g) => {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const r = Math.hypot(x, z), a = Math.atan2(x, z), out = Math.max(0, r - 0.09) / 0.09;
    y += 0.05 * out ** 1.6 * Math.sin(a) ** 2 - 0.012 * out * Math.cos(a) ** 2;
    const top = Math.max(0, (y - 0.06) / 0.075) * (r < 0.095 ? 1 : 0);
    y -= 0.03 * top * Math.exp(-((x / 0.024) ** 2)) * (1 - (z / 0.12) ** 2);
    x *= 1 - 0.16 * top * Math.max(0, z / 0.09); z *= 1.17;
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals(); return g;
};
const FELT = [[0.001, 0.126], [0.04, 0.127], [0.066, 0.12], [0.078, 0.104], [0.083, 0.07], [0.088, 0.02], [0.094, 0.006], [0.12, 0.002], [0.15, 0.001], [0.178, 0.002],
  [0.18, 0.0035], [0.178, 0.005], [0.15, 0.0045], [0.12, 0.006], [0.098, 0.01], [0.092, 0.024], [0.087, 0.07], [0.082, 0.107], [0.068, 0.124], [0.04, 0.132], [0.001, 0.131]];

function make(K) {
  const felt = K.std({ color: 0x6b4a2c, roughness: 0.95, side: THREE.DoubleSide }, { porous: 0.5 });
  const band = K.std({ color: 0x1d1611, roughness: 0.6 }, { porous: 0.2 }), g = new THREE.Group();
  merge([bend(lathe(FELT, 64))], felt, g);
  merge([bend(lathe([[0.0925, 0.02], [0.0945, 0.021], [0.0925, 0.044], [0.0905, 0.044], [0.0925, 0.02]], 64))], band, g);
  return g;
}
