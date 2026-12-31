// An orange traffic cone 50 cm high with two white bands, on a square rubber foot of 30 cm.
import * as THREE from 'three';
import { merge } from '../shapes.js';
import { block, upright } from '../lean.js';
import { parts } from '../toys.js';
import { shade } from '../meat.js';
import { noise } from '../rock.js';

const MID = [0, 0.25, 0], ORANGE = new THREE.Color('#e8581c'), WHITE = new THREE.Color('#e9e6dd'), WORN = new THREE.Color('#8a7a66');
export default {
  mass: 1.9, rel: 0.45, low: 0.6, make,
  parts: parts(MID, [-0.15, 0.15, 0, 0.012, -0.15, 0.15], [-0.105, 0.105, 0.012, 0.05, -0.105, 0.105],
    [-0.12, 0.12, 0.05, 0.18, -0.12, 0.12], [-0.09, 0.09, 0.18, 0.33, -0.09, 0.09], [-0.05, 0.05, 0.33, 0.5, -0.05, 0.05]),
};

// A slab whose top is smaller than its bottom: the sloping foot the cone stands on.
const plinth = (x1, y0, y1) => {
  const g = new THREE.BoxGeometry(2, 1, 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setX(i, p.getX(i) * 0.7).setZ(i, p.getZ(i) * 0.7);
  const t = g.toNonIndexed().scale(x1, y1 - y0, x1).translate(0, (y0 + y1) / 2, 0);
  t.computeVertexNormals(); return t;
};

// The cone in five sections, so the bands have crisp edges. y is from 0.05 to 0.5, where its radius goes to 0.028.
const BANDS = [[0.05, 0.17], [0.17, 0.25], [0.25, 0.33], [0.33, 0.39], [0.39, 0.5]];
const radius = (y) => 0.105 - ((0.105 - 0.028) * (y - 0.05)) / 0.45;
function make(K) {
  // the bands are scuffed where they are low, and the cone is dirty near the foot
  const cone = BANDS.map(([y0, y1], i) => shade(upright(radius(y0), y1 - y0, 0, (y0 + y1) / 2, 0, 32, radius(y1)), (c, x, y, z) => {
    const n = noise(x * 40, y * 40, z * 40), low = 1 - THREE.MathUtils.smoothstep(y, 0.05, 0.3);
    c.copy(i % 2 ? WHITE : ORANGE).lerp(WORN, (i % 2 ? 0.35 : 0.12) * n * low);
  }));
  const foot = [block(-0.15, 0.15, 0, 0.012, -0.15, 0.15, 0.006), plinth(0.15, 0.012, 0.05)];
  const g = new THREE.Group();
  merge(cone, K.std({ vertexColors: true, roughness: 0.5 }, { porous: 0.05 }), g);
  merge(foot, K.std({ color: 0x1e1e1d, roughness: 0.9 }, { porous: 0.1 }), g);
  return g;
}
