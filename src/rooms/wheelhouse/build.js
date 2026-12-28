import * as THREE from 'three';
import { DOOR, ROOM, WINDOW } from '../../config.js';
import { makeKit } from '../../kit.js';
import { merge, random } from '../../shapes.js';
import { carpenter } from '../../timber.js';
import { rod, upright } from '../../lean.js';
import { addCompass, addStand, addTelegraph, addTube } from './bridge.js';
import { BACK, LAMP, LAMPS, addBench, addBoards, addDoor, addFlags, addLamps, addPorts, addSigns, addTable } from './joinery.js';
import { addBow, addSea, seaView } from './outside.js';
import { MAIN } from './layout.js';

const tone = (...c) => new THREE.Color(...c);

export async function build(scene, renderer) {
  const K = await makeKit(scene, renderer), { std, surf, box, prop, put } = K, { paint, copper } = K.mats;
  const [floor, mahogany] = await Promise.all([
    surf('wood_floor_deck', { color: tone(1.15, 1.35, 1.6), roughness: 0.85 }, { porous: 0.3 }),
    surf('dark_wood', { color: tone(0.95, 0.72, 0.55), roughness: 0.5 }, { porous: 0.12 }),
  ]);
  // The grain of the picture runs along u, that of a sawn board along v. The wheel shares the picture, so turn a copy.
  for (const k of ['map', 'normalMap', 'roughnessMap']) { mahogany[k] = mahogany[k].clone(); mahogany[k].rotation = Math.PI / 2; }
  paint.color.set(0x4a2414);
  const M = {
    mahogany, beam: carpenter(random(51419)).beam, dark: K.mats.dark, cream: std({ color: 0xe6dcc0, roughness: 0.5 }, { porous: 0.12 }),
    white: std({ color: 0xe4e6e2, roughness: 0.4 }, { porous: 0.05 }), brass: std({ color: 0xd2a44c, roughness: 0.22, metalness: 1 }, { porous: 0 }),
    iron: std({ color: 0x2c2f31, roughness: 0.5, metalness: 0.7 }, { porous: 0 }), red: std({ color: 0xa82018, roughness: 0.3 }, { porous: 0 }), green: std({ color: 0x14683a, roughness: 0.3 }, { porous: 0 }),
  };

  // --- shell: what is behind the boards is seen only through the gaps between them
  const { x0, x1, z0, z1, h } = ROOM, T = 0.24, w = WINDOW, d = DOOR, B = BACK, px = x1 + 0.12, back = std({ color: 0x2a2018, roughness: 0.9 });
  box(x0 - T, d.end + T, -T, 0, z0 - T, z1 + T, floor, -0.5); box(x0 - T, x1 + T, h, h + T, z0 - T, z1 + T, M.cream);
  box(x0 - T, x0 - B, 0, h, z0 - T, z1 + T, back); box(x0 - B, x1 + T, 0, h, z1 + B, z1 + T, back);
  box(x0 - B, w.x0, 0, h, z0 - T, z0 - B, back); box(w.x1, x1 + T, 0, h, z0 - T, z0 - B, back); box(w.x0, w.x1, 0, w.y0 - 0.02, z0 - T, z0 - B, back); box(w.x0, w.x1, w.y1, h, z0 - T, z0 - B, back);
  box(x1 + B, px, 0, h, z0, d.z0, back); box(x1 + B, px, 0, h, d.z1, z1, back); box(x1 + B, px, d.y1, h, d.z0, d.z1, back); box(x1, d.end, 0, d.y0, d.z0, d.z1, M.iron);
  // the way out to the deck
  box(px, d.end + T, 0, h, d.z0 - T, d.z0, M.white); box(px, d.end + T, 0, h, d.z1, d.z1 + T, M.white); box(d.end, d.end + T, 0, h, d.z0, d.z1, M.white); box(px, d.end, d.y1, d.y1 + T, d.z0, d.z1, M.white);

  const view = seaView(), far = (o) => new THREE.MeshStandardMaterial(o);   // out there no water comes, so plain materials do
  addSea(scene, view);
  addBow(scene, {
    deck: far({ map: floor.map, normalMap: floor.normalMap, color: tone(1.5, 1.9, 2.3), roughness: 0.9 }), wood: far({ color: 0x8a4a22, roughness: 0.5 }),
    white: far({ color: 0xd9dcd8, roughness: 0.6, side: THREE.DoubleSide }), iron: far({ color: 0x2b3032, roughness: 0.6 }),
  });

  addBoards(scene, M); addStand(scene, M); addCompass(scene, K, M); addTelegraph(scene, K, M);
  const map = addTable(scene, K, M); addBench(scene, K, M); addPorts(scene, M, view); addFlags(scene, K, M.brass); addSigns(scene, K, M, map); addLamps(scene, K, M);
  const plug = addTube(scene, M), door = addDoor(scene, M, view), wheel = addMain(scene, K, M, copper); K.addWindow();
  const grate = K.addDrain(), { sun, sky } = K.addDaylight(), bulbs = LAMPS.map(([x, z]) => K.addBulb(0xffd3a0, 6, x, LAMP - 0.15, z));
  await Promise.all([K.outside, K.load(['wall_clock'])]);
  put('wall_clock', 2.05, 1.66, z1 - 0.001, Math.PI);

  const turn = (id, open) => { if (id === 'main') wheel.rotation.z = open * 5; else plug.rotation.z = -open * 2; };
  return { sun, sky, bulb: bulbs[0], door, grate, prop, turn };
}

// The fire main: a copper pipe up the wall, split at a joint, with a red wheel to shut it.
function addMain(scene, K, { brass, dark }, copper) {
  const { x, z, burst, valve } = MAIN, { h, x0 } = ROOM;
  merge([rod(0.034, [x, 0, z], [x, h, z], 24)], copper, scene);
  const rings = [0.35, valve - 0.09, valve + 0.09, 1.55, burst - 0.07, burst + 0.07, 2.45].map((y) => upright(0.043, 0.045, x, y, z, 24));
  for (const y of [0.35, 1.55, 2.45]) rings.push(rod(0.012, [x, y, z], [x0, y, z], 12)); merge(rings, brass, scene);
  merge([rod(0.02, [x + 0.012, burst, z], [x + 0.047, burst + 0.006, z], 16)], dark, scene);
  return K.addWheel(x + 0.11, valve, z);
}
