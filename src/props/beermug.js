// Half a litre in a thick glass mug, with a head on it. Tipped over or sunk it is empty, until the room is reset.
import * as THREE from 'three';
import { lathe, merge } from '../shapes.js';
import { swept } from '../lean.js';

const H = 0.145, R = 0.046, FACES = 10;
export default {
  mass: 1.1, rel: 2.1, low: 0.2, make, moved,
  parts: [[-0.021, -0.005, 0, 0.046, 0.074, 0.046], [0.052, -0.005, 0, 0.012, 0.045, 0.009]],
};

function moved(b) {
  b.beer ??= b.mesh.getObjectsByProperty('name', 'beer');
  if (!b.beer.length) return;
  const { x, z } = b.quat, up = 1 - 2 * (x * x + z * z), [a, , c] = b.home.pos;
  if (up < 0.4 || b.wet > 0.9) b.spilt = true;
  else if (b.spilt && up > 0.995 && !b.wet && Math.hypot(b.pos.x - a, b.pos.z - c) < 1e-3) b.spilt = false;
  for (const m of b.beer) m.visible = !b.spilt;
}

// The sides are pressed into broad flutes between the foot and the lip.
const fluted = (g) => {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < R - 0.004) continue;
    const k = Math.min(1, Math.max(0, (y - 0.012) / 0.01)) * Math.min(1, Math.max(0, (0.112 - y) / 0.012));
    const s = 1 - (0.0024 * k * (0.5 - 0.5 * Math.abs(Math.sin(Math.atan2(z, x) * FACES / 2)) * 2 + 0.5)) / r;
    p.setX(i, x * s); p.setZ(i, z * s);
  }
  g.computeVertexNormals(); return g;
};

function make(K) {
  const glass = K.std({ color: 0xdfe9e6, roughness: 0.04, transparent: true, opacity: 0.13, depthWrite: false }, { porous: 0 });
  const beer = K.std({ color: 0xc97f08, roughness: 0.12, emissive: 0xa85600, emissiveIntensity: 0.3 }, { porous: 0 });
  const head = K.std({ color: 0xfff3d6, roughness: 0.9 }, { porous: 0 }), g = new THREE.Group();
  const drink = [lathe([[0.001, 0.014], [0.036, 0.014], [0.0395, 0.02], [0.0405, 0.114], [0.001, 0.114]], 36)];
  const foam = lathe([[0.001, 0.1135], [0.0408, 0.1135], [0.0412, 0.141], [0.0435, 0.146], [0.0425, 0.152], [0.033, 0.158], [0.016, 0.1605], [0.001, 0.161]], 36);
  for (let i = 0, p = foam.attributes.position; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); if (p.getY(i) > 0.143) p.setY(i, p.getY(i) + 0.0016 * Math.sin(x * 190) * Math.cos(z * 170));
  }
  foam.computeVertexNormals();
  const mug = [fluted(lathe([[0.001, 0], [R - 0.004, 0], [R, 0.004], [R, 0.12], [R - 0.002, 0.128], [R - 0.002, H - 0.002], [R - 0.0035, H], [R - 0.005, H - 0.002], [0.0418, 0.12], [0.0408, 0.018], [0.036, 0.013], [0.001, 0.013]], 60))];
  mug.push(swept([[R - 0.004, 0.121, 0, 0.007], [0.066, 0.12, 0, 0.0068], [0.084, 0.1, 0, 0.0062], [0.085, 0.066, 0, 0.0062], [0.07, 0.036, 0, 0.0065], [R - 0.004, 0.028, 0, 0.007]], 40, 14));
  merge(drink, beer, g).name = 'beer'; merge([foam], head, g).name = 'beer';
  const m = merge(mug, glass, g); m.castShadow = false; m.renderOrder = 1; return g;
}
