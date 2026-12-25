import * as THREE from 'three';
import { ROOM, DOOR, WINDOW, PIPE, SOLIDS } from '../../config.js';
import { makeKit } from '../../kit.js';
import { merge } from '../../shapes.js';
import { addRack } from './rack.js';
import { RACKS } from './layout.js';

const flat = (k) => new THREE.Vector2(k, k);

export async function build(scene, renderer) {
  const K = await makeKit(scene, renderer), { std, surf, box, cyl, put, prop, cache } = K, { steel, brass, red, dark } = K.mats;
  const [floor, block, clad, roof, slats, side, boards] = await Promise.all([
    surf('concrete_floor_02', { color: 0xcfcdc6 }, { porous: 0.5 }),
    surf('concrete_wall_008', { color: 0xf3f0e6, normalScale: flat(0.6) }, { porous: 0.5, grime: 0.2 }),
    surf('box_profile_metal_sheet', { map: null, color: 0xc3cac9 }, { porous: 0.1, grime: 0.08 }),
    surf('box_profile_metal_sheet', { map: null, color: 0xd7dad6 }, { porous: 0.1 }),
    surf('painted_metal_shutter', { map: null, color: 0xa3adb1 }, { porous: 0.1, grime: 0.1 }),
    surf('container_side', { color: 0xb9c7c2 }, { porous: 0.1, grime: 0.8 }),
    surf('brown_planks_09', { color: 0x9d8b76 }, { porous: 0.5 }),
  ]);
  const blue = std({ color: 0x1c4a86, roughness: 0.42, metalness: 0.2 }, { porous: 0.05 });
  const orange = std({ color: 0xd9591a, roughness: 0.45, metalness: 0.1 }, { porous: 0.05 });
  const yellow = std({ color: 0xe0a812, roughness: 0.5 }, { porous: 0.1 });
  const frame = std({ color: 0x6d777b, roughness: 0.5, metalness: 0.5 }, { porous: 0.05 });
  const wire = std({ color: 0xa8aeb0, roughness: 0.38, metalness: 0.9 }, { porous: 0 });

  // --- shell: concrete to waist height, sheet metal above
  const { x0, x1, z0, z1, h } = ROOM, T = 0.24, w = WINDOW, d = DOOR, M = 1.25;
  box(x0 - T, d.end + T, -T, 0, z0 - T, z1 + T, floor, 0.5);
  box(x0 - T, x1 + T, h, h + T, z0 - T, z1 + T, roof, 0.5);
  const wall = (a, b, c, e, lo = 0, hi = h) => {
    if (lo < M) box(a, b, lo, Math.min(M, hi), c, e, block, 0.4); if (hi > M) box(a, b, Math.max(M, lo), hi, c, e, clad, 0.5);
  };
  wall(x0 - T, x0, z0 - T, z1 + T); wall(x0, x1 + T, z1, z1 + T);
  wall(x0, w.x0, z0 - T, z0); wall(w.x1, x1 + T, z0 - T, z0); wall(w.x0, w.x1, z0 - T, z0, 0, w.y0); wall(w.x0, w.x1, z0 - T, z0, w.y1);
  wall(x1, x1 + 0.12, z0, d.z0); wall(x1, x1 + 0.12, d.z1, z1);
  box(x1, x1 + 0.02, d.y1, h, d.z0, d.z1, clad, 0.5); box(x1 + 0.09, x1 + 0.12, d.y1, h, d.z0, d.z1, clad, 0.5);   // the shutter runs up between these
  for (const [a, b, c, e] of [[x0, x0 + 0.025, z0, z1], [x0, x1, z1 - 0.025, z1], [x0, x1, z0, z0 + 0.025], [x1 - 0.025, x1, z0, d.z0 - 0.1], [x1 - 0.025, x1, d.z1 + 0.1, z1]]) box(a, b, M - 0.03, M + 0.03, c, e, frame);

  // --- the roof: beams across, purlins along
  for (const x of [-2.6, 0, 2.6]) {
    box(x - 0.075, x + 0.075, 3.82, 3.84, z0, z1, frame); box(x - 0.075, x + 0.075, 4.08, 4.1, z0, z1, frame); box(x - 0.006, x + 0.006, 3.84, 4.08, z0, z1, frame);
  }
  for (const z of [-2.4, -1.2, 0, 1.2, 2.4]) box(x0, x1, 4.1, h, z - 0.03, z + 0.03, frame);

  // --- the shutter, its rails and the drum it winds up on
  const door = new THREE.Group(); door.position.set(x1 + 0.055, d.y0, 0); scene.add(door);
  box(-0.014, 0.014, 0.05, d.y1 + 0.03, d.z0 - 0.02, d.z1 + 0.02, slats, 0.5, door); box(-0.022, 0.022, 0, 0.07, d.z0, d.z1, frame, 1, door);
  box(-0.05, -0.02, 0.02, 0.05, -0.12, 0.12, dark, 1, door);
  for (const s of [-1, 1]) {
    const a = s * d.z1, lo = Math.min(a, a + s * 0.09), hi = Math.max(a, a + s * 0.09);
    box(x1 - 0.03, x1, 0, d.y1 + 0.05, lo, hi, frame); box(x1, x1 + 0.12, 0, d.y1, a - 0.004, a + 0.004, frame);
    box(x1 - 0.034, x1 - 0.03, 0, 1.1, lo + 0.01, hi - 0.01, yellow);
  }
  box(x1 - 0.36, x1, d.y1 + 0.02, d.y1 + 0.4, d.z0 - 0.12, d.z1 + 0.12, frame);
  for (const z of [d.z0 - 0.1, d.z1 + 0.1]) box(x1 - 0.38, x1, d.y1, d.y1 + 0.42, z - 0.015, z + 0.015, dark);
  box(x1 - 0.3, x1 - 0.06, d.y1 + 0.08, d.y1 + 0.3, d.z1 + 0.13, d.z1 + 0.4, yellow); cyl(0.085, 0.2, dark, x1 - 0.18, d.y1 + 0.19, d.z1 + 0.5, Math.PI / 2);
  box(x1 - 0.09, x1, 1.2, 1.5, d.z1 + 0.3, d.z1 + 0.48, yellow);                 // the switch
  for (const [y, m] of [[1.42, dark], [1.35, dark], [1.27, red]]) cyl(0.02, 0.02, m, x1 - 0.1, y, d.z1 + 0.39, 0, Math.PI / 2);
  cyl(0.011, d.y1 - 1.3, dark, x1 - 0.03, (d.y1 + 1.5) / 2 + 0.05, d.z1 + 0.39);

  // --- the container behind it
  const cx = x1 + 0.12;
  box(cx, d.end + T, 0, h, d.z0 - T, d.z0, side, 0.5); box(cx, d.end + T, 0, h, d.z1, d.z1 + T, side, 0.5);
  box(d.end, d.end + T, 0, h, d.z0, d.z1, side, 0.5); box(cx, d.end, d.y1, d.y1 + T, d.z0, d.z1, side, 0.5);
  box(cx, d.end, 0, 0.004, d.z0, d.z1, boards, 0.5); box(x1, cx, 0, 0.006, d.z0, d.z1, frame);

  // --- racks, bollards, painted lines
  for (const r of RACKS) addRack(scene, r, { blue, orange, wire, dark });
  for (const { round } of SOLIDS.filter((s) => s.round)) {
    const [x, z, r, t] = round; cyl(r, t - 0.03, yellow, x, t / 2 - 0.015, z); cyl(r + 0.05, 0.012, frame, x, 0.006, z);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 10, 0, 6.2832, 0, Math.PI / 2), yellow); cap.scale.y = 0.35; cap.position.set(x, t - 0.03, z); cap.castShadow = true; scene.add(cap);
    for (const y of [0.35, 0.72]) cyl(r + 0.001, 0.11, dark, x, y, z);
  }
  const line = (a, b, c, e) => { box(a, b, 0, 0.004, c, e, yellow).castShadow = false; };
  line(x0, 1.7, 1.72, 1.8); line(-1.75, x1 - 0.2, -1.8, -1.72); line(2.75, 2.83, -1.72, 1.72);
  for (let z = -1.6; z < 1.6; z += 0.4) line(2.9, 3.75, z, z + 0.09);

  // --- sprinklers: a riser with its valve, a main along the room, and branches with the heads
  const R = 3.7, { x: px, z: pz } = PIPE, pipes = [];
  cyl(0.05, R, red, px, R / 2, pz); cyl(0.05, x1 - px - 0.1, red, (px + x1 - 0.1) / 2, R, pz, 0, Math.PI / 2);
  for (const y of [0.3, 0.98, 1.42, 2.4, 3.4]) cyl(0.062, 0.05, y === 0.98 || y === 1.42 ? steel : red, px, y, pz);
  cyl(0.085, 0.24, red, px, 1.2, pz); cyl(0.09, 0.02, frame, px, 0.01, pz);
  const valve = K.addWheel(...PIPE.wheel); cyl(0.022, 0.12, brass, px + 0.07, 1.2, pz, 0, Math.PI / 2);
  cyl(0.045, 0.03, brass, px + 0.07, 1.62, pz, 0, Math.PI / 2); cyl(0.038, 0.004, K.mats.paint, px + 0.087, 1.62, pz, 0, Math.PI / 2);   // the gauge
  for (const x of new Set(PIPE.heads.map((p) => p[0]))) {
    const g = new THREE.CylinderGeometry(0.024, 0.024, 3.4, 16).rotateX(Math.PI / 2).translate(x, R, 0); pipes.push(g);
    pipes.push(new THREE.SphereGeometry(0.06, 16, 12).translate(x, R, pz));
    for (const z of [-1.1, 1.1]) pipes.push(new THREE.CylinderGeometry(0.005, 0.005, h - R, 6).translate(x, (h + R) / 2, z));
  }
  merge(pipes, red, scene);
  const heads = PIPE.heads.flatMap(([x, y, z]) => [
    new THREE.CylinderGeometry(0.014, 0.014, R - y - 0.03, 10).translate(x, (R + y + 0.03) / 2, z), new THREE.CylinderGeometry(0.036, 0.036, 0.004, 20).translate(x, y, z),
    ...[-1, 1].map((s) => new THREE.CylinderGeometry(0.004, 0.004, 0.04, 6).translate(x + s * 0.014, y + 0.02, z)),
  ]);
  merge(heads, brass, scene);

  // --- signs
  const sign = (text, wide, high, paper, ink) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = Math.round((512 * high) / wide); const g = c.getContext('2d');
    g.fillStyle = paper; g.fillRect(0, 0, c.width, c.height); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = c.height * 0.72; g.font = `bold ${size}px Arial, sans-serif`; size *= Math.min(1, (c.width * 0.86) / g.measureText(text).width);
    g.font = `bold ${size}px Arial, sans-serif`; g.fillText(text, c.width / 2, c.height * 0.53);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.BoxGeometry(wide, high, 0.004), std({ map, roughness: 0.55 }, { porous: 0.05 })); m.receiveShadow = true; scene.add(m); return m;
  };
  const dock = sign('DOCK 3', 1.3, 0.3, '#e0a812', '#15181a'); dock.rotation.y = -Math.PI / 2; dock.position.set(x1 - 0.003, 3.3, 0);
  RACKS.forEach((r, k) => r.posts.slice(1).forEach((x, i) => r.shelves.forEach((y, j) => {
    const s = sign(`${'AB'[k]}${i + 1}-${j + 1}`, 0.2, 0.07, '#f1efe6', '#15181a'), out = k ? 1 : -1;
    s.position.set((x + r.posts[i]) / 2, y - 0.055, (k ? r.z1 : r.z0) + out * 0.002); s.rotation.y = k ? 0 : Math.PI;
  })));

  // --- light
  K.addWindow(); const grate = K.addDrain(), { sun, sky } = K.addDaylight();
  const lamps = [[-1.3, 0.1], [1.3, 0.1]], [bulb] = lamps.map(([x, z]) => K.addBulb(0xffe2bd, 13, x, 2.95, z));
  await Promise.all([K.outside, K.load(['hanging_industrial_lamp', 'power_box_01', 'wall_clock'])]);
  for (const [x, z] of lamps) put('hanging_industrial_lamp', x, h, z).traverse((o) => { o.castShadow = false; });
  put('power_box_01', x0 + 0.05, 1.65, -1.75, Math.PI / 2); put('wall_clock', x0 + 0.002, 2.6, 0.75, Math.PI / 2);
  return { sun, sky, bulb, door, valve, grate, prop };
}
