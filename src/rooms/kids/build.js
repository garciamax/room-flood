import * as THREE from 'three';
import { ROOM, DOOR, WINDOW, TRAIN } from '../../config.js';
import { makeKit } from '../../kit.js';
import { painted, random } from '../../shapes.js';
import { bead, birch, block, cut, rod } from '../../toys.js';
import { addTrack } from '../../track.js';
import { DRESSER, LOFT, MAT, RAIL, SHELF, STAIRS } from './layout.js';
import { addLoft } from './loft.js';
import { chart, drawings, town, wallpaper } from './prints.js';

const flat = (k) => new THREE.Vector2(k, k);
const HIGH = 0.92;                                // how far up the panelling goes

export async function build(scene, renderer) {
  const K = await makeKit(scene, renderer), { std, surf, box, put, prop } = K, { paint, conc } = K.mats;
  const [floor, paper, ceil, pale] = await Promise.all([
    surf('laminate_floor_02', { color: 0xf0dfc8, roughness: 0.9 }, { porous: 0.35 }),
    surf('painted_plaster_wall', { map: wallpaper(K.LITE ? 512 : 1024), normalScale: flat(0.4) }, { porous: 0.5 }),
    surf('painted_plaster_wall', { color: 0xffffff, normalScale: flat(0.25) }),
    birch(K),
  ]);
  const grip = std({ color: 0x4a5258, roughness: 0.9 }, { porous: 0.3 });

  // --- shell
  const { x0, x1, z0, z1, h } = ROOM, T = 0.24, w = WINDOW, d = DOOR;
  box(x0 - T, d.end + T, -T, 0, z0 - T, z1 + T, floor, 0.55);
  box(x0 - T, x1 + T, h, h + T, z0 - T, z1 + T, ceil, 0.5);
  box(x0 - T, x0, 0, h, z0 - T, z1 + T, paper, 0.5); box(x0, x1 + T, 0, h, z1, z1 + T, paper, 0.5);
  box(x0, w.x0, 0, h, z0 - T, z0, paper, 0.5); box(w.x1, x1 + T, 0, h, z0 - T, z0, paper, 0.5);
  box(w.x0, w.x1, 0, w.y0, z0 - T, z0, paper, 0.5); box(w.x0, w.x1, w.y1, h, z0 - T, z0, paper, 0.5);
  box(x1, x1 + 0.12, 0, h, z0, d.z0, paper, 0.5); box(x1, x1 + 0.12, 0, h, d.z1, z1, paper, 0.5);
  box(x1, x1 + 0.12, d.y1, h, d.z0, d.z1, paper, 0.5);
  // corridor behind the door
  box(x1 + 0.12, d.end + T, 0, h, d.z0 - T, d.z0, conc); box(x1 + 0.12, d.end + T, 0, h, d.z1, d.z1 + T, conc);
  box(d.end, d.end + T, 0, h, d.z0, d.z1, conc); box(x1 + 0.12, d.end, d.y1, d.y1 + T, d.z0, d.z1, conc);

  // --- white panelling with a rail on top. Each run: along x or z, from, to, the wall it stands on, which way is in
  const boards = [], run = (axis, a, b, at, s, y0 = 0) => {
    const row = (p, q, lo, hi, t) => {
      const e = at + s * t, c = Math.min(at, e), f = Math.max(at, e);
      boards.push(axis === 'x' ? block(p, q, lo, hi, c, f, 0.003) : block(c, f, lo, hi, p, q, 0.003));
    };
    const n = Math.max(1, Math.round((b - a) / 0.105)), step = (b - a) / n;
    for (let i = 0; i < n; i++) row(a + i * step + 0.001, a + (i + 1) * step - 0.001, y0, HIGH, 0.012);
    row(a, b, HIGH - 0.005, HIGH + 0.035, 0.026); row(a, b, y0, y0 + 0.11, 0.02);
  };
  run('z', STAIRS.at(-1)[3], z1, x0, 1); run('x', x0, x1, z1, -1); run('x', LOFT.x1, x1, z0, 1);
  run('z', z0, d.z0 - 0.07, x1, -1); run('z', d.z1 + 0.07, z1, x1, -1);
  scene.add(painted(K, [['#eef0ea', boards]], { roughness: 0.45 }, { porous: 0.15 }));

  await addLoft(scene, K, { birch: pale, grip });
  addTrack(scene, K, TRAIN, RAIL);

  // --- the play mat inside the track
  const [mx, mz] = TRAIN.at, MW = 2.04, MD = 1.12;
  const mat = new THREE.Mesh(new THREE.BoxGeometry(MW, MAT, MD), std({ map: town(K.LITE ? 768 : 1536, MW, MD), roughness: 0.95 }, { porous: 0.5 }));
  mat.position.set(mx, MAT / 2, mz); mat.receiveShadow = true; scene.add(mat);

  // --- the toy shelf and the dresser
  const S = SHELF, white = [], red = [], blue = [], yellow = [], green = [];
  white.push(block(S.x[0] + 0.01, S.end - 0.01, 0, S.base - 0.02, S.z0 + 0.03, S.z1, 0.003));
  for (const x of S.x) box(x + 0.005, x + 0.045, 0, S.boards.at(-1) - S.t, S.z0 + 0.005, S.z1, pale, 1);
  for (const y of [S.base, ...S.boards]) box(S.x[0], S.end, y - 0.022, y, S.z0, S.z1, pale, -1);
  white.push(block(S.x[0], S.end, S.base, S.boards.at(-1) - 0.022, S.z1 - 0.012, S.z1, 0.002));
  const [a, b, c, e, t] = DRESSER;
  white.push(block(a + 0.012, b, 0.06, t - 0.028, c + 0.012, e - 0.012, 0.005), block(a + 0.05, b, 0, 0.06, c + 0.04, e - 0.04, 0.003)); box(a, b, t - 0.028, t, c, e, pale, -1);
  [0.09, 0.335, 0.58].forEach((y, j) => [0, 1].forEach((i) => {
    const m = (c + e) / 2, lo = i ? m + 0.008 : c + 0.03, hi = i ? e - 0.03 : m - 0.008;
    [red, yellow, blue, green][(i + j) % 4].push(block(a, a + 0.02, y, y + 0.225, lo, hi, 0.005)); white.push(bead(0.017, a - 0.012, y + 0.115, (lo + hi) / 2));
  }));

  // --- bunting across the room, and pinned-up drawings
  const rnd = random(3), string = (from, to, sag, n) => {
    const at = (k) => from.map((v, i) => v + (to[i] - v) * k - (i === 1 ? sag * 4 * k * (1 - k) : 0)), turn = Math.atan2(from[2] - to[2], to[0] - from[0]);
    for (let i = 0; i < 24; i++) white.push(rod(0.0025, at(i / 24), at((i + 1) / 24), 5));
    for (let i = 0; i < n; i++) {
      const p = at((i + 0.5) / n);
      const tilt = Math.atan((-sag * 4 * (1 - (2 * i + 1) / n)) / Math.hypot(to[0] - from[0], to[2] - from[2]));
      const f = cut([[-0.075, 0], [0, -0.19], [0.075, 0]], -0.0015, 0.0015, 0.0005).rotateX(rnd(-0.12, 0.12)).rotateZ(tilt).rotateY(turn);
      [red, yellow, blue, green][i % 4].push(f.translate(...p));
    }
  };
  string([x0 + 0.02, 2.82, 0.6], [w.x0 + 0.3, 2.9, z0 + 0.03], 0.26, 14); string([w.x0 + 0.3, 2.9, z0 + 0.03], [x1 - 0.02, 2.82, 0.4], 0.32, 18);
  const pin = (map, wide, high, x, y, z, yaw, tilt) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(wide, high, 0.002), std({ map, roughness: 0.85 }, { porous: 0.5 }));
    m.position.set(x, y, z); m.rotation.set(0, yaw, tilt, 'YXZ'); m.receiveShadow = true; scene.add(m);
  };
  pin(drawings[0](), 0.4, 0.3, 2.35, 1.72, z0 + 0.002, 0, 0.04); pin(drawings[1](), 0.4, 0.3, 2.9, 1.6, z0 + 0.002, 0, -0.05); pin(drawings[2](), 0.4, 0.3, x1 - 0.002, 1.62, -0.45, -Math.PI / 2, 0.03);
  for (const [x, y] of [[2.35, 1.855], [2.9, 1.735]]) red.push(bead(0.009, x, y, z0 + 0.008)); yellow.push(bead(0.009, x1 - 0.008, 1.755, -0.45));
  pin(chart(), 0.128, 0.9, x0 + 0.003, 1.41, 2.2, Math.PI / 2, 0);
  scene.add(painted(K, [['#f2efe6', white], ['#c9382b', red], ['#3a78ad', blue], ['#efb428', yellow], ['#4b9a5c', green]], { roughness: 0.45 }, { porous: 0.2 }));

  // --- window, door, pipe, light
  K.addWindow(); const door = K.addDoor(), valve = K.addPipe(), grate = K.addDrain(), { sun, sky } = K.addDaylight();
  const lx = 0.6, lz = 0.7, ly = 2.42, bulb = K.addBulb(0xffd3a0, 9, lx, ly - 0.32, lz);
  const shade = new THREE.SphereGeometry(0.21, 40, 28), q = shade.attributes.position;   // a paper lantern
  for (let i = 0; i < q.count; i++) { const k = 1 + 0.012 * Math.cos((q.getY(i) / 0.21) * 44); q.setXYZ(i, q.getX(i) * k, q.getY(i) * 0.92, q.getZ(i) * k); }
  shade.computeVertexNormals();
  const lamp = new THREE.Mesh(shade, std({ color: 0xfff4de, roughness: 0.9, emissive: 0xffc98a, emissiveIntensity: 0.55 }, { porous: 0.3 }));
  lamp.position.set(lx, ly, lz); scene.add(lamp); K.cyl(0.004, h - ly - 0.19, paint, lx, (h + ly + 0.19) / 2, lz).castShadow = false; K.cyl(0.05, 0.02, paint, lx, h - 0.01, lz);

  await Promise.all([K.outside, K.load(['wall_clock'])]);
  put('wall_clock', 0.6, 2.1, z1 - 0.002, Math.PI);
  return { sun, sky, bulb, door, valve, grate, prop };
}
