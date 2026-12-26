import * as THREE from 'three';
import { DOOR, PIPE, ROOM, WELL, WINDOW } from '../../config.js';
import { makeKit } from '../../kit.js';
import { merge, random } from '../../shapes.js';
import { carpenter } from '../../timber.js';
import { rod } from '../../toys.js';
import { sawyer } from './boards.js';
import { addCell } from './ironwork.js';
import { addBunk, addCabinet, addCeiling, addStairs } from './woodwork.js';
import { addDetails } from './details.js';
import { BARS, FLIGHT, LANTERN } from './layout.js';

const flat = (k) => new THREE.Vector2(k, k);
const OFFICE = [FLIGHT.z0 + 0.06, FLIGHT.z0 + 0.93];   // the door up there, from and to along z
const UP = FLIGHT.z0 + 0.45;                       // the lamp over the stairs
const tone = (...c) => new THREE.Color(...c);

export async function build(scene, renderer) {
  const K = await makeKit(scene, renderer), { std, surf, box, cyl, put, prop } = K, { steel, dark, copper } = K.mats;
  const [pine, boards, attic, oak, tread, red, stone, brick, bar, plate, rust] = await Promise.all([
    surf('wood_planks', { color: tone(1.1, 1.08, 0.96) }, { porous: 0.5 }),
    surf('wood_planks', { color: tone(0.84, 0.8, 0.72) }, { porous: 0.6 }),
    surf('wood_planks', { color: tone(0.78, 0.74, 0.66) }, { porous: 0.5 }),
    surf('rough_wood', { color: tone(1.15, 0.86, 0.6) }, { porous: 0.5 }),
    surf('rough_wood', { color: tone(1.4, 1.05, 0.74) }, { porous: 0.55 }),
    surf('wood_table_001', { color: tone(1.35, 1.75, 1.15), roughness: 0.85 }, { porous: 0.35 }),
    surf('castle_wall_slates', { color: 0xcfc6b8 }, { porous: 0.55, grime: 0.25 }),
    surf('factory_brick', { color: 0xa89a8c }, { porous: 0.55, grime: 0.9 }),
    surf('rusty_metal_04', { map: null, color: 0x9b958a, metalness: 0.45, normalScale: flat(0.6) }, { porous: 0.05 }),
    surf('rusty_metal_04', { map: null, color: 0x827b70, metalness: 0.45, normalScale: flat(0.8) }, { porous: 0.05 }),
    surf('rusty_metal_04', { color: tone(0.95, 0.95, 0.95), metalness: 0.5 }, { porous: 0.05 }),
  ]);
  const iron = std({ color: 0x26272a, roughness: 0.55, metalness: 0.6 }, { porous: 0.05 }), M = { pine, oak, tread, red, iron: bar, plate };
  const { x0, x1, z0, z1, h } = ROOM, T = 0.24, w = WINDOW, d = DOOR, W = WELL, H = W.h, rnd = random(188101), saw = sawyer(rnd);

  // --- floor: boards along x with staggered ends, dark between them
  box(x0 - T, x1, -T, -0.02, z0 - T, z1 + T, dark); const floor = [], wide = 0.2, n = Math.round((z1 - z0) / wide), fw = (z1 - z0) / n;
  for (let i = 0; i < n; i++) {
    const cuts = [x0, x0 + rnd(1.2, 3.4), x0 + rnd(4.4, 6.6), x1];
    for (let k = 0; k < 3; k++) floor.push(saw.board(cuts[k + 1] - cuts[k] - 0.003, fw - 0.006, 0.022, 0.003).rotateZ(-Math.PI / 2).rotateX(-Math.PI / 2).translate(cuts[k], -0.022 - rnd(0, 0.0015), z0 + (i + 0.5) * fw));
  }
  merge(floor, boards, scene);

  // --- walls: boards in the office, with dark behind the gaps, and the bare stone of the foundation in the cell
  const split = BARS.x, list = [], place = (x, z, turn) => new THREE.Matrix4().makeRotationY(turn).setPosition(x, 0, z);
  box(x0 - T, x0, 0, h, z0 - T, z1 + T, dark); box(x0, split, 0, h, z0 - T, z0, dark); box(x0, W.x0, 0, h, z1, z1 + T, dark); box(W.x0, x1 + T, 0, H, z1, z1 + T, dark);
  saw.wall(x0, split, 0, h, 0.25, place(0, z0, 0), list);
  saw.wall(-z1, -z0, 0, h, 0.25, place(x0, 0, Math.PI / 2), list);
  saw.wall(-W.x0, -x0, 0, h, 0.25, place(0, z1, Math.PI), list); saw.wall(-x1, -W.x0, 0, H, 0.25, place(0, z1, Math.PI), list);
  box(split, w.x0, 0, h, z0 - T, z0, stone, 0.5); box(w.x1, x1 + T, 0, h, z0 - T, z0, stone, 0.5);
  box(w.x0, w.x1, 0, w.y0, z0 - T, z0, stone, 0.5); box(w.x0, w.x1, w.y1, h, z0 - T, z0, stone, 0.5);
  const slot = 0.05;                               // the hatch goes up between two skins of the wall
  box(x1, x1 + T, 0, h, z0, d.z0, stone, 0.5); box(x1, x1 + T, 0, h, d.z1, z1, stone, 0.5);
  box(x1, x1 + 0.03, d.y1, h, d.z0, d.z1, stone, 0.5); box(x1 + 0.03 + slot, x1 + T, d.y1, h, d.z0, d.z1, stone, 0.5);
  // around the stairs, above the ceiling
  saw.wall(W.x0, x1, h + 0.15, H, 0.25, place(0, W.z0, 0), list); saw.wall(-z1, -W.z0, h + 0.15, H, 0.25, place(W.x0, 0, Math.PI / 2), list);
  box(W.x0 - T, x1 + T, h + 0.022, H, W.z0 - T, W.z0 - 0.001, dark); box(W.x0 - T, W.x0 - 0.001, h + 0.022, H, W.z0, z1, dark); box(x1, x1 + T, h, H, W.z0, z1, dark);
  saw.wall(W.z0, z1, h, H, 0.25, place(x1, 0, -Math.PI / 2), list, [[...OFFICE, FLIGHT.deck, FLIGHT.deck + 1.98]]);
  box(W.x0 - T, x1 + T, H, H + T, W.z0 - T, z1 + T, attic, 0.5); box(x0 - T, x1 + T, h + 0.022, h + 0.05, z0 - T, W.z0 - T, dark); box(x0 - T, W.x0 - T, h + 0.022, h + 0.05, W.z0 - T, z1 + T, dark);
  // skirting
  const { beam } = carpenter(rnd), skirt = [beam(x0, split - 0.03, 0, 0.13, z0 + 0.02, z0 + 0.045), beam(x0 + 0.02, x0 + 0.045, 0, 0.13, z0, z1), beam(x0, 0.24, 0, 0.13, z1 - 0.045, z1 - 0.02)];
  merge(list, pine, scene); merge(skirt, oak, scene);

  // --- the drain behind the hatch
  const px = x1 + T;
  box(x1, d.end + T, -T, 0, d.z0 - T, d.z1 + T, brick, 0.6); box(px, d.end + T, 0, h, d.z0 - T, d.z0, brick, 0.6); box(px, d.end + T, 0, h, d.z1, d.z1 + T, brick, 0.6);
  box(d.end, d.end + T, 0, h, d.z0, d.z1, brick, 0.6); box(px, d.end, d.y1, d.y1 + T, d.z0, d.z1, brick, 0.6);

  addStairs(scene, M); addCeiling(scene, { oak, pine: attic, saw }); addBunk(scene, { oak: tread, iron });
  addCabinet(scene, K, { red, books: [0x4a2a1c, 0x2f3d30, 0x5d2b22, 0x3a3428].map((color) => std({ color, roughness: 0.75 }, { porous: 0.4 })) });
  const cell = addCell(scene, K, M), door = addHatch(scene, K, { rust, plate, stone, slot });
  addDetails(scene, K, { iron, plate, wood: red }); addWindow(scene, K, { oak, iron: rust, stone });
  addOfficeDoor(scene, K, { oak, red, saw });

  // --- a water pipe down the wall, split at a joint
  const P = PIPE; cyl(0.034, h, copper, P.x, h / 2, P.z);
  for (const y of [0.35, P.valve - 0.1, P.valve + 0.1, P.burst - 0.07, P.burst + 0.07, 2.45]) cyl(0.044, 0.045, y === 0.35 || y === 2.45 ? steel : K.mats.brass, P.x, y, P.z);
  for (const y of [0.35, 2.45]) cyl(0.012, 0.12, steel, P.x - 0.06, y, P.z, 0, Math.PI / 2);
  cyl(0.02, 0.05, dark, P.x + 0.022, P.burst, P.z, 0, Math.PI / 2 - 0.2); const valve = K.addWheel(P.x + 0.11, P.valve, P.z), grate = K.addDrain();

  // --- light: the sun in the cell, a lantern in front of it, a candle on the desk, and a lamp up the stairs
  const { sun, sky } = K.addDaylight(), [lx, ly, lz] = LANTERN, bulb = K.addBulb(0xffbf7a, 24, lx, ly + 0.17, lz);
  K.addBulb(0xffc488, 9, 3.0, 4.6, UP, 3.4); K.addBulb(0xffbf7a, 17, -2.5, 2.25, 0.6);
  await Promise.all([K.outside, K.load(['wooden_lantern_01'])]);
  const glow = new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffa040, emissiveIntensity: 24 }), hooks = [];
  for (const [a, b, c, top] of [[lx, ly, lz, h - 0.17], [-2.5, 2.08, 0.6, h - 0.17], [3.0, 4.42, UP, H]]) {
    put('wooden_lantern_01', a, b, c, 0.5).traverse((o) => { o.castShadow = false; });
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.013, 12, 10).scale(1, 1.9, 1), glow); flame.position.set(a, b + 0.17, c); scene.add(flame);
    hooks.push(rod(0.004, [a, b + 0.5, c], [a, top, c], 8)); if (top < h) hooks.push(rod(0.01, [a - 0.34, top + 0.02, c], [a + 0.34, top + 0.02, c], 8));
  }
  merge(hooks, iron, scene);
  return { sun, sky, bulb, door, valve, grate, prop, cell };
}

// A small window at the height of the ground outside, with bars let into the stone.
function addWindow(scene, { box, cyl, std }, { oak, iron, stone }) {
  const w = WINDOW, z = w.z, f = 0.05, third = (w.x1 - w.x0) / 3;
  box(w.x0, w.x0 + f, w.y0, w.y1, z - 0.18, z - 0.1, oak); box(w.x1 - f, w.x1, w.y0, w.y1, z - 0.18, z - 0.1, oak);
  box(w.x0, w.x1, w.y0, w.y0 + f, z - 0.18, z - 0.1, oak); box(w.x0, w.x1, w.y1 - f, w.y1, z - 0.18, z - 0.1, oak);
  for (const k of [1, 2]) box(w.x0 + k * third - 0.026, w.x0 + k * third + 0.026, w.y0, w.y1, z - 0.18, z - 0.1, oak);
  box(w.x0 - 0.06, w.x1 + 0.06, w.y0 - 0.06, w.y0 + 0.004, z - 0.24, z + 0.05, stone, 0.7);
  for (let i = 0; i < 9; i++) cyl(0.011, w.y1 - w.y0, iron, w.x0 + ((i + 0.5) * (w.x1 - w.x0)) / 9, (w.y0 + w.y1) / 2, z - 0.06);
  const soil = std({ color: 0x5a4c30, roughness: 1 }); box(-10, 12, w.y0 - 0.2, w.y0 - 0.07, -16, z - 0.24, soil);
}

// An iron plate with ribs. It goes up into the wall.
function addHatch(scene, { box }, { rust, plate, stone, slot }) {
  const d = DOOR, x = ROOM.x1, door = new THREE.Group(), list = []; door.position.set(x + 0.03 + slot / 2, d.y0, 0); scene.add(door);
  box(-0.012, 0.012, 0, d.y1 + 0.03, d.z0 + 0.003, d.z1 - 0.003, rust, 0.8, door);
  for (const y of [0.05, d.y1 / 2, d.y1 - 0.06]) box(-0.022, -0.012, y - 0.035, y + 0.035, d.z0 + 0.01, d.z1 - 0.01, plate, 0.8, door);
  for (const z of [d.z0 + 0.05, (d.z0 + d.z1) / 2, d.z1 - 0.05]) box(-0.02, -0.012, 0.01, d.y1, z - 0.03, z + 0.03, plate, 0.8, door);
  for (let i = 0; i < 9; i++) for (const y of [0.05, d.y1 / 2, d.y1 - 0.06]) list.push(new THREE.SphereGeometry(0.011, 8, 6).translate(-0.023, y, d.z0 + 0.09 + (i * (d.z1 - d.z0 - 0.18)) / 8));
  merge(list, plate, door);
  // stones round the opening
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const a = s < 0 ? d.z0 : d.z1, b = a + s * (i % 2 ? 0.16 : 0.27), k = d.y1 / 5; box(x - 0.03 - (i % 3) * 0.004, x + 0.001, i * k + 0.004, (i + 1) * k - 0.002, Math.min(a, b), Math.max(a, b), stone, 0.7 + i * 0.06);
  }
  box(x - 0.045, x + 0.001, d.y1, d.y1 + 0.24, d.z0 - 0.24, d.z1 + 0.24, stone, 0.62);
  return door;
}

// The door to the office at the top of the stairs. It stays shut: up here one is out of the water.
function addOfficeDoor(scene, { box, mats }, { oak, red, saw }) {
  const x = ROOM.x1, y = FLIGHT.deck, [a, b, top] = [...OFFICE, y + 1.98], list = [], turn = new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x + 0.03, 0, 0);
  saw.wall(a + 0.01, b - 0.01, y + 0.01, top - 0.01, 0.2, turn, list); merge(list, red, scene);
  for (const [p, q] of [[a - 0.07, a + 0.01], [b - 0.01, b + 0.07]]) box(x - 0.045, x, y, top + 0.07, p, q, oak);
  box(x - 0.045, x, top - 0.01, top + 0.07, a, b, oak); for (const k of [0.35, 1.55]) box(x - 0.018, x + 0.01, y + k, y + k + 0.11, a + 0.02, b - 0.02, oak);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 20, 14), mats.brass); knob.position.set(x - 0.055, y + 0.98, a + 0.1); knob.castShadow = true; scene.add(knob);
}
