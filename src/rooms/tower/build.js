import * as THREE from 'three';
import { ROOM, DOOR, WINDOW, PIPE, STEPS } from '../../config.js';
import { makeKit } from '../../kit.js';
import { merge } from '../../shapes.js';
import { rod } from '../../toys.js';
import { addTimber } from './woodwork.js';
import { addRope, dressBell } from './bellwork.js';
import { DECK } from './layout.js';

const flat = (k) => new THREE.Vector2(k, k);

export async function build(scene, renderer) {
  const K = await makeKit(scene, renderer), { std, surf, box, cyl, put } = K, { steel, dark } = K.mats;
  const [floor, wall, ashlar, oak, boards, shingle] = await Promise.all([
    surf('cobblestone_floor_04', { color: 0xc9c3b6 }, { porous: 0.5 }),
    surf('castle_wall_slates', { color: 0xf0e6d6 }, { porous: 0.55, grime: 0.7 }),
    surf('concrete_wall_008', { color: 0xd8cfbd }, { porous: 0.5, grime: 0.5 }),
    surf('rough_wood', { color: 0xa58c70 }, { porous: 0.55 }),
    surf('rough_wood', { color: 0xc2ad92 }, { porous: 0.6 }),
    surf('brown_planks_09', { color: 0x8a7866, side: THREE.DoubleSide }, { porous: 0.5 }),
  ]);
  const iron = std({ color: 0x2b2c2c, roughness: 0.7, metalness: 0.45 }, { porous: 0.05 }), M = { oak, boards, iron };

  // --- shell
  const { x0, x1, z0, z1, h } = ROOM, T = 0.24, w = WINDOW, d = DOOR, S = 0.5;
  box(x0 - T, d.end + T, -T, 0, z0 - T, z1 + T, floor, 0.45);
  box(x0 - T, x0, 0, h, z0 - T, z1 + T, wall, S); box(x0, x1 + T, 0, h, z1, z1 + T, wall, S);
  box(x0, w.x0, 0, h, z0 - T, z0, wall, S); box(w.x1, x1 + T, 0, h, z0 - T, z0, wall, S);
  box(w.x0, w.x1, 0, w.y0, z0 - T, z0, wall, S); box(w.x0, w.x1, w.y1, h, z0 - T, z0, wall, S);
  box(x1, x1 + T, 0, h, z0, d.z0, wall, S); box(x1, x1 + T, 0, h, d.z1, z1, wall, S);
  box(x1, x1 + 0.03, d.y1, h, d.z0, d.z1, wall, S); box(x1 + 0.12, x1 + T, d.y1, h, d.z0, d.z1, wall, S);   // the gate goes up between these
  for (const [a, b, c, e, t] of STEPS) box(a - 0.025, b, 0, t, c, e, ashlar, 0.6);

  // --- the passage behind the gate
  const px = x1 + T;
  box(px, d.end + T, 0, h, d.z0 - T, d.z0, wall, S); box(px, d.end + T, 0, h, d.z1, d.z1 + T, wall, S);
  box(d.end, d.end + T, 0, h, d.z0, d.z1, wall, S); box(px, d.end, d.y1, d.y1 + T, d.z0, d.z1, wall, S);

  addTimber(scene, M); addRoof(scene, shingle); addWindow(scene, K, ashlar);
  const door = addGate(scene, K, M, ashlar), ring = addRope(scene, K, M);

  // --- the main that bursts: an iron pipe that brings water up to the gallery in case of fire
  const { x, z, burst, valve: vy } = PIPE, rust = std({ color: 0x7c2a20, roughness: 0.5, metalness: 0.3 }, { porous: 0.05 });
  cyl(0.06, DECK + 0.6, rust, x, (DECK + 0.6) / 2, z);
  for (const y of [0.05, vy - 0.15, vy + 0.15, 2.2, burst - 0.1, burst + 0.1, DECK + 0.6]) cyl(0.09, 0.03, y > 3 && y < 4 ? steel : rust, x, y, z);
  cyl(0.082, 0.22, rust, x, vy, z); cyl(0.018, 0.1, steel, x + 0.11, vy, z, 0, Math.PI / 2); cyl(0.042, 0.03, dark, x + 0.055, burst, z, 0, Math.PI / 2);
  for (const y of [0.6, 2.6, 4.1]) box(x0, x, y - 0.025, y + 0.025, z - 0.025, z + 0.025, steel);
  const valve = K.addWheel(x + 0.17, vy, z); valve.scale.setScalar(1.3);

  // --- light: daylight at the bell, lanterns on the way down
  const grate = K.addDrain(), { sun, sky } = K.addDaylight(), lamps = [[1.45, 2.55, -1.45], [-1.45, 3.6, 1.45], [1.45, 6.05, 1.45]];
  const lights = lamps.map(([a, y, c], i) => K.addBulb(0xffd09a, [13, 11, 6][i], a * 0.78, y, c * 0.78));
  await Promise.all([K.outside, K.load(['Lantern_01'])]);
  const hooks = [];
  for (const [a, y, c] of lamps) {
    const e = [a * 0.8, y + 0.36, c * 0.8]; put('Lantern_01', a * 0.8, y - 0.12, c * 0.8, 0.7).traverse((o) => { o.castShadow = false; });
    hooks.push(rod(0.01, [a, y + 0.42, c], e, 8), rod(0.006, e, [e[0], y + 0.16, e[2]], 8));
  }
  merge(hooks, iron, scene);

  const prop = (n) => { const p = K.prop(n); if (n === 'bell') dressBell(p.mesh, M); return p; };
  return { sun, sky, bulb: lights[0], door, valve, grate, prop, ring };
}

function addRoof(scene, mat) {
  const { x1, h } = ROOM, R = x1 + 0.24, tip = h + 2.75, slope = Math.hypot(R, tip - h);
  for (let i = 0; i < 4; i++) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-R, h, R, R, h, R, 0, tip, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, -R / 2, 0, R / 2, slope / 2, 0], 2)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.rotation.y = (i * Math.PI) / 2; m.castShadow = m.receiveShadow = true; scene.add(m);
  }
}

// Three open lights between stone mullions, where the sound gets out.
function addWindow(scene, { box }, stone) {
  const w = WINDOW, z = w.z, f = 0.05, third = (w.x1 - w.x0) / 3, a = z - 0.2, b = z - 0.02;
  box(w.x0, w.x0 + f, w.y0, w.y1, a, b, stone); box(w.x1 - f, w.x1, w.y0, w.y1, a, b, stone);
  box(w.x0, w.x1, w.y1 - f, w.y1, a, b, stone); box(w.x0 - 0.08, w.x1 + 0.08, w.y0 - 0.08, w.y0 + 0.01, z - 0.26, z + 0.06, stone);
  for (const k of [1, 2]) box(w.x0 + k * third - 0.028, w.x0 + k * third + 0.028, w.y0, w.y1, a + 0.05, b - 0.02, stone);
  box(w.x0 - 0.14, w.x0, w.y0, w.y1 + 0.14, z, z + 0.02, stone); box(w.x1, w.x1 + 0.14, w.y0, w.y1 + 0.14, z, z + 0.02, stone);
  box(w.x0, w.x1, w.y1, w.y1 + 0.14, z, z + 0.02, stone);
}

// Oak planks with iron bands. It goes up into the wall.
function addGate(scene, { box }, { oak, iron }, stone) {
  const d = DOOR, x = ROOM.x1, door = new THREE.Group(), n = 6, s = (d.z1 - d.z0) / n, studs = [];
  door.position.set(x + 0.075, d.y0, 0); scene.add(door);
  for (let i = 0; i < n; i++) box(-0.03, 0.03, 0, d.y1 + 0.03, d.z0 + i * s + 0.002, d.z0 + (i + 1) * s - 0.002, oak, 0.8 + i * 0.03, door);
  for (const y of [0.3, 1.05, 1.8]) {
    box(-0.04, -0.03, y - 0.04, y + 0.04, d.z0, d.z1, iron, 1, door);
    for (let i = 0; i < n; i++) for (const k of [0.25, 0.75]) studs.push(new THREE.SphereGeometry(0.014, 10, 8).translate(-0.042, y, d.z0 + (i + k) * s));
  }
  merge(studs, iron, door);
  // dressed stones round the opening, two fingers proud of the wall: long and short in turn, and a lintel of five
  const joint = 0.006, rows = 7, tall = d.y1 / rows;
  for (const k of [-1, 1]) for (let i = 0; i < rows; i++) {
    const a = k * d.z1, b = a + k * (i % 2 ? 0.2 : 0.34), out = 0.034 + (i % 3) * 0.004;
    box(x - out, x + 0.001, i * tall + joint, (i + 1) * tall, Math.min(a, b), Math.max(a, b), stone, 0.6 + i * 0.05);
  }
  const wide = (d.z1 - d.z0 + 0.56) / 5;
  for (let i = 0; i < 5; i++) {
    const a = d.z0 - 0.28 + i * wide, key = i === 2 ? 0.07 : 0;
    box(x - 0.04 - key / 3, x + 0.001, d.y1 + joint, d.y1 + 0.3 + key, a + joint, a + wide, stone, 0.6 + i * 0.05);
  }
  return door;
}
