// A wooden sledge for hauling stores over ice. It stands on the back of its runners, 1.16 m tall, its deck to +z.
import * as THREE from 'three';
import { merge, random } from '../shapes.js';
import { carpenter } from '../timber.js';
import { block, swept } from '../lean.js';
import { cut } from '../toys.js';

const H = 0.58, W = 0.215;
export default {
  mass: 8, rel: 0.5, make,
  parts: [[0, -0.05, 0.065, W, 0.5, 0.015], [-0.17, -0.06, -0.02, 0.016, 0.52, 0.07], [0.17, -0.06, -0.02, 0.016, 0.52, 0.07], [0, 0.5, 0.03, 0.19, 0.06, 0.04]],
};

async function make(K) {
  const wood = await K.surf('rough_wood', { color: 0xa98d6c }, { porous: 0.5 }), { beam } = carpenter(random(7129)), g = new THREE.Group();
  const iron = K.std({ color: 0x3a3633, roughness: 0.6, metalness: 0.7 }, { porous: 0.05 });
  const rope = K.std({ color: 0x8f7446, roughness: 0.95 }, { porous: 0.5 }), list = [], shoes = [];
  for (let i = 0; i < 5; i++) list.push(beam(-W + i * 0.0875, -W + 0.08 + i * 0.0875, -H + 0.04 + (i % 2) * 0.012, 0.44 - (i % 3) * 0.01, 0.055, 0.075));
  for (const y of [-0.42, 0, 0.36]) list.push(beam(-0.2, 0.2, y - 0.025, y + 0.025, 0.03, 0.055));
  // runners, cut from a board and turned up in front: [z, y]
  const side = [[-0.08, -H], [0.03, -H], [0.03, 0.4], [0.05, 0.52], [0.085, 0.575], [0.055, 0.58], [0.0, 0.55], [-0.05, 0.47], [-0.08, 0.34]];
  for (const s of [-1, 1]) {
    list.push(cut(side, s * 0.17 - 0.014, s * 0.17 + 0.014, 0.002).rotateY(-Math.PI / 2));
    shoes.push(block(s * 0.17 - 0.013, s * 0.17 + 0.013, -H + 0.005, 0.33, -0.085, -0.079, 0.001));
  }
  list.push(new THREE.CylinderGeometry(0.014, 0.014, 0.37, 12).rotateZ(Math.PI / 2).translate(0, 0.53, 0.03));
  merge(list, wood, g); merge(shoes, iron, g);
  merge([swept([[-0.16, 0.53, 0.045, 0.007], [-0.13, 0.4, 0.088, 0.007], [-0.05, 0.16, 0.086, 0.007], [0.04, 0.12, 0.086, 0.007], [0.11, 0.34, 0.088, 0.007], [0.16, 0.53, 0.045, 0.007]], 60, 8)], rope, g);
  return g;
}
