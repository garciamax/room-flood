// A steel waste container of 1100 litres to EN 840, on four swivel castors of 20 cm: 1.37 m over the
// trunnions, 1.07 m deep and 1.35 m high, with two closed lids. Dark green paint, rusty near the ground.
import * as THREE from 'three';
import { merge } from '../shapes.js';
import { across, along, block, rod, upright } from '../lean.js';
import { cut, parts, tyre, hub } from '../toys.js';
import { shade } from '../meat.js';
import { noise } from '../rock.js';

const D0 = -0.5, D1 = 0.556, H = 1.35, Y0 = 0.22, RIM = 1.295, LEVELS = [Y0, 0.9, H];   // front, push bar, top, body bottom
const MID = [0, H / 2, (D0 + D1) / 2];
const RUN = RIM - Y0, aZ = Math.atan2(0.1, RUN), aX = Math.atan2(0.14, RUN); // how much the sides lean in
const wallZ = (y) => 0.39 + ((y - Y0) * 0.1) / RUN, wallX = (y) => 0.55 + ((y - Y0) * 0.14) / RUN;
export default {
  mass: 120, rel: 0.16, low: 0.5, make,
  // It collides as a cross of five boxes and four castors. The middle is cut at LEVELS, which keeps its samples
  // small: with one box it bobs in calm water, and a quarter of it launches out again.
  parts: parts(MID, ...LEVELS.slice(0, -1).map((y, i) => [-0.325, 0.325, y, LEVELS[i + 1], -0.25, 0.25]),
    [-0.65, -0.325, Y0, H, -0.5, 0.5], [0.325, 0.65, Y0, H, -0.5, 0.5], [-0.325, 0.325, Y0, H, 0.25, 0.5], [-0.325, 0.325, Y0, H, -0.5, -0.25],
    ...[-0.5, 0.5].flatMap((x) => [-0.35, 0.35].map((z) => [x - 0.07, x + 0.07, 0, Y0, z - 0.07, z + 0.07]))),
};

const GREEN = new THREE.Color('#1c3826'), PALE = new THREE.Color('#3b5240'), RUST = new THREE.Color('#4a2513');
const DIRT = new THREE.Color('#2b2721');
// Faded paint with chips of rust, and rust and dirt close to the ground.
const worn = (g) => shade(g, (c, x, y, z) => {
  const n = noise(x * 6 + 3, y * 6, z * 6) * 0.6 + noise(x * 30, y * 30, z * 30) * 0.4;
  const low = 1 - THREE.MathUtils.smoothstep(y + (n - 0.5) * 0.45, Y0, Y0 + 0.2), chip = THREE.MathUtils.smoothstep(n, 0.64, 0.8);
  c.copy(GREEN).lerp(PALE, THREE.MathUtils.smoothstep(n, 0.4, 0.8) * 0.5);
  c.lerp(RUST, Math.min(1, chip * 0.8 + low * 0.9)).lerp(DIRT, low * 0.4);
});

// A tub whose bottom is smaller than its top: x and z half sizes at the bottom and the top. A grid of
// vertices, so the colour at each height is its own and not stretched from the bottom to the top.
const tub = (x0, z0, x1, z1, y0, y1) => {
  const g = new THREE.BoxGeometry(2, 1, 2, 22, 18, 18), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) + 0.5, k = (a, b) => a / b + (1 - a / b) * t;
    p.setX(i, p.getX(i) * k(x0, x1)); p.setZ(i, p.getZ(i) * k(z0, z1));
  }
  const t = g.toNonIndexed().scale(x1, y1 - y0, z1).translate(0, (y0 + y1) / 2, 0);
  t.computeVertexNormals(); return t;
};

// A lid half, from the ridge at the middle to the hinge at the side s.
const lid = (s) => {
  const top = [[0, 1.335], [0.5, 1.335], [0.5, 1.339], [0.3, 1.35], [0.02, 1.348], [0, 1.342]];
  return cut(top, -0.655, 0.655, 0.004).rotateY(s > 0 ? -Math.PI / 2 : Math.PI / 2);
};

// A swivel castor: plate, fork and a wheel of 20 cm, turned by turn about its pin.
function castor(rubber, zinc, x, z, turn) {
  const fork = [
    block(-0.05, 0.05, 0.21, 0.22, -0.05, 0.05, 0.003), upright(0.035, 0.025, 0, 0.1975, 0, 16),
    block(-0.025, 0.075, 0.163, 0.175, -0.04, 0.04, 0.003),
    block(0.015, 0.045, 0.08, 0.17, -0.04, -0.026, 0.002), block(0.015, 0.045, 0.08, 0.17, 0.026, 0.04, 0.002),
    across(0.011, 0.09, 0.03, 0.1, 0, 12),
  ];
  const metal = [...fork, ...hub(0.1, 0.05, 0.03, 0.1, 0, 1)], wheel = [...tyre(0.1, 0.05, 0.03, 0.1, 0)];
  for (const g of [...metal, ...wheel]) g.rotateY(turn).translate(x, 0, z);
  zinc.push(...metal); rubber.push(...wheel);
}

function make(K) {
  const steel = [], zinc = [], rubber = [];
  steel.push(tub(0.55, 0.39, 0.62, 0.49, Y0, RIM), block(-0.65, 0.65, RIM, 1.335, -0.5, 0.5, 0.006), lid(1), lid(-1));
  // ribs pressed into the sides, following their lean
  for (const y of [0.45, 0.72, 0.99]) {
    steel.push(block(-0.52, 0.52, -0.018, 0.018, -0.008, 0.012, 0.003).rotateX(-aZ).translate(0, y, wallZ(y) + 0.002));
    steel.push(block(-0.52, 0.52, -0.018, 0.018, -0.012, 0.008, 0.003).rotateX(aZ).translate(0, y, -(wallZ(y) + 0.002)));
    steel.push(block(-0.008, 0.012, -0.018, 0.018, -0.36, 0.36, 0.003).rotateZ(aX).translate(wallX(y) + 0.002, y, 0));
    steel.push(block(-0.012, 0.008, -0.018, 0.018, -0.36, 0.36, 0.003).rotateZ(-aX).translate(-(wallX(y) + 0.002), y, 0));
  }
  // trunnions on the short sides, and the push bar on the back
  for (const s of [-1, 1]) {
    steel.push(along(0.02, 0.095, s * 0.6375, 1.1, 0, 16), block(s * 0.598, s * 0.612, 1.06, 1.14, -0.055, 0.055, 0.004));
    steel.push(rod(0.012, [s * 0.58, 1.14, 0.54], [s * 0.55, 1.14, 0.465], 10));
  }
  steel.push(along(0.016, 1.2, 0, 1.14, 0.54, 16));
  // the base frame, and the castors under it
  zinc.push(block(-0.56, 0.56, 0.2, 0.235, -0.4, 0.4, 0.005));
  [[0.5, 0.35, 0.4], [0.5, -0.35, -0.7], [-0.5, 0.35, 2.5], [-0.5, -0.35, 1.2]].forEach(([x, z, t]) => castor(rubber, zinc, x, z, t));

  const g = new THREE.Group();
  merge(steel.map(worn), K.std({ vertexColors: true, roughness: 0.6, metalness: 0.1 }, { porous: 0.05 }), g);
  merge(zinc, K.std({ color: 0x7d8588, roughness: 0.45, metalness: 0.75 }, { porous: 0 }), g);
  merge(rubber, K.std({ color: 0x1a1a19, roughness: 0.9 }, { porous: 0.1 }), g);
  return g;
}
