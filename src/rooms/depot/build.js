import * as THREE from 'three';
import { DOOR, ROOM, WINDOW } from '../../config.js';
import { makeKit } from '../../kit.js';
import { realSteamTrain } from '../../props/steamtrain.js';
import { merge } from '../../shapes.js';
import { picture, write } from '../../toys.js';
import { addBench, addCoalBin, addRack, addWaterColumn } from './fittings.js';
import { BENCH, COAL_BIN, LOCO, RACK } from './layout.js';
import { addCrane, addGantry, addTrack, addTrusses, hazardTape } from './steelwork.js';

const flat = (k) => new THREE.Vector2(k, k);
const HIGH = 2.9;                                  // red factory brick up to here, metal cladding above
const POSTS = [-9.5, -5.5, -1.5, 2.5, 6.5, 10.5];  // steel columns spaced evenly down the 24 m shed

export async function build(scene, renderer) {
  const K = await makeKit(scene, renderer), { std, surf, box, put, prop } = K, { steel, red, dark, conc, brass } = K.mats;
  const [floor, brick, clad, roof, plate, rust] = await Promise.all([
    surf('concrete_floor_02', { color: 0xb4b1a8 }, { porous: 0.5 }),
    surf('red_brick_03', { color: 0xc9b4a4 }, { porous: 0.55, grime: 0.25 }),
    surf('box_profile_metal_sheet', { map: null, color: 0x8e968f }, { porous: 0.1 }),
    surf('box_profile_metal_sheet', { map: null, color: 0xa4a9a2 }, { porous: 0.1 }),
    surf('rusty_metal_04', { map: null, color: 0x455350, metalness: 0.3, normalScale: flat(0.6) }, { porous: 0.1, grime: 0.18 }),
    surf('rusty_metal_04', { color: 0x9b8676, metalness: 0.4, normalScale: flat(0.7) }, { porous: 0.15 }),
  ]);
  const frame = std({ color: 0x3b4744, roughness: 0.55, metalness: 0.45 }, { porous: 0.05 });
  const iron = std({ color: 0x262a2e, roughness: 0.52, metalness: 0.72 }, { porous: 0.05 });
  const yellow = std({ color: 0xd9a013, roughness: 0.5 }, { porous: 0.1 });
  const M = { frame, iron, yellow, steel, dark, red, brass, rust };

  // --- shell: Victorian brick engine shed with steel clerestory upper walls
  const { x0, x1, z0, z1, h } = ROOM, T = 0.24, w = WINDOW, d = DOOR;
  box(x0 - T, d.end + T, -T, 0, z0 - T, z1 + T, floor, 0.35);
  box(x0 - T, x1 + T, h, h + T, z0 - T, z1 + T, roof, 0.5);
  const wall = (a, b, c, e, lo = 0, hi = h) => {
    if (lo < HIGH) box(a, b, lo, Math.min(HIGH, hi), c, e, brick, 0.48);
    if (hi > HIGH) box(a, b, Math.max(HIGH, lo), hi, c, e, clad, 0.5);
  };
  wall(x0 - T, x0, z0 - T, z1 + T);
  wall(x0, x1 + T, z1, z1 + T);
  wall(x0, w.x0, z0 - T, z0);
  wall(w.x1, x1 + T, z0 - T, z0);
  wall(w.x0, w.x1, z0 - T, z0, 0, w.y0);
  wall(w.x0, w.x1, z0 - T, z0, w.y1);
  wall(x1, x1 + 0.12, z0, d.z0);
  wall(x1, x1 + 0.12, d.z1, z1);
  // Pocket above the portal for the lifting flood gate
  box(x1, x1 + 0.02, d.y1, h, d.z0, d.z1, clad, 0.5);
  box(x1 + 0.1, x1 + 0.12, d.y1, h, d.z0, d.z1, clad, 0.5);
  // Concrete cornice band between brick and metal cladding
  for (const [a, b, c, e] of [
    [x0, x0 + 0.05, z0, z1], [x0, x1, z1 - 0.05, z1], [x0, x1, z0, z0 + 0.05],
    [x1 - 0.05, x1, z0, d.z0 - 0.2], [x1 - 0.05, x1, d.z1 + 0.2, z1],
  ]) box(a, b, HIGH - 0.04, HIGH + 0.06, c, e, conc);

  // --- flooded apron passage behind the depot gate
  const px = x1 + 0.12;
  box(px, d.end + T, 0, h, d.z0 - T, d.z0, conc);
  box(px, d.end + T, 0, h, d.z1, d.z1 + T, conc);
  box(d.end, d.end + T, 0, h, d.z0, d.z1, conc);
  box(px, d.end, d.y1, d.y1 + T, d.z0, d.z1, conc);

  // --- ironwork, track, gantry, water column, and depot fittings
  const door = addGate(scene, K, { plate, ...M });
  await addTrack(scene, K, M);
  addTrusses(scene, K, M, POSTS);
  addCrane(scene, K, M);
  addGantry(scene, K, M);
  const valve = addWaterColumn(scene, K, M);

  // Yellow clearance stripes flanking the railway track and threshold
  const line = (a, b, c, e) => { box(a, b, 0, 0.004, c, e, yellow).castShadow = false; };
  for (const s of [-1, 1]) line(-11.4, 10.6, s * 1.46 - 0.04, s * 1.46 + 0.04);
  for (let z = -1.8; z < 1.8; z += 0.4) line(11.35, 11.88, z, z + 0.12);

  // --- full-size 4-6-2 Pacific Express steam locomotive & corridor tender
  const loco = await realSteamTrain(K);
  loco.position.set(LOCO.x, LOCO.y, 0);
  scene.add(loco);

  await Promise.all([
    addBench(scene, K, BENCH),
    addRack(scene, K, RACK),
    addCoalBin(scene, K, COAL_BIN),
  ]);
  addSigns(scene, K);
  addGlazingBars(scene, K, frame);

  // --- daylight, lamps, and depot wall accessories
  K.addWindow();
  const grate = K.addDrain(), { sun, sky } = K.addDaylight();
  const lights = [[-8.0, -2.0], [4.5, -2.0], [-5.0, 2.0], [4.5, 2.0]];
  const [bulb] = lights.map(([x, z]) => K.addBulb(0xffdfb0, 36, x, 4.95, z));
  await Promise.all([K.outside, K.load(['hanging_industrial_lamp', 'power_box_01', 'wall_clock'])]);
  for (const [x, z] of lights) {
    put('hanging_industrial_lamp', x, h - 0.3, z).traverse((o) => { o.castShadow = false; });
  }
  put('power_box_01', x1 - 0.05, 1.65, -2.4, -Math.PI / 2);
  put('wall_clock', x0 + 0.002, 3.6, 0, Math.PI / 2);
  return { sun, sky, bulb, door, valve, grate, prop };
}

// Heavy riveted lifting depot shed door with cross ribs and hazard stripe.
function addGate(scene, K, { plate, frame, yellow, dark, steel }) {
  const { box } = K, d = DOOR, x = ROOM.x1, door = new THREE.Group(), rivets = [];
  door.position.set(x + 0.06, d.y0, 0); scene.add(door);
  box(-0.014, 0.014, 0, d.y1 + 0.04, d.z0 - 0.02, d.z1 + 0.02, plate, 0.6, door);
  for (let y = 0.08; y < d.y1; y += 0.72) {
    box(-0.05, -0.014, y - 0.05, y + 0.05, d.z0, d.z1, frame, 1, door);
    for (let z = d.z0 + 0.12; z < d.z1; z += 0.24) {
      rivets.push(new THREE.SphereGeometry(0.014, 8, 6).translate(-0.05, y, z));
    }
  }
  for (const z of [-1.25, 0, 1.25]) box(-0.04, -0.014, 0, d.y1, z - 0.06, z + 0.06, frame, 1, door);
  merge(rivets, steel, door);
  const tape = new THREE.Mesh(new THREE.PlaneGeometry(d.z1 - d.z0, 0.24), hazardTape(K));
  tape.rotation.y = -Math.PI / 2; tape.position.set(-0.052, 0.34, 0); tape.receiveShadow = true; door.add(tape);
  for (const s of [-1, 1]) {
    const a = s * d.z1, lo = Math.min(a, a + s * 0.18), hi = Math.max(a, a + s * 0.18);
    box(x - 0.08, x, 0, d.y1 + 0.2, lo, hi, frame);
    box(x, x + 0.12, 0, d.y1, a - 0.004, a + 0.004, frame);
    box(x - 0.084, x - 0.08, 0, 1.45, lo + 0.02, hi - 0.02, yellow);
  }
  box(x - 0.14, x, d.y1, d.y1 + 0.32, d.z0 - 0.3, d.z1 + 0.3, frame);
  for (const z of [-1.5, 1.5]) box(x - 0.24, x - 0.02, d.y1 + 0.32, d.y1 + 0.56, z - 0.16, z + 0.16, dark);
  return door;
}

// Extra vertical and horizontal iron glazing bars dividing the wide north clerestory window.
function addGlazingBars(scene, K, frame) {
  const w = WINDOW, zi = w.z - 0.11, bars = [];
  const bar = (x0, x1, y0, y1, z0, z1) =>
    new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const cols = 12, dx = (w.x1 - w.x0) / cols;
  for (let i = 1; i < cols; i++) {
    const x = w.x0 + i * dx;
    bars.push(bar(x - 0.02, x + 0.02, w.y0, w.y1, zi - 0.025, zi + 0.025));
  }
  const midY = (w.y0 + w.y1) / 2;
  bars.push(bar(w.x0, w.x1, midY - 0.02, midY + 0.02, zi - 0.025, zi + 0.025));
  merge(bars, frame, scene);
}

// Enamel railway depot signs and shed plates.
function addSigns(scene, K) {
  const sign = (text, wide, high, paper, ink, x, y, z, turn) => {
    const map = picture(512, Math.round((512 * high) / wide), (c, w, h) => {
      c.fillStyle = paper; c.fillRect(0, 0, w, h);
      c.strokeStyle = ink; c.lineWidth = Math.max(4, h * 0.05); c.strokeRect(8, 8, w - 16, h - 16);
      write(c, text, w / 2, h * 0.53, h * 0.56, ink, 'Georgia, serif');
    });
    const m = new THREE.Mesh(new THREE.BoxGeometry(wide, high, 0.008), K.std({ map, roughness: 0.45 }, { porous: 0.05 }));
    m.position.set(x, y, z); m.rotation.y = turn; m.receiveShadow = true; scene.add(m);
  };
  const { x0, x1, z0, z1 } = ROOM;
  sign('SHED NO. 4  ·  EXPRESS BAY', 3.4, 0.46, '#144a96', '#f2efe6', x1 - 0.006, 5.25, 0, -Math.PI / 2);
  sign('WATER COLUMN', 1.15, 0.24, '#144a96', '#f2efe6', 4.5, 2.25, z0 + 0.006, 0);
  sign('NO SMOKING', 1.15, 0.26, '#a8281d', '#f1ece0', 8.2, 2.1, z1 - 0.006, Math.PI);
  sign('MAX SPEED 5 MPH', 1.6, 0.3, '#d9a013', '#16181a', x0 + 0.006, 2.4, 0, Math.PI / 2);
}
