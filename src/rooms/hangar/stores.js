// What stands along the wall under the window: the workbench, and a rack of shells for the big gun.
import * as THREE from 'three';
import { lathe, merge } from '../../shapes.js';
import { rod } from '../../toys.js';

export async function addBench(scene, K, [x0, x1, z0, z1, top]) {
  const { box, mats, std } = K, wood = await K.surf('brown_planks_09', { color: 0x9d8b76 }, { porous: 0.5 });
  const green = std({ color: 0x4b5a45, roughness: 0.6, metalness: 0.2 }, { porous: 0.1 });
  box(x0, x1, top - 0.07, top, z0, z1, wood, 0.6); box(x0 + 0.06, x1 - 0.06, 0.18, 0.21, z0 + 0.04, z1 - 0.06, wood, 0.6);
  for (const x of [x0 + 0.05, x1 - 0.13]) for (const z of [z0 + 0.03, z1 - 0.11]) box(x, x + 0.08, 0, top - 0.07, z, z + 0.08, green);
  box(x0 + 0.05, x1 - 0.05, top - 0.17, top - 0.07, z1 - 0.07, z1 - 0.04, green);
  // two drawers and a vice
  for (const x of [x0 + 0.35, x0 + 1.05]) {
    box(x, x + 0.55, top - 0.24, top - 0.075, z1 - 0.045, z1 - 0.015, green); box(x + 0.22, x + 0.33, top - 0.165, top - 0.15, z1 - 0.015, z1 + 0.012, mats.steel);
  }
  const v = x1 - 0.35, list = [], bar = (a, b, c, d, e, f) => list.push(new THREE.BoxGeometry(b - a, d - c, f - e).translate((a + b) / 2, (c + d) / 2, (e + f) / 2));
  bar(v - 0.09, v + 0.09, top, top + 0.04, z1 - 0.3, z1 - 0.08); bar(v - 0.05, v + 0.05, top + 0.04, top + 0.12, z1 - 0.26, z1 - 0.1);
  bar(v - 0.085, v + 0.085, top + 0.1, top + 0.17, z1 - 0.17, z1 - 0.12); bar(v - 0.085, v + 0.085, top + 0.1, top + 0.17, z1 - 0.09, z1 - 0.04);
  list.push(rod(0.014, [v, top + 0.09, z1 - 0.1], [v, top + 0.09, z1 + 0.08], 12), rod(0.007, [v - 0.1, top + 0.09, z1 + 0.07], [v + 0.1, top + 0.09, z1 + 0.07], 8));
  merge(list, std({ color: 0x2f4653, roughness: 0.4, metalness: 0.5 }, { porous: 0 }), scene);
}

// Cases and shots for the 128 mm gun, standing in two rows between wooden rails.
export async function addShells(scene, K, [x0, x1, z0, z1, top]) {
  const { box, mats, std } = K, wood = await K.surf('rough_wood', { color: 0xa39c92 }, { porous: 0.6 }), brass = [], shot = [], band = [], n = K.LITE ? 20 : 32;
  box(x0, x1, 0, 0.1, z0, z1, wood, 0.8);
  for (const x of [x0, (x0 + x1) / 2 - 0.035, x1 - 0.07]) for (const z of [z0, z1 - 0.07]) box(x, x + 0.07, 0.1, top - 0.35, z, z + 0.07, wood, 0.8);
  for (const z of [z0, z1 - 0.04]) for (const y of [0.3, 0.6]) box(x0, x1, y, y + 0.09, z, z + 0.03, wood, 0.8);
  const count = 9, gap = (x1 - x0 - 0.3) / (count - 1);
  for (let i = 0; i < count; i++) for (const z of [z0 + 0.17, z1 - 0.17]) {
    const x = x0 + 0.15 + i * gap, at = (g) => g.translate(x, 0.1, z);
    if (Math.abs(x - (x0 + x1) / 2) < 0.06) continue;
    if ((i + (z > (z0 + z1) / 2 ? 1 : 0)) % 3) {
      brass.push(at(lathe([[0, 0], [0.09, 0], [0.09, 0.012], [0.08, 0.018], [0.084, 0.03], [0.079, 0.62], [0.066, 0.72], [0.066, 0.87], [0.06, 0.87], [0.06, 0.8], [0, 0.8]], n)));
    } else {
      shot.push(at(lathe([[0, 0], [0.056, 0], [0.063, 0.04], [0.063, 0.27], [0.055, 0.36], [0.036, 0.46], [0.012, 0.53], [0, 0.535]], n)));
      band.push(at(lathe([[0.062, 0.07], [0.0655, 0.075], [0.0655, 0.095], [0.062, 0.1]], n)));
    }
  }
  merge(brass, mats.brass, scene); merge(band, mats.copper, scene);
  merge(shot, std({ color: 0x23282a, roughness: 0.4 }, { porous: 0 }), scene);
}
