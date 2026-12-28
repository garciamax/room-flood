// A captain's cap: a white top that is wider than the head, a black band with gold cord and badge, and a shiny peak.
// It looks along +z.
import * as THREE from 'three';
import { assemble, lathe, merge } from '../shapes.js';
import { bead, swept } from '../lean.js';
import { cut } from '../toys.js';

export default {
  mass: 0.2, rel: 0.2, make,
  parts: [[0, 0.018, -0.018, 0.115, 0.032, 0.115], [0, -0.028, -0.018, 0.09, 0.03, 0.095], [0, -0.04, 0.105, 0.075, 0.012, 0.032]],
};

function make(K) {
  const cloth = K.std({ color: 0xf1efe8, roughness: 0.9, side: THREE.DoubleSide }, { porous: 0.5 });
  const black = K.std({ color: 0x0f1115, roughness: 0.85, side: THREE.DoubleSide }, { porous: 0.4 });
  const patent = K.std({ color: 0x08090a, roughness: 0.15, side: THREE.DoubleSide }, { porous: 0 });
  const gold = K.std({ color: 0xe0ad3f, roughness: 0.3, metalness: 0.9 }, { porous: 0 });
  // Fuller and higher in front than behind.
  const lean = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.05) p.setY(i, p.getY(i) + 0.13 * p.getZ(i) * Math.min(1, (p.getY(i) - 0.05) / 0.03)); g.computeVertexNormals(); return g; };
  const top = lean(lathe([[0.0935, 0.046], [0.108, 0.056], [0.128, 0.075], [0.131, 0.081], [0.126, 0.087], [0.09, 0.094], [0.04, 0.097], [0.0005, 0.097]], 56));
  const band = lathe([[0.091, 0.002], [0.0945, 0.002], [0.0955, 0.024], [0.0945, 0.048], [0.091, 0.048], [0.09, 0.024], [0.091, 0.002]], 56);
  // the peak: a crescent that slopes down
  const peak = new THREE.RingGeometry(0.094, 0.15, 40, 5, Math.PI * 1.18, Math.PI * 0.64).rotateX(-Math.PI / 2), p = peak.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), a = Math.atan2(x, z) / 1.005, r = Math.hypot(x, z), out = (r - 0.094) / 0.056;
    const k = 0.094 + out * 0.056 * Math.max(0, 1 - a * a) ** 0.5; p.setXYZ(i, (x / r) * k, 0.012 - 0.55 * (k - 0.094) - 0.004 * out, (z / r) * k);
  }
  peak.computeVertexNormals();
  const cord = []; for (let i = 0; i <= 16; i++) { const a = -1.15 + (i / 16) * 2.3; cord.push([Math.sin(a) * 0.0985, 0.013, Math.cos(a) * 0.0985, 0.0035]); }
  const metal = [swept(cord, 64, 10), ...[-1, 1].map((s) => bead(0.007, s * Math.sin(1.15) * 0.0985, 0.013, Math.cos(1.15) * 0.0985))];
  // the badge: a small anchor in a wreath
  const z = 0.0975, wreath = [];
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const a = -1.4 + i * 0.36; wreath.push(bead(0.0042, s * Math.cos(a) * 0.017, 0.038 + Math.sin(a) * 0.017, z, [0.8, 1.2, 0.6], 8)); }
  metal.push(...wreath, cut([[-0.0016, 0.027], [0.0016, 0.027], [0.0016, 0.048], [-0.0016, 0.048]], z - 0.002, z + 0.003, 0));
  metal.push(new THREE.TorusGeometry(0.0085, 0.0015, 6, 16, Math.PI).rotateZ(Math.PI).translate(0, 0.0355, z + 0.001), new THREE.BoxGeometry(0.011, 0.0022, 0.003).translate(0, 0.045, z + 0.001));
  const g = assemble([black, band], [patent, peak], [gold, ...metal]); merge([top], cloth, g); return g;
}
