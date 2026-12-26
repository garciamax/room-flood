import * as THREE from 'three';
import { DOOR, ROOM, WINDOW } from '../../config.js';
import { makeKit } from '../../kit.js';
import { merge, painted, random } from '../../shapes.js';
import { carpenter } from '../../timber.js';
import { rod } from '../../lean.js';
import { addBackbar, addCounter, addFont, addGantry } from './counter.js';
import { addCask, addKettle } from './brewery.js';
import { addDarts, addLettering, addNeon, addPosters } from './signs.js';
import { BEAM, BEAMS, PIER } from './layout.js';

const flat = (k) => new THREE.Vector2(k, k), tone = (...c) => new THREE.Color(...c);
const DADO = 1.12;                                 // how high the panelling goes
const LAMPS = [[2.05, -1.72], [0.75, 2.05], [-1.75, -0.6]], LAMP = 2.12;

export async function build(scene, renderer) {
  const K = await makeKit(scene, renderer), { std, surf, box, prop } = K, { paint, doorPaint } = K.mats;
  const [floor, brick, plaster, ceil, wood, oak] = await Promise.all([
    surf('brown_planks_09', { color: tone(0.62, 0.52, 0.42) }, { porous: 0.5 }),
    surf('red_brick_03', { color: tone(1.25, 1.12, 1.0) }, { porous: 0.5 }),
    surf('painted_plaster_wall', { color: tone(1.25, 1.02, 0.66), normalScale: flat(0.6) }, { porous: 0.5 }),
    surf('painted_plaster_wall', { color: tone(1.15, 1.02, 0.8), normalScale: flat(0.4) }, { porous: 0.5 }),
    surf('dark_wood', { color: tone(0.92, 1.08, 0.95), roughness: 0.62 }, { porous: 0.2 }),
    surf('wood_table_001', { color: tone(1.7, 1.95, 1.3), roughness: 0.75 }, { porous: 0.35 }),
  ]);
  for (const k of ['map', 'normalMap', 'roughnessMap']) wood[k].rotation = Math.PI / 2;     // beams want the grain upright
  paint.color.set(0x3b2413); doorPaint.color.set(0x5b2416);
  const brass = std({ color: 0xd2a44c, roughness: 0.22, metalness: 1 }, { porous: 0 });
  const copper = std({ color: 0xd0794a, roughness: 0.24, metalness: 1, side: THREE.DoubleSide }, { porous: 0 });
  const steel = std({ color: 0xb4b9b9, roughness: 0.3, metalness: 0.9 }, { porous: 0 });
  const { beam } = carpenter(random(70921)), M = { wood, oak, brass, copper, steel, brick, dark: K.mats.dark, beam };

  // --- shell: brick behind the bar and the kettle, plaster over panelling on the other two sides
  const { x0, x1, z0, z1, h } = ROOM, T = 0.24, w = WINDOW, d = DOOR, px = x1 + 0.12, bs = 0.62;
  box(x0 - T, d.end + T, -T, 0, z0 - T, z1 + T, floor, 0.5); box(x0 - T, x1 + T, h, h + T, z0 - T, z1 + T, ceil, 0.5);
  box(x0 - T, x0, 0, h, z0 - T, z1 + T, brick, bs); box(x0, x1 + T, 0, h, z1, z1 + T, plaster, 0.5);
  box(x0, w.x0, 0, h, z0 - T, z0, brick, bs); box(w.x1, x1 + T, 0, h, z0 - T, z0, brick, bs);
  box(w.x0, w.x1, 0, w.y0, z0 - T, z0, brick, bs); box(w.x0, w.x1, w.y1, h, z0 - T, z0, brick, bs);
  box(x1, px, 0, h, z0, d.z0, plaster, 0.5); box(x1, px, 0, h, d.z1, z1, plaster, 0.5); box(x1, px, d.y1, h, d.z0, d.z1, plaster, 0.5);
  box(...PIER.x, 0, h, ...PIER.z, brick, bs);
  // the way down to the cellar
  box(px, d.end + T, 0, h, d.z0 - T, d.z0, brick, bs); box(px, d.end + T, 0, h, d.z1, d.z1 + T, brick, bs);
  box(d.end, d.end + T, 0, h, d.z0, d.z1, brick, bs); box(px, d.end, d.y1, d.y1 + T, d.z0, d.z1, brick, bs);

  // --- joinery
  const list = [], c = 0.075;
  panels(list, beam, 'x', PIER.x[1] - 0.4, x1, z1, -1); panels(list, beam, 'z', z0, d.z0 - c, x1, -1); panels(list, beam, 'z', d.z1 + c, z1, x1, -1);
  list.push(beam(PIER.x[1] + 0.45, x1, 0, 0.12, z0, z0 + 0.022), beam(-2, PIER.x[1] + 0.45, 0, 0.12, z0, z0 + 0.022));
  for (const x of BEAMS) list.push(beam(x - 0.08, x + 0.08, h - BEAM, h + 0.01, z0, z1, 1));
  merge(list, wood, scene);

  addCounter(scene, K, M); const pull = addFont(scene, K, M); addBackbar(scene, K, M); addGantry(scene, K, M, h);
  const bung = addCask(scene, K, M), feed = addKettle(scene, K, M, h);
  addNeon(scene, K); addPosters(scene, K, M); addLettering(scene);

  // --- window, door, light
  K.addWindow(); const door = K.addDoor(), grate = K.addDrain(), { sun, sky } = K.addDaylight();
  const bulbs = LAMPS.map(([x, z], i) => K.addBulb(0xffb866, i === 2 ? 9 : 11, x, LAMP - 0.02, z)); addLamps(scene, K, brass, h);
  K.addBulb(0xffa04a, 5, -3.3, 2.3, -1, 4);         // on the bottles
  await Promise.all([K.outside, K.load(['dartboard'])]);
  addDarts(scene, K, M); join(scene, [brick, plaster]);
  const turn = (id, open) => ({ taps: pull, cask: bung, kettle: feed })[id](open);
  return { sun, sky, bulb: bulbs[0], door, grate, prop, turn };
}

// Panelling along a wall, from a to b, on the plane `at`, looking to s: a board, a frame on it, and a rail.
function panels(list, beam, axis, a, b, at, s) {
  const put = (p, q, y0, y1, t0, t1) => {
    const [m, n] = [at + s * t0, at + s * t1].sort((i, j) => i - j);
    list.push(axis === 'x' ? beam(p, q, y0, y1, m, n) : beam(m, n, y0, y1, p, q));
  };
  const n = Math.max(1, Math.round((b - a) / 0.62)), w = (b - a) / n, f = 0.045;
  for (let i = 0; i < n; i++) put(a + i * w, a + (i + 1) * w, 0.12, DADO - 0.05, 0, 0.012);
  for (let i = 0; i <= n; i++) put(Math.max(a, a + i * w - f), Math.min(b, a + i * w + f), 0.2, DADO - 0.12, 0.01, 0.026);
  put(a, b, DADO - 0.13, DADO - 0.04, 0.01, 0.0265); put(a, b, 0.1, 0.22, 0.01, 0.0265); put(a, b, 0, 0.13, 0, 0.034); put(a, b, DADO - 0.04, DADO, 0, 0.052);
}

// Walls of one material become one mesh.
function join(scene, mats) {
  for (const mat of mats) {
    const all = scene.children.filter((o) => o.isMesh && o.material === mat); if (all.length < 2) continue;
    const baked = all.map((o) => { o.updateMatrix(); return o.geometry.applyMatrix4(o.matrix); });
    all.forEach((o) => scene.remove(o)); merge(baked, mat, scene);
  }
}

// Green enamel shades on brass rods.
function addLamps(scene, K, brass, h) {
  const out = [], inner = [], metal = [], y = LAMP, pts = (o) => [[0.035, 0.15], [0.07, 0.142], [0.13, 0.1], [0.18, 0.03], [0.192, 0]].map(([r, v]) => new THREE.Vector2(r - o, v - o));
  const glow = K.std({ color: 0xffe9c4, emissive: 0xffb45a, emissiveIntensity: 5 }, { porous: 0 });
  for (const [x, z] of LAMPS) {
    out.push(new THREE.LatheGeometry(pts(0), 44).translate(x, y, z)); inner.push(new THREE.LatheGeometry(pts(0.002), 44).translate(x, y, z));
    metal.push(rod(0.006, [x, y + 0.14, z], [x, h, z]), rod(0.03, [x, y + 0.14, z], [x, y + 0.2, z]), rod(0.05, [x, h - 0.02, z], [x, h, z]), new THREE.TorusGeometry(0.192, 0.004, 6, 44).rotateX(Math.PI / 2).translate(x, y, z));
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.04, 20, 14), glow); b.position.set(x, y + 0.055, z); scene.add(b);
  }
  const g = painted(K, [['#17452f', out], ['#f3ead2', inner]], { roughness: 0.25, side: THREE.DoubleSide }); g.children[0].castShadow = false; scene.add(g);
  merge(metal, brass, scene).castShadow = false;
}
