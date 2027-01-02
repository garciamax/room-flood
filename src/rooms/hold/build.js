import * as THREE from 'three';
import { DOOR, ROOM } from '../../config.js';
import { makeKit } from '../../kit.js';
import { random } from '../../shapes.js';
import { slingView } from '../../sling-view.js';
import { carpenter } from '../../timber.js';
import { addBench, addLocker, addRigging, addSeam, addStove } from './fittings.js';
import { addDoor, addHull } from './hull.js';

const tone = (...c) => new THREE.Color(...c);

export async function build(scene, renderer) {
  const K = await makeKit(scene, renderer), { std, surf, box, prop } = K, rnd = random(90217);
  const wood = (color, more = {}, wet = 0.5) => surf('rough_wood', { color, ...more }, { porous: wet });
  const [floor, skin, frame, deck, plank, mast, linen] = await Promise.all([
    surf('brown_planks_09', { color: tone(0.6, 0.6, 0.6), roughness: 0.95 }, { porous: 0.45 }),
    wood(0x8d7358), wood(0x7a5b40), wood(0x6d5a48), wood(0xb08a60), wood(0x9a7448, { roughness: 0.8 }),
    surf('hessian_230', { color: tone(1, 0.97, 0.88), side: THREE.DoubleSide }, { porous: 0.6 }),
  ]);
  const cord = { porous: 0.5 };
  const M = {
    skin, frame, deck, plank, mast, linen, beam: carpenter(rnd).beam, dark: std({ color: 0x0d0a08, roughness: 0.95 }, { porous: 0.2 }),
    iron: std({ color: 0x2b2826, roughness: 0.55, metalness: 0.75 }, { porous: 0.05 }), rust: std({ color: 0x3d2c22, roughness: 0.75, metalness: 0.5 }, { porous: 0.1 }),
    rope: std({ color: 0x8f7446, roughness: 0.95 }, cord), net: std({ color: 0x5f5638, roughness: 0.95 }, cord),
    sky: new THREE.MeshStandardMaterial({ color: 0x10161a, roughness: 0.15, emissive: 0x9fc4e6, emissiveIntensity: 0.9 }),
  };
  const { x0, z0, z1 } = ROOM, T = 0.24; box(x0 - T, DOOR.end + T, -T, 0, z0 - T, z1 + T, floor, -0.5);

  addHull(scene, K, M, rnd); addBench(scene, M, rnd); addLocker(scene, M); addStove(scene, M); addRigging(scene, K, M, rnd);
  const shore = addSeam(scene, M, rnd), door = addDoor(scene, M), grate = K.addDrain(), { sun, sky } = K.addDaylight();
  // the lanterns bring their own light; this is what the planks throw back of it
  const bulb = K.addBulb(0xff9c50, 1.6, 2.4, 1.9, 1.2);
  await Promise.all([K.outside, K.load()]);
  const slings = slingView(scene, M.rope), turn = (id, open) => { if (id === 'seam') shore(open); };
  return { sun, sky, bulb, door, grate, prop, turn, slings };
}
