import * as THREE from 'three';
import { ROOM, DOOR, WINDOW } from '../../config.js';
import { makeKit } from '../../kit.js';
import { merge } from '../../shapes.js';
import { BENCH } from './layout.js';
import { addTrough, addLeak } from './trough.js';
import { addMachines } from './machines.js';
import { addWoodwork } from './woodwork.js';

const flat = (k) => new THREE.Vector2(k, k);

export async function build(scene, renderer) {
  const K = await makeKit(scene, renderer), { std, surf, box, put, prop } = K, { paint } = K.mats;
  const [floor, brick, plaster, ceil, oak, darkOak, pine, benchTop, shavings, yardBrick] = await Promise.all([
    surf('concrete_floor_02', { color: 0xc8c0b3 }, { porous: 0.55 }),
    surf('factory_brick', { color: 0xb78b73, normalScale: flat(0.8) }, { porous: 0.55, grime: 0.2 }),
    surf('whitewashed_brick', { color: 0xe8e0d2, normalScale: flat(0.65) }, { porous: 0.55, grime: 0.12 }),
    surf('wood_planks', { color: 0x9b7854 }, { porous: 0.5 }),
    surf('wood_planks', { color: 0xb8895a }, { porous: 0.55 }),
    surf('brown_planks_09', { color: 0x7a593c }, { porous: 0.55 }),
    surf('plywood', { color: 0xdec296 }, { porous: 0.55 }),
    surf('wood_table_worn', { color: 0xcfa472 }, { porous: 0.5 }),
    surf('wood_chips', { color: new THREE.Color(1.75, 1.42, 0.92) }, { porous: 0.7 }),
    surf('factory_brick', { color: 0x8e7262, normalScale: flat(0.8) }, { porous: 0.6, grime: 0.4 }),
  ]);
  const iron = std({ color: 0x35393b, roughness: 0.48, metalness: 0.75 }, { porous: 0.05 });
  const enamel = std({ color: 0xa62a20, roughness: 0.32, metalness: 0.25 }, { porous: 0.05 });
  paint.color.set(0xded6c5);

  // --- shell: warm factory brick dado up to waist height (1.2 m), whitewashed brick above, plank roof
  const { x0, x1, z0, z1, h } = ROOM, T = 0.24, w = WINDOW, d = DOOR, M = 1.2;
  box(x0 - T, d.end + T, -T, 0, z0 - T, z1 + T, floor, 0.5);
  box(x0 - T, x1 + T, h, h + T, z0 - T, z1 + T, ceil, 0.45);
  const wall = (a, b, c, e, lo = 0, hi = h) => {
    if (lo < M) box(a, b, lo, Math.min(M, hi), c, e, brick, 0.5);
    if (hi > M) box(a, b, Math.max(M, lo), hi, c, e, plaster, 0.5);
  };
  wall(x0 - T, x0, z0 - T, z1 + T);
  wall(x0, x1 + T, z1, z1 + T);
  wall(x0, w.x0, z0 - T, z0); wall(w.x1, x1 + T, z0 - T, z0);
  wall(w.x0, w.x1, z0 - T, z0, 0, w.y0); wall(w.x0, w.x1, z0 - T, z0, w.y1);
  wall(x1, x1 + 0.12, z0, d.z0); wall(x1, x1 + 0.12, d.z1, z1); wall(x1, x1 + 0.12, d.z0, d.z1, d.y1);

  // Timber dado rail separating lower brick from upper whitewashed brick
  for (const [a, b, c, e] of [
    [x0, x0 + 0.035, z0, z1], [x0, x1, z1 - 0.035, z1], [x0, w.x0, z0, z0 + 0.035],
    [w.x1, x1, z0, z0 + 0.035], [x1 - 0.035, x1, z0, d.z0 - 0.09], [x1 - 0.035, x1, d.z1 + 0.09, z1],
  ]) box(a, b, M - 0.03, M + 0.03, c, e, darkOak, 0.9);

  // Brick courtyard loading passage behind the shop door
  const cx = x1 + 0.12;
  box(cx, d.end + T, 0, h, d.z0 - T, d.z0, yardBrick, 0.5);
  box(cx, d.end + T, 0, h, d.z1, d.z1 + T, yardBrick, 0.5);
  box(d.end, d.end + T, 0, h, d.z0, d.z1, yardBrick, 0.5);
  box(cx, d.end, d.y1, d.y1 + T, d.z0, d.z1, darkOak, 0.5);

  // --- workshop fixtures, machinery, lumber rack, trusses, sawdust mound, and braced door
  const mats = { oak, darkOak, pine, benchTop, shavings, iron, enamel };
  const tapHandle = addTrough(scene, K, mats);
  const wheel = addLeak(scene, K, h);
  addMachines(scene, K, mats);
  const door = addWoodwork(scene, K, mats);

  // --- window, drain, sunlight, and warm industrial workshop pendants
  K.addWindow();
  const grate = K.addDrain(), { sun, sky } = K.addDaylight();
  const lamps = [[-1.5, -0.8], [1.4, -0.4], [-0.4, 1.5]];
  const bulbs = lamps.map(([x, z]) => K.addBulb(0xffdfb0, 11, x, 2.75, z));

  await Promise.all([
    K.outside,
    K.load(['bench_vice_01', 'hanging_industrial_lamp', 'power_box_01', 'wall_clock']),
  ]);

  // Bolted cast-iron bench vice on the front-right corner of the joiner's workbench
  put('bench_vice_01', 1.22, BENCH[4], -2.32, 0);
  // Hanging workshop lamps, breaker box, and shop clock
  for (const [x, z] of lamps) put('hanging_industrial_lamp', x, h, z).traverse((o) => { o.castShadow = false; });
  put('power_box_01', x0 + 0.05, 1.75, -1.3, Math.PI / 2);
  put('wall_clock', x1 - 0.003, 2.55, -1.05, -Math.PI / 2);

  // Merge static boxes sharing wall/wood materials into fewer draw calls
  join(scene, [brick, plaster, darkOak, oak]);

  const turn = (id, open) => {
    if (id === 'trough') tapHandle.rotation.y = open * 4;
    if (id === 'leak') wheel.rotation.z = open * 5;
  };
  return { sun, sky, bulb: bulbs[0], door, grate, prop, turn };
}

function join(scene, mats) {
  for (const mat of mats) {
    const all = scene.children.filter((o) => o.isMesh && o.material === mat);
    if (all.length < 2) continue;
    const baked = all.map((o) => { o.updateMatrix(); return o.geometry.applyMatrix4(o.matrix); });
    all.forEach((o) => scene.remove(o));
    merge(baked, mat, scene);
  }
}
