// A shopping basket of red plastic, 44 cm wide, with its two handles folded out.
import * as THREE from 'three';
import { painted } from '../shapes.js';
import { block, swept } from '../lean.js';
import { parts } from '../toys.js';

const X = 0.22, Z = 0.15, H = 0.21, IN = 0.03, MID = [0, 0.108, 0];   // IN: how much narrower it is at the bottom
export default {
  mass: 0.7, rel: 0.75, low: 0.3, make,
  parts: parts(MID, [-X + IN, X - IN, 0, 0.012, -Z + IN, Z - IN],
    ...[-1, 1].flatMap((s) => [[s * (X - 0.012) - 0.012, s * (X - 0.012) + 0.012, 0.005, H, -Z, Z], [-X, X, 0.005, H, s * (Z - 0.012) - 0.012, s * (Z - 0.012) + 0.012]])),
};

function make(K) {
  const red = [block(-X + IN, X - IN, 0, 0.005, -Z + IN, Z - IN, 0.002)], dark = [], at = (y) => IN * (1 - y / H);
  const hoop = (y0, y1, t) => { const x = X - at(y1), z = Z - at(y1); for (const s of [-1, 1]) red.push(block(s * x - t, s * x + t, y0, y1, -z, z, 0.0015), block(-x, x, y0, y1, s * z - t, s * z + t, 0.0015)); };
  hoop(0, 0.022, 0.002); hoop(0.075, 0.085, 0.002); hoop(0.14, 0.15, 0.002); hoop(H - 0.026, H, 0.0035);
  const bar = (x0, z0, x1, z1, turn) => {          // a slat that leans outwards
    const g = new THREE.BoxGeometry(turn ? 0.0032 : 0.011, Math.hypot(H - 0.01, IN), turn ? 0.011 : 0.0032), q = new THREE.Quaternion();
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x1 - x0, H - 0.01, z1 - z0).normalize());
    red.push(g.applyQuaternion(q).translate((x0 + x1) / 2, H / 2, (z0 + z1) / 2));
  };
  for (const s of [-1, 1]) {
    for (let i = -8; i <= 8; i++) bar(i * 0.0225, s * (Z - IN), i * 0.0252, s * Z, false);
    for (let i = -5; i <= 5; i++) bar(s * (X - IN), i * 0.022, s * X, i * 0.0262, true);
    dark.push(swept([[-0.09, H - 0.008, s * (Z + 0.001), 0.0045], [-0.088, H - 0.006, s * (Z - 0.028), 0.0045], [-0.07, H - 0.002, s * (Z - 0.075), 0.0045], [0, H + 0.001, s * (Z - 0.083), 0.0055], [0.07, H - 0.002, s * (Z - 0.075), 0.0045], [0.088, H - 0.006, s * (Z - 0.028), 0.0045], [0.09, H - 0.008, s * (Z + 0.001), 0.0045]], 48, 12));
  }
  return painted(K, [['#cf2a1e', red], ['#22272a', dark]], { roughness: 0.4 }, { porous: 0.02 });
}
