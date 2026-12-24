import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ROOM, DOOR, WINDOW, PIPE, SOLIDS, CUPBOARDS, HUNG } from '../../config.js';
import { makeKit } from '../../kit.js';

export async function build(scene, renderer) {
  const K = await makeKit(scene, renderer), { std, surf, box, cyl, cache, put, prop } = K, { paint, doorPaint, copper, brass, steel, dark, conc } = K.mats;
  const flat = (k) => new THREE.Vector2(k, k);
  const [floor, wall, ceil, tile, wood] = await Promise.all([
    surf('checkered_pavement_tiles', { color: 0xf2ece2 }, { porous: 0.3 }),
    surf('painted_plaster_wall', { color: new THREE.Color(1.3, 1.24, 1.1), normalScale: flat(0.5) }, { porous: 0.55 }),
    surf('painted_plaster_wall', { color: 0xffffff, normalScale: flat(0.25) }),
    surf('long_white_tiles', { color: 0xffffff }, { porous: 0.1 }),
    surf('kitchen_wood', { color: 0xffe9cc }, { porous: 0.5 }),
  ]);
  const sage = std({ color: 0x8a9c80, roughness: 0.45 }, { porous: 0.15 });
  const china = std({ color: 0xf4f2ec, roughness: 0.12 }, { porous: 0 });
  const chrome = std({ color: 0xdde1e2, roughness: 0.13, metalness: 1 }, { porous: 0 });
  const enamel = std({ color: 0xa5301f, roughness: 0.2 }, { porous: 0 });
  const rubber = std({ color: 0x2a2a28, roughness: 0.7 }, { porous: 0.1 });
  doorPaint.color.set(0x5c7f6a);

  const { x0, x1, z0, z1, h } = ROOM, T = 0.24, w = WINDOW, d = DOOR;
  box(x0 - T, d.end + T, -T, 0, z0 - T, z1 + T, floor, 0.5);
  box(x0 - T, x1 + T, h, h + T, z0 - T, z1 + T, ceil, 0.5);
  box(x0 - T, x0, 0, h, z0 - T, z1 + T, wall, 0.5); box(x0, x1 + T, 0, h, z1, z1 + T, wall, 0.5);
  box(x0, w.x0, 0, h, z0 - T, z0, wall, 0.5); box(w.x1, x1 + T, 0, h, z0 - T, z0, wall, 0.5);
  box(w.x0, w.x1, 0, w.y0, z0 - T, z0, wall, 0.5); box(w.x0, w.x1, w.y1, h, z0 - T, z0, wall, 0.5);
  box(x1, x1 + 0.12, 0, h, z0, d.z0, wall, 0.5); box(x1, x1 + 0.12, 0, h, d.z1, z1, wall, 0.5); box(x1, x1 + 0.12, d.y1, h, d.z0, d.z1, wall, 0.5);
  // passage behind the door
  box(x1 + 0.12, d.end + T, 0, h, d.z0 - T, d.z0, conc); box(x1 + 0.12, d.end + T, 0, h, d.z1, d.z1 + T, conc);
  box(d.end, d.end + T, 0, h, d.z0, d.z1, conc); box(x1 + 0.12, d.end, d.y1, d.y1 + T, d.z0, d.z1, conc);

  // Joinery: everything of one material becomes one mesh.
  const parts = new Map(), keep = (mat, g) => { g = g.index ? g.toNonIndexed() : g; parts.has(mat) ? parts.get(mat).push(g) : parts.set(mat, [g]); };
  const bar = (mat, a, b, c, e, f, g) => keep(mat, new THREE.BoxGeometry(b - a, e - c, Math.abs(g - f)).translate((a + b) / 2, (c + e) / 2, (f + g) / 2));
  const merge = (list, mat, parent) => { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };

  // A framed door or drawer front lying in the plane z and facing s (1: into the room, -1: towards the window).
  // knob: where it sits across the door, 0 to 1, and its height.
  const front = (a, b, c, e, z, s, knob) => {
    a += 0.0025; b -= 0.0025; c += 0.0025; e -= 0.0025; const f = Math.min(0.06, (e - c) * 0.24), o = z + s * 0.021;
    bar(sage, a, b, c, e, z, z + s * 0.011); bar(sage, a, a + f, c, e, z, o); bar(sage, b - f, b, c, e, z, o); bar(sage, a, b, c, c + f, z, o); bar(sage, a, b, e - f, e, z, o);
    const kx = a + (b - a) * knob[0], ky = knob[1];
    keep(brass, new THREE.SphereGeometry(0.0145, 16, 12).translate(kx, ky, o + s * 0.022)); keep(brass, new THREE.CylinderGeometry(0.006, 0.008, 0.02, 12).rotateX(Math.PI / 2).translate(kx, ky, o + s * 0.008));
  };
  // Base units between a and b, n of them: a drawer over a door, or doors only below `top`.
  const units = (a, b, n, z, s, top = 0.86, drawers = true) => {
    for (let i = 0; i < n; i++) {
      const p = a + ((b - a) * i) / n, q = a + ((b - a) * (i + 1)) / n, split = drawers ? top - 0.17 : top;
      if (drawers) front(p, q, split, top, z, s, [0.5, top - 0.085]);
      front(p, q, 0.1, split, z, s, [i % 2 ? 0.1 : 0.9, split - 0.12]);
    }
  };

  // --- worktops. Fronts are set back 2 cm so water spilling over hangs in front of them.
  const solid = (n) => SOLIDS.find((s) => s.name === n).box, top = 0.9, thick = 0.038;
  const [sx0, sx1, sz0, sz1, sb] = solid('sink'), [lx0, lx1, , cz] = solid('left'), [mx0] = solid('middle'), [, rx1] = solid('right'), cf = cz - 0.02, face = cz - 0.065;
  const slab = (a, b, c, e) => box(a, b, top - thick, top, c, e, wood, 0.8);
  slab(lx0, lx1, z0, cf); slab(mx0, sx0 - 0.04, z0, cf); slab(sx1 + 0.04, rx1 - 0.015, z0, cf); slab(sx0 - 0.04, sx1 + 0.04, z0, sz0);
  bar(sage, lx0, lx1 - 0.004, 0.1, top - thick, z0, face); bar(sage, mx0 + 0.004, sx0 - 0.04, 0.1, top - thick, z0, face); bar(sage, sx0 - 0.04, sx1 + 0.04, 0.1, sb - 0.05, z0, face); bar(sage, sx1 + 0.04, rx1 - 0.02, 0.1, top - thick, z0, face);
  bar(dark, lx0, lx1 - 0.01, 0, 0.1, z0, face - 0.05); bar(dark, mx0 + 0.01, rx1 - 0.03, 0, 0.1, z0, face - 0.05);
  units(lx0, lx1 - 0.004, 3, face, 1); units(mx0 + 0.004, sx0 - 0.04, 4, face, 1); units(sx1 + 0.04, rx1 - 0.02, 3, face, 1); units(sx0 - 0.04, sx1 + 0.04, 2, face, 1, sb - 0.05, false);

  // the sink: a deep ceramic one with its front showing
  const rim = 0.04;
  for (const b of [[sx0 - rim, sx0, sb - 0.05, top + 0.002, sz0, cf], [sx1, sx1 + rim, sb - 0.05, top + 0.002, sz0, cf], [sx0, sx1, sb - 0.05, top + 0.002, sz1, cf], [sx0, sx1, top - thick, top + 0.002, sz0 - 0.012, sz0], [sx0, sx1, sb - 0.05, top - thick, sz0 - 0.012, sz0], [sx0, sx1, sb - 0.05, sb, sz0, sz1]]) bar(china, ...b);
  cyl(0.032, 0.004, chrome, (sx0 + sx1) / 2, sb + 0.002, (sz0 + sz1) / 2); cyl(0.02, 0.005, dark, (sx0 + sx1) / 2, sb + 0.0025, (sz0 + sz1) / 2);

  // the island
  const [ix0, ix1, iz0, iz1] = solid('island');
  box(ix0 + 0.02, ix1 - 0.02, top - thick, top, iz0 + 0.02, iz1 - 0.02, wood, 0.8);
  bar(sage, ix0 + 0.06, ix1 - 0.06, 0.1, top - thick, iz0 + 0.065, iz1 - 0.065); bar(dark, ix0 + 0.1, ix1 - 0.1, 0, 0.1, iz0 + 0.11, iz1 - 0.11);
  units(ix0 + 0.06, ix1 - 0.06, 3, iz0 + 0.065, -1);
  for (let i = 0; i < 3; i++) { const a = ix0 + 0.06 + ((ix1 - ix0 - 0.12) * i) / 3, b = a + (ix1 - ix0 - 0.12) / 3, z = iz1 - 0.065; for (const q of [[a, b, 0.1, 0.18], [a, b, 0.78, top - thick], [a, a + 0.05, 0.1, 0.86], [b - 0.05, b, 0.1, 0.86]]) bar(sage, ...q, z, z + 0.014); }

  // --- wall cupboards up to the ceiling, and the boxed-in hood over the stove
  const [hood, ...cups] = CUPBOARDS;
  for (const [a, b, y0, , c, e] of cups) {
    bar(sage, a, b, y0, h, c, e - 0.021); bar(sage, a, b, h - 0.07, h, c, e + 0.012); bar(sage, a, b, h - 0.045, h, c, e + 0.03); bar(sage, a, b, y0 - 0.03, y0, e - 0.045, e - 0.021);
    const n = Math.max(1, Math.round((b - a) / 0.45)); for (let i = 0; i < n; i++) { const p = a + ((b - a) * i) / n, q = p + (b - a) / n, k = i % 2 ? 0.1 : 0.9; front(p, q, y0, 2.2, e - 0.021, 1, [k, y0 + 0.12]); front(p, q, 2.2, h - 0.07, e - 0.021, 1, [k, 2.27]); }
  }
  { const [a, b, y0, , c, e] = hood; box(a + 0.03, b - 0.03, y0 + 0.13, h, c, e - 0.03, wall, 0.5); box(a, b, y0, y0 + 0.13, c, e, wood, 0.8); bar(steel, a + 0.05, b - 0.05, y0 - 0.006, y0, c + 0.05, e - 0.05); }

  // --- tiles behind the worktop
  const ty = CUPBOARDS[1][2], tz = z0 + 0.012, ts = 1 / 1.27, c7 = 0.07;
  box(x0, w.x0 - c7, top, ty, z0, tz, tile, ts); box(w.x1 + c7, rx1 - 0.015, top, ty, z0, tz, tile, ts); box(w.x0 - c7, w.x1 + c7, top, w.y0 - 0.034, z0, tz, tile, ts); box(hood[0], hood[1], ty, hood[2], z0, tz, tile, ts);
  for (const [a, b, c, e] of [[rx1 + 0.05, x1, z0, z0 + 0.018], [x0, x1, z1 - 0.018, z1], [x0, x0 + 0.018, cz, z1], [x1 - 0.018, x1, z0, d.z0 - c7], [x1 - 0.018, x1, d.z1 + c7, z1]]) bar(paint, a, b, 0, 0.12, c, e);

  // a shelf on the opposite wall
  const [[ha, hb, hy, ht, hc, he]] = HUNG; box(ha, hb, hy, ht, hc, he, wood, 1.6); for (const x of [ha + 0.2, hb - 0.2]) { bar(brass, x - 0.008, x + 0.008, hy - 0.16, hy, he - 0.008, he); bar(brass, x - 0.008, x + 0.008, hy - 0.008, hy, hc + 0.03, he); }

  // --- plumbing: a copper feed along the tiles, the stopcock, and the stump the tap was torn off
  const { x: px, z: pz, wheel } = PIPE, fz = z0 + 0.035, fy = 0.965;
  const rod = (r, a, b, mat = copper) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); keep(mat, new THREE.CylinderGeometry(r, r, A.distanceTo(B), 24).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())).translate(...A.add(B).multiplyScalar(0.5).toArray())); };
  const ball = (r, x, y, z, mat = brass) => keep(mat, new THREE.SphereGeometry(r, 20, 14).translate(x, y, z));
  rod(0.011, [wheel[0], top, fz], [wheel[0], wheel[1], fz]); rod(0.011, [wheel[0], wheel[1], fz], [wheel[0] + 0.11, wheel[1], fz]); rod(0.011, [wheel[0] + 0.11, wheel[1], fz], [wheel[0] + 0.11, fy, fz]); rod(0.011, [wheel[0] + 0.11, fy, fz], [px, fy, fz]); rod(0.011, [px, fy, fz], [px, fy, pz]);
  for (const [x, y] of [[wheel[0] + 0.11, wheel[1]], [wheel[0] + 0.11, fy], [px, fy]]) ball(0.016, x, y, fz); ball(0.024, wheel[0], wheel[1], fz);
  for (const x of [wheel[0] + 0.45, wheel[0] + 1, px + 0.02 - 0.2]) rod(0.015, [x - 0.008, fy, fz], [x + 0.008, fy, fz], brass);
  const valve = K.addWheel(wheel[0], wheel[1], wheel[2]); valve.rotation.y = 0; valve.scale.setScalar(0.75);
  keep(chrome, new THREE.CylinderGeometry(0.03, 0.036, 0.012, 32).translate(px, top + 0.006, pz)); keep(chrome, new THREE.CylinderGeometry(0.019, 0.021, 0.07, 32, 1, true).translate(px, top + 0.045, pz)); keep(dark, new THREE.CylinderGeometry(0.0185, 0.0185, 0.05, 24).translate(px, top + 0.044, pz));
  for (const s of [-1, 1]) {                       // hot and cold
    const x = px + s * 0.13; keep(chrome, new THREE.CylinderGeometry(0.02, 0.026, 0.05, 28).translate(x, top + 0.025, pz)); ball(0.017, x, top + 0.058, pz, s < 0 ? K.mats.red : china);
    for (const a of [0.5, 2.07]) rod(0.0065, [x - Math.cos(a) * 0.034, top + 0.058, pz - Math.sin(a) * 0.034], [x + Math.cos(a) * 0.034, top + 0.058, pz + Math.sin(a) * 0.034], chrome);
  }
  for (const [mat, list] of parts) merge(list, mat, scene);

  K.addWindow(); const door = K.addDoor(), grate = K.addDrain();
  const { sun, sky } = K.addDaylight(), lx = (ix0 + ix1) / 2, lz = (iz0 + iz1) / 2, bulb = K.addBulb(0xffcf95, 9, lx, h - 0.98, lz);

  // --- things that float (or do not). The tap that came off:
  const tap = (cache.torn_tap = new THREE.Group()), neck = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 0.16, 0], [0, 0.24, 0.02], [0, 0.29, 0.08], [0, 0.29, 0.14], [0, 0.24, 0.19], [0, 0.2, 0.195]].map((p) => new THREE.Vector3(...p)));
  merge([new THREE.TubeGeometry(neck, 48, 0.013, 16), new THREE.CylinderGeometry(0.019, 0.019, 0.05, 24).translate(0, 0.02, 0), new THREE.CylinderGeometry(0.017, 0.017, 0.022, 24).translate(0, 0.195, 0.195)], chrome, tap);

  const fridge = (cache.fridge = new THREE.Group()), rb = (a, b, c, r, x, y, z) => new RoundedBoxGeometry(a, b, c, 5, r).translate(x, y, z), fw = 0.62, split = 0.41;
  merge([rb(fw, 1.58, 0.55, 0.05, 0, 0.83, -0.05), rb(fw, 1.58 - split - 0.012, 0.09, 0.04, 0, 0.04 + (1.58 - split - 0.012) / 2, 0.275), rb(fw, split, 0.09, 0.04, 0, 1.62 - split / 2, 0.275)], enamel, fridge);
  merge([new THREE.BoxGeometry(fw - 0.07, 1.5, 0.012).translate(0, 0.83, 0.228), new THREE.BoxGeometry(fw - 0.1, 0.04, 0.4).translate(0, 0.02, -0.04)], rubber, fridge);
  const pull = (y0, y1) => [new THREE.CapsuleGeometry(0.012, y1 - y0, 6, 16).translate(-0.235, (y0 + y1) / 2, 0.362), ...[y0, y1].map((y) => new THREE.CylinderGeometry(0.009, 0.012, 0.045, 14).rotateX(Math.PI / 2).translate(-0.235, y, 0.338))].map((g) => (g.index ? g.toNonIndexed() : g));
  merge([...pull(0.8, 1.1), ...pull(1.27, 1.42), new THREE.CapsuleGeometry(0.008, 0.13, 4, 12).rotateZ(Math.PI / 2).translate(0.15, 1.5, 0.32).toNonIndexed()], chrome, fridge);
  const coil = []; for (let i = 0; i < 13; i++) coil.push(new THREE.CylinderGeometry(0.005, 0.005, fw - 0.12, 8).rotateZ(Math.PI / 2).translate(0, 0.35 + i * 0.09, -0.334)); for (const s of [-1, 1]) coil.push(new THREE.CylinderGeometry(0.006, 0.006, 1.12, 8).translate(s * (fw / 2 - 0.06), 0.89, -0.334)); merge(coil, dark, fridge);

  await Promise.all([K.outside, K.load(['electric_stove', 'painted_wooden_cabinet_02', 'modern_ceiling_lamp_01', 'wall_clock', 'hanging_picture_frame_01', 'food_apple_01', 'lemon', 'pot_enamel_01', 'brass_pan_01', 'jug_01', 'wooden_cutting_board', 'wooden_spoon', 'bar_chair_round_01', 'long_life_food', 'tea_set_01',
    'painted_wooden_chair_01', 'wooden_table_02', 'rubber_duck_toy', 'cardboard_box_01', 'wicker_basket_01', 'plastic_bottle_gallon', 'potted_plant_02', 'potted_plant_04'])]);
  // single pieces out of the sets
  const pick = (name, set, ...nodes) => { const g = (cache[name] = new THREE.Group()), o = cache[set].getObjectByName(nodes[0]).position; for (const n of nodes) { const m = cache[set].getObjectByName(n).clone(); m.position.sub(o); g.add(m); } };
  pick('milk', 'long_life_food', 'long_life_food_milk'); pick('beans', 'long_life_food', 'long_life_food_beans'); pick('tomatoes', 'long_life_food', 'long_life_food_tomatoes');
  pick('cup', 'tea_set_01', 'tea_set_01_cup_small_01'); pick('plate', 'tea_set_01', 'tea_set_01_plate_large_circular_03'); pick('teapot', 'tea_set_01', 'tea_set_01_teapot_01', 'tea_set_01_teapot_01_lid');

  const [ax, bx] = solid('stove'); put('electric_stove', (ax + bx) / 2, 0, z0 + 0.335);
  const dr = solid('dresser'); put('painted_wooden_cabinet_02', x1 - 0.35, 0, (dr[2] + dr[3]) / 2, -Math.PI / 2);
  put('modern_ceiling_lamp_01', lx, h - 1.17, lz).traverse((o) => { o.castShadow = false; });
  put('wall_clock', 3.15, 1.75, z0); put('hanging_picture_frame_01', x0 + 0.005, 1.6, 1.2, Math.PI / 2); put('hanging_picture_frame_01', 1.5, 1.6, z1 - 0.005, Math.PI);
  // crockery that is too heavy to float
  const c = (dr[2] + dr[3]) / 2;
  for (const [n, x, y, z, a] of [['plate', 3.8, 1.579, c - 0.24, 0], ['plate', 3.8, 1.594, c - 0.24, 1], ['plate', 3.8, 1.609, c - 0.24, 2], ['teapot', 3.8, 1.579, c + 0.1, -2], ['cup', 3.78, 1.893, c - 0.25, -1], ['cup', 3.79, 1.893, c - 0.08, -1.4], ['cup', 3.78, 1.893, c + 0.1, -0.9], ['cup', 3.8, 1.893, c + 0.27, -1.2], ['jug_01', 3.78, 1.166, c + 0.2, -2.2], ['pot_enamel_01', 3.76, 1.166, c - 0.18, 1.4], ['plate', 3.8, 2.188, c + 0.15, 0], ['plate', 3.8, 2.203, c + 0.15, 1],
    ['jug_01', ha + 0.35, ht, he - 0.11, 2.6], ['beans', ha + 0.68, ht, he - 0.1, 3.3], ['tomatoes', ha + 0.82, ht, he - 0.1, 2.9], ['tomatoes', ha + 0.96, ht, he - 0.11, 3.6], ['teapot', hb - 0.35, ht, he - 0.1, 2]]) put(n, x, y, z, a);

  // The scanned frames hold placeholder posters, so print something for them: half a lemon.
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 720; const k = cv.getContext('2d'), disc = (r, f) => { k.fillStyle = f; k.beginPath(); k.arc(256, 350, r, 0, 7); k.fill(); };
  k.fillStyle = '#4f8f8b'; k.fillRect(0, 0, 512, 720); k.translate(256, 0); k.scale(0.68, 1); k.translate(-256, 0);   // the frame shows it wider than it is
  disc(186, '#e8b41c'); disc(170, '#fbf3d2');
  for (let i = 0; i < 9; i++) { k.save(); k.translate(256, 350); k.rotate((i * Math.PI * 2) / 9); k.fillStyle = i % 2 ? '#f6d24a' : '#f3c936'; k.strokeStyle = k.fillStyle; k.lineJoin = 'round'; k.lineWidth = 16; k.beginPath(); k.moveTo(0, -34); k.lineTo(40, -136); k.quadraticCurveTo(0, -154, -40, -136); k.closePath(); k.fill(); k.stroke(); k.restore(); }
  k.fillStyle = '#fbf3d2'; k.font = '600 54px Avenir Next, Segoe UI, sans-serif'; k.textAlign = 'center'; k.fillText('LEMON', 256, 640);
  const art = new THREE.CanvasTexture(cv); art.colorSpace = THREE.SRGBColorSpace; art.flipY = false; art.anisotropy = 8;
  cache.hanging_picture_frame_01.traverse((o) => { if (/artwork/.test(o.material?.name)) { o.material.map = art; o.material.needsUpdate = true; } });

  return { sun, sky, bulb, door, valve, grate, prop };
}
