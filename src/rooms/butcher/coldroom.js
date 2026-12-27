// The door of the cold room: a thick white leaf on strap hinges, with a lever to pull it open. And the rails with
// their hooks, which run on into the cold.
import * as THREE from 'three';
import { merge } from '../../shapes.js';
import { bead, block, rod, swept, upright } from '../../lean.js';
import { picture, sticker, write } from '../../toys.js';
import { DOOR, ROOM } from '../../config.js';
import { DROP, RAILS } from './layout.js';

export function addColdDoor(scene, K, { enamel, steel, dark }) {
  const d = DOOR, x = ROOM.x1, w = d.z1 - d.z0, h = d.y1 - d.y0, c = 0.09, frame = [], metal = [], seal = [];
  frame.push(block(x - 0.03, x, 0, h + c, d.z0 - c, d.z0, 0.003), block(x - 0.03, x, 0, h + c, d.z1, d.z1 + c, 0.003), block(x - 0.03, x, h, h + c, d.z0, d.z1, 0.003));
  merge(frame, steel, scene);
  const door = new THREE.Group(); door.position.set(x - 0.005, d.y0, d.z1); scene.add(door);
  merge([block(-0.03, 0.055, 0.012, h - 0.006, -w + 0.006, -0.006, 0.01)], enamel, door);
  seal.push(block(0.03, 0.058, 0.004, h - 0.002, -w + 0.002, -0.002, 0.004));
  for (const y of [0.4, 1.7]) {                    // strap hinges
    metal.push(block(-0.04, -0.03, y - 0.032, y + 0.032, -0.42, -0.01, 0.003), rod(0.016, [-0.036, y - 0.055, 0.002], [-0.036, y + 0.055, 0.002]));
    for (const z of [-0.38, -0.27, -0.16]) metal.push(bead(0.009, -0.04, y, z, [0.5, 1, 1]));
  }
  // the lever: a plate, a boss, and a long handle that hangs down
  const lz = -w + 0.11; metal.push(block(-0.038, -0.03, 0.92, 1.18, lz - 0.045, lz + 0.045, 0.004), rod(0.024, [-0.03, 1.1, lz], [-0.066, 1.1, lz]));
  metal.push(swept([[-0.06, 1.1, lz, 0.014], [-0.075, 1.06, lz + 0.01, 0.0135], [-0.082, 0.96, lz + 0.03, 0.013], [-0.078, 0.84, lz + 0.05, 0.0125], [-0.07, 0.79, lz + 0.055, 0.004]], 36, 16));
  metal.push(block(-0.036, -0.03, 0.02, 0.26, -w + 0.02, -0.02, 0.002));
  merge(metal, steel, door); merge(seal, dark, door);
  const N = K.LITE ? 256 : 512, plate = sticker(K, 0.46, 0.17, picture(N, Math.round(N * 0.37), (g, W) => {
    g.scale(W / 512, W / 512); g.fillStyle = '#f4f1e6'; g.fillRect(0, 0, 512, 190); g.strokeStyle = '#1f4e79'; g.lineWidth = 8; g.strokeRect(12, 12, 488, 166);
    write(g, 'COLD ROOM', 300, 78, 56, '#1f4e79', 'Arial, sans-serif'); write(g, 'keep shut  +2 °C', 300, 136, 34, '#1f4e79', 'Arial, sans-serif');
    g.translate(76, 95); g.lineWidth = 7; g.lineCap = 'round';
    for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -46); g.moveTo(-13, -40); g.lineTo(0, -27); g.lineTo(13, -40); g.stroke(); }
  }));
  plate.rotation.y = -Math.PI / 2; plate.position.set(-0.0305, 1.5, -w / 2); door.add(plate);
  return door;
}

export function addRails(scene, { steel }) {
  const { h } = ROOM, list = [];
  for (const { x: [a, b], y, z, hooks } of RAILS) {
    list.push(block(a, b, y - 0.02, y + 0.02, z - 0.007, z + 0.007, 0.003));
    const n = Math.round((b - a) / 1.3);
    for (let i = 0; i <= n; i++) { const x = a + 0.1 + ((b - a - 0.2) * i) / n; list.push(rod(0.007, [x, y + 0.015, z], [x, h, z]), upright(0.03, 0.012, x, h - 0.006, z)); }
    for (const x of hooks) {                       // an S of round steel: over the rail, and up again at the point
      const p = y - DROP, r = 0.0042;
      list.push(swept([[x, y - 0.004, z - 0.019, 0.0015], [x, y + 0.012, z - 0.019, r], [x, y + 0.026, z - 0.008, r], [x, y + 0.024, z + 0.01, r], [x, y - 0.002, z + 0.017, r], [x, y - 0.05, z + 0.011, r],
        [x, p + 0.03, z + 0.016, r], [x, p + 0.006, z + 0.015, r], [x, p - 0.0045, z, r], [x, p + 0.006, z - 0.016, r], [x, p + 0.026, z - 0.021, 0.0012]], 60, 10));
    }
  }
  merge(list, steel, scene);
}
