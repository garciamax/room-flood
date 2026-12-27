import * as THREE from 'three';
import { DOOR, ROOM, WINDOW } from '../../config.js';
import { makeKit } from '../../kit.js';
import { merge, random } from '../../shapes.js';
import { carpenter } from '../../timber.js';
import { picture } from '../../toys.js';
import { rod, upright } from '../../lean.js';
import { addBench, addCounter, addMeat, addPlinth, addShelves } from './display.js';
import { addColdDoor, addRails } from './coldroom.js';
import { addFront, addLettering } from './front.js';
import { addSigns } from './signs.js';
import { LAMP, LAMPS } from './layout.js';

const flat = (k) => new THREE.Vector2(k, k), tone = (...c) => new THREE.Color(...c);
const DADO = 2.02, BAND = 0.1;                     // how high the tiles go, and the red course on top of them

export async function build(scene, renderer) {
  const K = await makeKit(scene, renderer), { std, surf, box, prop, put } = K, { paint, dark } = K.mats;
  const [floor, tiles, plaster, ceil, wood] = await Promise.all([
    surf('floor_tiles_06', { color: tone(1.25, 1.3, 1.36), normalScale: flat(0.6) }, { porous: 0.3 }),
    surf('long_white_tiles', { color: 0xffffff }, { porous: 0.08 }),
    surf('painted_plaster_wall', { color: tone(1.15, 1.06, 0.88), normalScale: flat(0.4) }, { porous: 0.5 }),
    surf('painted_plaster_wall', { color: tone(1.15, 1.13, 1.06), normalScale: flat(0.25) }, { porous: 0.5 }),
    surf('dark_wood', { color: tone(1.1, 1.05, 0.95), roughness: 0.6 }, { porous: 0.2 }),
  ]);
  for (const k of ['map', 'normalMap', 'roughnessMap']) tiles[k].rotation = Math.PI / 2;   // the long side of a tile lies level
  paint.color.set(0x5e1713);
  const M = {
    tiles, wood, dark, paint, marble: std({ map: veins(K), color: 0xd2d2ce, roughness: 0.16 }, { porous: 0.05 }), oxblood: std({ color: 0x6d1a16, roughness: 0.18 }, { porous: 0.05 }),
    enamel: std({ color: 0xf0eee6, roughness: 0.24 }, { porous: 0 }), steel: std({ color: 0xb4b9b9, roughness: 0.3, metalness: 0.9 }, { porous: 0 }),
    brass: std({ color: 0xd2a44c, roughness: 0.22, metalness: 1 }, { porous: 0 }), iron: std({ color: 0x2f3132, roughness: 0.45, metalness: 0.8 }, { porous: 0 }), beam: carpenter(random(40127)).beam,
  };

  // --- shell: white tiles, a red course, and plaster above
  const { x0, x1, z0, z1, h } = ROOM, T = 0.24, w = WINDOW, d = DOOR, px = x1 + 0.12, S = 0.5;
  const wall = (a, b, c, e, f, g) => { for (const [lo, hi, mat] of [[0, DADO, tiles], [DADO, DADO + BAND, M.oxblood], [DADO + BAND, h, plaster]]) if (c < hi && e > lo) box(a, b, Math.max(c, lo), Math.min(e, hi), f, g, mat, S); };
  box(x0 - T, d.end + T, -T, 0, z0 - T, z1 + T, floor, 0.55); box(x0 - T, x1 + T, h, h + T, z0 - T, z1 + T, ceil, S);
  wall(x0 - T, x0, 0, h, z0 - T, z1 + T); wall(x0, x1 + T, 0, h, z1, z1 + T);
  wall(x0, w.x0, 0, h, z0 - T, z0); wall(w.x1, x1 + T, 0, h, z0 - T, z0); wall(w.x0, w.x1, 0, w.y0, z0 - T, z0); wall(w.x0, w.x1, w.y1, h, z0 - T, z0);
  wall(x1, px, 0, h, z0, d.z0); wall(x1, px, 0, h, d.z1, z1); wall(x1, px, d.y1, h, d.z0, d.z1);
  // the cold room
  box(px, d.end + T, 0, h, d.z0 - T, d.z0, M.enamel); box(px, d.end + T, 0, h, d.z1, d.z1 + T, M.enamel); box(d.end, d.end + T, 0, h, d.z0, d.z1, M.enamel); box(px, d.end, d.y1, d.y1 + T, d.z0, d.z1, M.enamel);

  addCounter(scene, K, M); addBench(scene, K, M); addPlinth(scene, K, M); addShelves(scene, M); addRails(scene, M); addSigns(scene, K, M);
  const ring = addFront(scene, K, M), door = addColdDoor(scene, K, M); addLettering(scene); K.addWindow();
  const valve = K.addPipe(), grate = K.addDrain(), { sun, sky } = K.addDaylight(), bulbs = LAMPS.map(([x, z]) => K.addBulb(0xffdfb4, 8, x, LAMP - 0.2, z)); addLamps(scene, K, M.brass);
  await Promise.all([K.outside, K.load(['wall_clock'])]);
  addMeat(scene, K, M); put('wall_clock', x1 - 0.001, 2.52, 2.05, -Math.PI / 2);
  join(scene, [tiles, plaster, M.oxblood, M.marble, M.enamel]);
  return { sun, sky, bulb: bulbs[0], door, valve, grate, prop, ring };
}

// White marble with grey veins, a metre and a half to the picture.
function veins(K) {
  const N = K.LITE ? 256 : 1024, map = picture(N, N, (g) => {
    g.scale(N / 1024, N / 1024); g.fillStyle = '#e9e8e3'; g.fillRect(0, 0, 1024, 1024); const rnd = random(8087);
    const all = (draw) => { for (const x of [-1024, 0, 1024]) for (const y of [-1024, 0, 1024]) { g.save(); g.translate(x, y); draw(); g.restore(); } };   // so that it repeats
    for (let i = 0; i < 70; i++) { const x = rnd(0, 1024), y = rnd(0, 1024), r = rnd(60, 190), c = `rgba(150,154,156,${rnd(0.03, 0.1)})`; all(() => { const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, c); f.addColorStop(1, 'rgba(150,154,156,0)'); g.fillStyle = f; g.fillRect(x - r, y - r, 2 * r, 2 * r); }); }
    for (let i = 0; i < 46; i++) {
      const line = [[rnd(0, 1024), rnd(0, 1024)]], wide = rnd(0.8, 4), ink = `rgba(112,118,122,${rnd(0.12, 0.42)})`; let a = 0.7 + rnd(-0.5, 0.5);
      for (let k = 0; k < 26; k++) { a += rnd(-0.38, 0.38) + (0.7 - a) * 0.1; const [x, y] = line.at(-1); line.push([x + Math.cos(a) * 19, y + Math.sin(a) * 19]); }
      all(() => { g.strokeStyle = ink; g.lineWidth = wide; g.lineJoin = 'round'; g.beginPath(); line.forEach((p, k) => g[k ? 'lineTo' : 'moveTo'](...p)); g.stroke(); });
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(0.67, 0.67); return map;
}

// Walls of one material become one mesh.
function join(scene, mats) {
  for (const mat of mats) {
    const all = scene.children.filter((o) => o.isMesh && o.material === mat); if (all.length < 2) continue;
    const baked = all.map((o) => { o.updateMatrix(); return o.geometry.applyMatrix4(o.matrix); });
    all.forEach((o) => scene.remove(o)); merge(baked, mat, scene);
  }
}

// Opal globes on brass rods.
function addLamps(scene, K, brass) {
  const { h } = ROOM, globe = [], metal = [], r = 0.13;
  for (const [x, z] of LAMPS) {
    globe.push(new THREE.SphereGeometry(r, 32, 22).translate(x, LAMP, z));
    metal.push(rod(0.007, [x, LAMP + r, z], [x, h, z]), upright(0.05, 0.05, x, LAMP + r + 0.012, z, 32, 0.034), upright(0.055, 0.02, x, h - 0.01, z));
  }
  merge(globe, K.std({ color: 0xfff4e2, emissive: 0xffdcae, emissiveIntensity: 2.6, roughness: 0.2 }, { porous: 0 }), scene).castShadow = false; merge(metal, brass, scene).castShadow = false;
}
