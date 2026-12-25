import * as THREE from 'three';
import { ROOM, DOOR, WINDOW, PIPE } from '../../config.js';
import { makeKit } from '../../kit.js';
import { merge } from '../../shapes.js';
import { realMaus } from '../../tank.js';
import { picture, write } from '../../toys.js';
import { addBench, addShells } from './stores.js';
import { addCrane, addGantry, addTrusses } from './steelwork.js';
import { BENCH, SHELLS, TANK } from './layout.js';

const flat = (k) => new THREE.Vector2(k, k);
const HIGH = 2.6;                                  // brick up to here, sheet metal above
const POSTS = [-5.4, -2.2, 1, 4.2];                // the steel columns, in line with the bars of the window

export async function build(scene, renderer) {
  const K = await makeKit(scene, renderer), { std, surf, box, cyl, put, prop } = K, { steel, red, dark, conc } = K.mats;
  const [floor, brick, clad, roof, plate] = await Promise.all([
    surf('concrete_floor_02', { color: 0xc4c1b8 }, { porous: 0.5 }),
    surf('factory_brick', { color: 0xe4d8cc }, { porous: 0.55, grime: 0.25 }),
    surf('box_profile_metal_sheet', { map: null, color: 0x9fa79c }, { porous: 0.1 }),
    surf('box_profile_metal_sheet', { map: null, color: 0xb4b8b0 }, { porous: 0.1 }),
    surf('rusty_metal_04', { map: null, color: 0x4d5f58, metalness: 0.25, normalScale: flat(0.6) }, { porous: 0.1, grime: 0.15 }),
  ]);
  const frame = std({ color: 0x4f5b57, roughness: 0.55, metalness: 0.4 }, { porous: 0.05 });
  const yellow = std({ color: 0xd9a013, roughness: 0.5 }, { porous: 0.1 });
  const M = { frame, yellow, steel, dark, red };

  // --- shell
  const { x0, x1, z0, z1, h } = ROOM, T = 0.24, w = WINDOW, d = DOOR;
  box(x0 - T, d.end + T, -T, 0, z0 - T, z1 + T, floor, 0.35);
  box(x0 - T, x1 + T, h, h + T, z0 - T, z1 + T, roof, 0.5);
  const wall = (a, b, c, e, lo = 0, hi = h) => {
    if (lo < HIGH) box(a, b, lo, Math.min(HIGH, hi), c, e, brick, 0.5);
    if (hi > HIGH) box(a, b, Math.max(HIGH, lo), hi, c, e, clad, 0.5);
  };
  wall(x0 - T, x0, z0 - T, z1 + T); wall(x0, x1 + T, z1, z1 + T);
  wall(x0, w.x0, z0 - T, z0); wall(w.x1, x1 + T, z0 - T, z0);
  wall(w.x0, w.x1, z0 - T, z0, 0, w.y0); wall(w.x0, w.x1, z0 - T, z0, w.y1);
  wall(x1, x1 + 0.12, z0, d.z0); wall(x1, x1 + 0.12, d.z1, z1);
  // the gate goes up between these two
  box(x1, x1 + 0.02, d.y1, h, d.z0, d.z1, clad, 0.5); box(x1 + 0.1, x1 + 0.12, d.y1, h, d.z0, d.z1, clad, 0.5);
  for (const [a, b, c, e] of [
    [x0, x0 + 0.05, z0, z1], [x0, x1, z1 - 0.05, z1], [x0, x1, z0, z0 + 0.05],
    [x1 - 0.05, x1, z0, d.z0 - 0.2], [x1 - 0.05, x1, d.z1 + 0.2, z1],
  ]) box(a, b, HIGH - 0.04, HIGH + 0.06, c, e, conc);

  // --- the passage behind the gate
  const px = x1 + 0.12;
  box(px, d.end + T, 0, h, d.z0 - T, d.z0, conc); box(px, d.end + T, 0, h, d.z1, d.z1 + T, conc);
  box(d.end, d.end + T, 0, h, d.z0, d.z1, conc); box(px, d.end, d.y1, d.y1 + T, d.z0, d.z1, conc);

  const door = addGate(scene, K, { plate, ...M });
  addTrusses(scene, K, M, POSTS); addCrane(scene, K, M); addGantry(scene, K, M);

  // --- lines on the floor round the tank, and where the gate comes down
  const line = (a, b, c, e) => { box(a, b, 0, 0.004, c, e, yellow).castShadow = false; };
  for (const s of [-1, 1]) line(-6, 4.9, s * 2.02 - 0.04, s * 2.02 + 0.04);
  line(4.86, 4.94, -2.06, 2.06); line(-6.04, -5.96, -2.06, 2.06);
  for (let z = -2; z < 2; z += 0.4) line(6.3, 6.85, z, z + 0.12);

  // --- the water main that bursts, and its wheel
  const { x: mx, z: mz, burst, valve: vy } = PIPE;
  cyl(0.075, h, red, mx, h / 2, mz);
  for (const y of [0.05, vy - 0.17, vy + 0.17, 2, burst - 0.12, burst + 0.12, 4.4]) cyl(0.115, 0.035, y > 2.5 && y < 4 ? steel : red, mx, y, mz);
  cyl(0.1, 0.26, red, mx, vy, mz); cyl(0.02, 0.12, steel, mx + 0.13, vy, mz, 0, Math.PI / 2);
  cyl(0.05, 0.03, dark, mx + 0.07, burst, mz, 0, Math.PI / 2);
  for (const y of [0.6, 2.3, 3.8]) box(x0, mx, y - 0.03, y + 0.03, mz - 0.03, mz + 0.03, steel);
  const valve = K.addWheel(mx + 0.2, vy, mz); valve.scale.setScalar(1.5);

  // --- the tank
  const tank = await realMaus(K); tank.position.set(TANK.x, 0, 0); scene.add(tank);

  await addBench(scene, K, BENCH); await addShells(scene, K, SHELLS);
  addSigns(scene, K);

  // --- light
  K.addWindow(); const grate = K.addDrain(), { sun, sky } = K.addDaylight();
  const lamps = [[-3.6, -2.7], [2.6, -2.7], [-3.6, 2.7], [2.6, 2.7]];
  const [bulb] = lamps.map(([x, z]) => K.addBulb(0xffdfb4, 30, x, 4.65, z));
  await Promise.all([K.outside, K.load(['hanging_industrial_lamp', 'power_box_01', 'wall_clock'])]);
  for (const [x, z] of lamps) put('hanging_industrial_lamp', x, h - 0.3, z).traverse((o) => { o.castShadow = false; });
  put('power_box_01', x1 - 0.05, 1.65, 2.75, -Math.PI / 2); put('wall_clock', x0 + 0.002, 3.3, 0, Math.PI / 2);
  return { sun, sky, bulb, door, valve, grate, prop };
}

// The gate: riveted steel plates with ribs across them. It hangs on two chains and goes up into the wall.
function addGate(scene, K, { plate, frame, yellow, dark, steel }) {
  const { box } = K, d = DOOR, x = ROOM.x1, door = new THREE.Group(), rivets = [];
  door.position.set(x + 0.06, d.y0, 0); scene.add(door);
  box(-0.014, 0.014, 0, d.y1 + 0.04, d.z0 - 0.02, d.z1 + 0.02, plate, 0.6, door);
  for (let y = 0.06; y < d.y1; y += 0.65) {
    box(-0.05, -0.014, y - 0.05, y + 0.05, d.z0, d.z1, frame, 1, door);
    for (let z = d.z0 + 0.1; z < d.z1; z += 0.2) rivets.push(new THREE.SphereGeometry(0.014, 8, 6).translate(-0.05, y, z));
  }
  for (const z of [-1.4, 0, 1.4]) box(-0.04, -0.014, 0, d.y1, z - 0.06, z + 0.06, frame, 1, door);
  merge(rivets, steel, door);
  // stripes on the lowest plate
  const map = picture(1024, 64, (c, w, h) => {
    c.fillStyle = '#d9a013'; c.fillRect(0, 0, w, h); c.fillStyle = '#16181a';
    for (let i = -1; i < 17; i++) { c.beginPath(); c.moveTo(i * 64, h); c.lineTo(i * 64 + 32, h); c.lineTo(i * 64 + 96, 0); c.lineTo(i * 64 + 64, 0); c.fill(); }
  });
  const tape = new THREE.Mesh(new THREE.PlaneGeometry(d.z1 - d.z0, 0.22), K.std({ map, roughness: 0.6 }, { porous: 0.1 }));
  tape.rotation.y = -Math.PI / 2; tape.position.set(-0.052, 0.33, 0); tape.receiveShadow = true; door.add(tape);
  for (const s of [-1, 1]) {                       // the rails it slides in
    const a = s * d.z1, lo = Math.min(a, a + s * 0.18), hi = Math.max(a, a + s * 0.18);
    box(x - 0.08, x, 0, d.y1 + 0.2, lo, hi, frame); box(x, x + 0.12, 0, d.y1, a - 0.004, a + 0.004, frame);
    box(x - 0.084, x - 0.08, 0, 1.4, lo + 0.02, hi - 0.02, yellow);
  }
  box(x - 0.14, x, d.y1, d.y1 + 0.3, d.z0 - 0.3, d.z1 + 0.3, frame);
  for (const z of [-1.6, 1.6]) box(x - 0.24, x - 0.02, d.y1 + 0.3, d.y1 + 0.55, z - 0.16, z + 0.16, dark);
  return door;
}

function addSigns(scene, K) {
  const sign = (text, wide, high, paper, ink, x, y, z, turn) => {
    const map = picture(512, Math.round((512 * high) / wide), (c, w, h) => {
      c.fillStyle = paper; c.fillRect(0, 0, w, h); write(c, text, w / 2, h * 0.53, h * 0.62, ink, 'Arial, sans-serif');
    });
    const m = new THREE.Mesh(new THREE.BoxGeometry(wide, high, 0.006), K.std({ map, roughness: 0.6 }, { porous: 0.05 }));
    m.position.set(x, y, z); m.rotation.y = turn; m.receiveShadow = true; scene.add(m);
  };
  const { x0, x1, z1 } = ROOM;
  sign('HANGAR 8', 2.2, 0.42, '#d9d3bd', '#23282a', x1 - 0.006, 5.1, 0, -Math.PI / 2);
  sign('NO SMOKING', 1.1, 0.24, '#a8281d', '#f1ece0', -4, 1.9, z1 - 0.006, Math.PI);
  sign('MAX 188 T', 1.1, 0.24, '#d9a013', '#16181a', x0 + 0.006, 2.2, 0, Math.PI / 2);
}
