import * as THREE from 'three';
import { ROOM, DOOR } from '../../config.js';
import { makeKit } from '../../kit.js';
import { PARTITIONS, COLUMNS } from './layout.js';
import { wallpaperTexture, carpetTexture, ceilingTileTexture } from './textures.js';
import { addCeiling, addTrimAndDetails, addPlumbing, addServiceDoor } from './fittings.js';

const flat = (k) => new THREE.Vector2(k, k);

export async function build(scene, renderer) {
  const K = await makeKit(scene, renderer), { std, surf, box, put, prop } = K, { steel, brass, dark } = K.mats;

  // Reuse subtle real PBR normal/roughness maps under bespoke Backrooms procedural diffuse textures
  const [plaster, cloth, rust] = await Promise.all([
    surf('painted_plaster_wall', { normalScale: flat(0.28) }, { porous: 0.65 }),
    surf('hessian_230', { normalScale: flat(0.45) }, { porous: 0.72 }),
    surf('rusty_metal_04', { color: 0xc2b2a4, metalness: 0.4, normalScale: flat(0.8) }, { porous: 0.15 }),
  ]);

  const wallMap = wallpaperTexture(K.LITE);
  const wall = std({
    map: wallMap, normalMap: plaster.normalMap, normalScale: flat(0.25),
    roughnessMap: plaster.roughnessMap, roughness: 0.94, metalness: 0,
  }, { porous: 0.62, grime: 0.3 });

  const headerWall = std({
    map: wallMap, normalMap: plaster.normalMap, normalScale: flat(0.25),
    roughnessMap: plaster.roughnessMap, roughness: 0.94, metalness: 0,
  }, { porous: 0.62 });

  const floor = std({
    map: carpetTexture(K.LITE), normalMap: cloth.normalMap, normalScale: flat(0.42),
    roughnessMap: cloth.roughnessMap, roughness: 0.98, metalness: 0,
  }, { porous: 0.72 });

  const ceil = std({
    map: ceilingTileTexture(K.LITE), normalMap: plaster.normalMap, normalScale: flat(0.32),
    roughness: 0.92, metalness: 0,
  }, { porous: 0.5 });

  const metal = std({ color: 0xb6b3a4, roughness: 0.38, metalness: 0.65 }, { porous: 0.05 });

  // --- enclosed windowless outer shell
  const { x0, x1, z0, z1, h } = ROOM, T = 0.24, d = DOOR;
  box(x0 - T, x1 + T, -T, 0, z0 - T, z1 + T, floor, 1 / 2.4).castShadow = false;
  box(x1, d.end + T, -T, 0, d.z0 - T, d.z1 + T, floor, 1 / 2.4).castShadow = false;
  box(x0 - T, x0, 0, h, z0 - T, z1 + T, wall, 0.5);
  box(x0, x1 + T, 0, h, z0 - T, z0, wall, 0.5);
  box(x0, x1 + T, 0, h, z1, z1 + T, wall, 0.5);
  box(x1, x1 + 0.12, 0, h, z0, d.z0, wall, 0.5);
  box(x1, x1 + 0.12, 0, h, d.z1, z1, wall, 0.5);
  box(x1, x1 + 0.12, d.y1, h, d.z0, d.z1, wall, 0.5);

  // --- Backrooms labyrinth partition walls and square structural columns
  for (const [a, b, c, e] of [...PARTITIONS, ...COLUMNS]) box(a, b, 0, h, c, e, wall, 0.5);

  const mats = { wall, headerWall, floor, ceil, metal, rust, steel, brass, dark };
  addCeiling(scene, K, mats);
  addTrimAndDetails(scene, K, mats);
  const wheels = addPlumbing(scene, K, mats);
  const door = addServiceDoor(scene, K, mats);
  const grate = K.addDrain();

  // --- fluorescent lighting: soft overhead directional wash (for grounded shadows & caustics)
  // plus sickly warm-yellow fluorescent PointLights distributed across every maze corridor.
  const { sun, sky } = K.addDaylight();
  sun.color.setRGB(7.4, 7.2, 4.8);
  sun.intensity = 0.34;
  sun.shadow.bias = -0.0012;
  sun.shadow.normalBias = 0.02;
  sky.intensity = 0;

  // Even-yet-uncanny fluorescent bulbs across the hub, west hall, east gallery, and side corridors
  const lights = [
    [-0.1, -0.3, 13.5], [-3.8, -0.1, 12.5], [3.6, 0.2, 12.5],
    [-3.6, -3.2, 8.5], [0.4, -3.3, 8.5], [4.2, -3.2, 8.5],
    [-3.4, 3.0, 8], [1.4, 3.2, 9.5], [4.2, 2.9, 8.5],
  ];
  const bulbs = (K.LITE ? lights.slice(0, 6) : lights).map(([x, z, p]) => K.addBulb(0xf6eeae, p, x, h - 0.18, z, 9));

  await Promise.all([K.outside, K.load(['power_box_01', 'wall_clock'])]);
  scene.background = new THREE.Color(0x0b0a07);
  // Institutional breaker panel in the west hall and a lonely wall clock near the service door
  put('power_box_01', x0 + 0.05, 1.55, -0.25, Math.PI / 2);
  put('wall_clock', x1 - 0.004, 2.15, -1.35, -Math.PI / 2);

  const turn = (id, open) => {
    const w = wheels[id];
    if (w) w.rotation.z = open * 5;
  };
  return { sun, sky, bulb: bulbs[0], door, grate, prop, turn };
}
