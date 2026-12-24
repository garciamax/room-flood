import * as THREE from 'three';
import { ROOM, WELL, DOOR, WINDOW, PIPE, STEPS, RAMPS } from '../../config.js';
import { makeKit } from '../../kit.js';

export async function build(scene, renderer) {
  const K = await makeKit(scene, renderer), { std, surf, box, cyl, put, prop } = K, { paint, copper, brass, steel, dark, conc } = K.mats;
  const flat = (k) => new THREE.Vector2(k, k);
  const [floor, brick, render, slab, wood, timber] = await Promise.all([
    surf('concrete_floor_02', { color: 0xd6d2ca }, { porous: 0.55 }),
    surf('whitewashed_brick', { color: 0xf4ede2 }, { porous: 0.6 }),
    surf('concrete_wall_008', { color: 0xe9e2d2, normalScale: flat(0.6) }, { porous: 0.5 }),
    surf('concrete_wall_008', { color: 0xa9a8a2 }, { porous: 0.55 }),
    surf('brown_planks_09', { color: 0xc4b49e }, { porous: 0.6 }),
    surf('brown_planks_09', { color: 0x9d8b76 }, { porous: 0.6 }),
  ]);
  const iron = std({ color: 0x3b4144, roughness: 0.55, metalness: 0.6 }, { porous: 0.05 });
  const enamel = std({ color: 0xdedacb, roughness: 0.32 }, { porous: 0.05 });
  const bench = std({ color: 0x3f5548, roughness: 0.55 }, { porous: 0.2 });
  const { x0, x1, z0, z1, h } = ROOM, T = 0.24, w = WINDOW, d = DOOR, W = WELL, H = W.h;

  // shell: brick below, plastered stairwell above
  box(x0 - T, x1, -T, 0, z0 - T, z1 + T, floor, 0.5);
  box(x0 - T, x0, 0, h, z0 - T, z1 + T, brick, 0.5); box(x0, x1 + T, 0, h, z1, z1 + T, brick, 0.5);
  box(x0, w.x0, 0, h, z0 - T, z0, brick, 0.5); box(w.x1, x1 + T, 0, h, z0 - T, z0, brick, 0.5);
  box(w.x0, w.x1, 0, w.y0, z0 - T, z0, brick, 0.5); box(w.x0, w.x1, w.y1, h, z0 - T, z0, brick, 0.5);
  box(x1, x1 + 0.12, 0, h, z0, W.z0, brick, 0.5); box(x1, x1 + 0.12, 0, h, W.z0, z1, brick, 0.5);
  box(W.x0 - T, x1 + T, h, H, z1, z1 + T, render, 0.37); box(W.x0 - T, W.x0, h, H, W.z0 - T, z1, render, 0.37); box(W.x0, x1 + T, h, H, W.z0 - T, W.z0, render, 0.37);
  box(x1, x1 + 0.12, h, H, W.z0, d.z0, render, 0.37); box(x1, x1 + 0.12, h, H, d.z1, z1, render, 0.37); box(x1, x1 + 0.12, d.y1, H, d.z0, d.z1, render, 0.37);
  box(W.x0 - T, x1 + T, H, H + T, W.z0 - T, z1 + T, render, 0.37);
  // the floor above: boards on joists, framed around the stairs
  box(x0 - T, W.x0 - T, h, h + T, z0 - T, z1 + T, timber, 0.5); box(W.x0 - T, x1 + T, h, h + T, z0 - T, W.z0 - T, timber, 0.5);
  const jy = h - 0.13;
  for (let x = x0 + 0.3; x < x1; x += 0.6) box(x - 0.026, x + 0.026, jy, h, z0, x > W.x0 - 0.1 ? W.z0 - 0.055 : z1, timber, 0.5);
  box(W.x0 - 0.055, x1, jy, h + 0.01, W.z0 - 0.055, W.z0, timber, 0.5); box(W.x0 - 0.055, W.x0, jy, h + 0.01, W.z0, z1, timber, 0.5);
  // passage behind the door
  box(x1, d.end + T, d.y0 - T, d.y0, d.z0 - 0.01, d.z1 + 0.01, conc); box(x1 + 0.12, d.end + T, d.y0, H, d.z0 - T, d.z0, conc); box(x1 + 0.12, d.end + T, d.y0, H, d.z1, d.z1 + T, conc);
  box(d.end, d.end + T, d.y0, H, d.z0, d.z1, conc); box(x1 + 0.12, d.end, d.y1, d.y1 + T, d.z0, d.z1, conc);

  // stairs: concrete with timber treads (inset 2 cm so spilling water hangs in front of the edge)
  for (const [a, b, c, e, t] of STEPS) { const f = Math.min(x1, b + 0.03); box(a + 0.02, f, 0, t - 0.035, c, e, slab, 0.37); box(a + 0.02, f, t - 0.035, t, c, e, wood, -0.5); }
  const [[a0, a1, c0, c1, t0, t1], [, b1]] = RAMPS;
  const side = new THREE.Shape([[a0, 0], [b1, 0], [b1, t1], [a1, t1], [a0, t0]].map((p) => new THREE.Vector2(...p)));
  const sg = new THREE.ExtrudeGeometry(side, { depth: c1 - c0, bevelEnabled: false }); for (let i = 0, u = sg.attributes.uv; i < u.count; i++) u.setXY(i, u.getX(i) * 0.5, u.getY(i) * 0.5);
  const curb = new THREE.Mesh(sg, brick); curb.position.z = c0; curb.castShadow = curb.receiveShadow = true; scene.add(curb);
  const rail = (xa, ya, xb, yb, z, r, mat) => { const l = Math.hypot(xb - xa, yb - ya); return cyl(r, l, mat, (xa + xb) / 2, (ya + yb) / 2, z, 0, Math.atan2(yb - ya, xb - xa) - Math.PI / 2); };
  const zc = (c0 + c1) / 2, up = 0.42, cap = rail(a0 - 0.01, t0 + 0.012, a1, t1 + 0.012, zc, 0.02, wood); cap.scale.z = 4.4;
  rail(a0 + 0.06, t0 + up + 0.05, a1, t1 + up, zc, 0.021, iron); rail(a1, t1 + up, x1, t1 + up, zc, 0.021, iron);
  for (const x of [0.33, 1.06, 1.79, 2.52, 3.25]) { const y = t0 + (t1 - t0) * (x - a0) / (a1 - a0); cyl(0.013, up, iron, x, y + up / 2, zc); }

  K.addWindow(); const door = K.addDoor(), valve = K.addPipe(), grate = K.addDrain();
  // the window looks out of a shallow light well at ground level
  const gy = w.y0 + 0.22, wx0 = w.x0 - 0.25, wx1 = w.x1 + 0.25, wz = z0 - T - 0.55;
  box(wx0, wx1, w.y0 - 0.3, w.y0 - 0.1, wz, z0 - T, slab, 0.37); box(wx0, wx1, w.y0 - 0.3, gy, wz - 0.12, wz, slab, 0.37);
  box(wx0 - 0.12, wx0, w.y0 - 0.3, gy, wz - 0.12, z0 - T, slab, 0.37); box(wx1, wx1 + 0.12, w.y0 - 0.3, gy, wz - 0.12, z0 - T, slab, 0.37);
  const soil = std({ color: 0x4a4f2c, roughness: 1 }); box(-9, 9, gy - 0.1, gy - 0.02, -14, wz - 0.12, soil); box(-9, wx0 - 0.12, gy - 0.1, gy - 0.02, wz - 0.12, z0 - T, soil); box(wx1 + 0.12, 9, gy - 0.1, gy - 0.02, wz - 0.12, z0 - T, soil);

  // water heater, and the copper that ties it to the burst pipe
  const hx = -3.5, hz = -2.5, py = 2.28;
  cyl(0.3, 1.4, enamel, hx, 0.8, hz); for (const y of [0.1, 1.5]) cyl(0.306, 0.025, steel, hx, y, hz);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.3, 40, 12, 0, 6.2832, 0, Math.PI / 2), enamel); dome.scale.y = 0.55; dome.position.set(hx, 1.5, hz); dome.castShadow = dome.receiveShadow = true; scene.add(dome);
  for (const a of [0.8, 2.9, 5]) cyl(0.022, 0.1, dark, hx + Math.cos(a) * 0.24, 0.05, hz + Math.sin(a) * 0.24);
  const box2 = box(-0.1, 0.1, 0.3, 0.52, 0.28, 0.33, dark); box2.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.75).add(new THREE.Vector3(hx, 0, hz)); box2.rotation.y = 0.75;
  const dial = cyl(0.03, 0.02, K.mats.red, 0, 0, 0.03, Math.PI / 2, 0, box2); dial.castShadow = false;
  cyl(0.05, h - 1.6, steel, hx, 1.6 + (h - 1.6) / 2, hz);
  const ell = (x, y, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.03, 20, 14), brass); m.position.set(x, y, z); scene.add(m); };
  const run = (x, za, zb, y) => { cyl(0.02, Math.abs(zb - za), copper, x, y, (za + zb) / 2, Math.PI / 2); ell(x, y, za); ell(x, y, zb); };
  const px = PIPE.x; cyl(0.02, py - 1.55, copper, hx - 0.17, 1.55 + (py - 1.55) / 2, hz); rail(px, py, hx - 0.17, py, hz, 0.02, copper); run(px, hz, PIPE.z, py); ell(hx - 0.17, py, hz);
  cyl(0.02, py - 1.61, copper, hx + 0.15, 1.55 + (py - 1.61) / 2, hz); rail(hx + 0.15, py - 0.06, 3.7, py - 0.06, z0 + 0.09, 0.02, copper); run(hx + 0.15, hz, z0 + 0.09, py - 0.06); ell(3.7, py - 0.06, z0 + 0.09); cyl(0.02, h - py + 0.06, copper, 3.7, (h + py - 0.06) / 2, z0 + 0.09);
  // cast-iron waste stack
  cyl(0.06, h, iron, 3.82, h / 2, -2.8); for (const y of [0.25, 1.3, 2.2]) cyl(0.076, 0.09, iron, 3.82, y, -2.8);

  // workbench
  const [bx0, bx1, bz0, bz1, bh] = [3.36, x1, -1.4, 0.6, 0.9];
  box(bx0 + 0.06, bx1, 0.06, bh - 0.06, bz0 + 0.03, bz1 - 0.03, bench); box(bx0 + 0.1, bx1, 0, 0.06, bz0 + 0.05, bz1 - 0.05, dark); box(bx0 - 0.02, bx1, bh - 0.06, bh, bz0, bz1, wood, -0.5);
  for (let i = 0; i < 4; i++) { const a = bz0 + 0.05 + i * 0.475; for (const [y0, y1] of [[0.63, 0.81], [0.09, 0.6]]) { box(bx0 + 0.045, bx0 + 0.06, y0, y1, a, a + 0.465, bench); cyl(0.008, 0.12, steel, bx0 + 0.022, y1 - 0.07, a + 0.2325, Math.PI / 2); } }

  const { sun, sky } = K.addDaylight(), bulb = K.addBulb(0xffdcb4, 12, -0.6, 1.92, 0.5); K.addBulb(0xffd9a8, 5, 3.1, 4.55, 2.45, 2.7);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.09, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd9a8, emissiveIntensity: 3 })); globe.position.set(3.1, H - 0.06, 2.45); scene.add(globe); cyl(0.11, 0.03, iron, 3.1, H - 0.015, 2.45);

  await Promise.all([K.outside, K.load(['worn_metal_rack', 'hanging_industrial_lamp', 'power_box_01', 'metal_tool_chest', 'old_tyre', 'metal_toolbox', 'plastic_crate_01', 'plastic_jerrycan', 'barrel_03', 'lifebuoy', 'wooden_ladder',
    'rubber_duck_toy', 'football', 'wooden_crate_01', 'cardboard_box_01', 'wine_barrel_01', 'wooden_stool_01', 'wooden_bucket_01', 'plastic_bottle_gallon'])]);
  put('worn_metal_rack', 2.06, 0, z0 + 0.3); put('metal_tool_chest', 3.7, bh, -0.78, -Math.PI / 2); put('power_box_01', x1 - 0.05, 1.6, 1.25, -Math.PI / 2);
  put('hanging_industrial_lamp', -0.6, 3.16, 0.5).traverse((o) => { o.castShadow = false; });
  // paint tins on the rack: full, so they stay put under water
  const tin = (x, y, z, r, k, color) => { cyl(r, k, steel, x, y + k / 2, z); cyl(r + 0.001, k * 0.62, std({ color, roughness: 0.5 }, { porous: 0.1 }), x, y + k * 0.46, z); cyl(r + 0.004, 0.012, steel, x, y + k, z); };
  for (const [x, y, z, r, k, c] of [[1.8, 1.4, -2.7, 0.085, 0.19, 0x2f6f73], [2, 1.4, -2.74, 0.085, 0.19, 0xb8452f], [1.9, 1.59, -2.71, 0.085, 0.19, 0xd8d2c0], [2.32, 0.91, -2.68, 0.07, 0.15, 0xd9a441], [2.15, 0.91, -2.75, 0.07, 0.15, 0x4a5f3c], [1.82, 0.42, -2.7, 0.12, 0.27, 0xcfc7b4]]) tin(x, y, z, r, k, c);

  return { sun, sky, bulb, door, valve, grate, prop };
}
