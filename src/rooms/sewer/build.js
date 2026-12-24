import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ROOM, VAULT, DOOR, WINDOW, PIPE, STEPS, BANKS, SOLIDS, vaultAt } from '../../config.js';
import { makeKit } from '../../kit.js';

export async function build(scene, renderer) {
  const K = await makeKit(scene, renderer), { std, surf, box, cyl, put, prop, cache } = K, { steel, dark } = K.mats;
  const flat = (k) => new THREE.Vector2(k, k), B = 1 / 1.5;   // bricks: metres to texture
  const [brick, vault, tunnel, slab, stone, bed, rust] = await Promise.all([
    surf('factory_brick', { color: 0xc9bcae }, { porous: 0.6, grime: 1.15 }),
    surf('factory_brick', { color: 0xb3a698 }, { porous: 0.6, grime: 0.9 }),
    surf('factory_brick', { color: 0x8d8a80 }, { porous: 0.6, grime: 1.7 }),
    surf('concrete_floor_02', { color: 0xa9a69b }, { porous: 0.55, grime: 0.45 }),
    surf('concrete_wall_008', { color: 0xa7a294 }, { porous: 0.55, grime: 1.15 }),
    surf('concrete_floor_02', { color: 0x7d7a68 }, { porous: 0.5, grime: 0.5 }),
    surf('rusty_metal_04', { color: 0xd8cfc6, metalness: 0.35, normalScale: flat(0.8) }, { porous: 0.15, grime: 0.7 }),
  ]);
  const iron = std({ color: 0x2f3233, roughness: 0.6, metalness: 0.7 }, { porous: 0.05 });
  const { x0, x1, z0, z1, h } = ROOM, T = 0.24, w = WINDOW, d = DOOR, dz = d.z1, S = VAULT.spring;
  const add = (g, mat, cast = true) => { const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m; };

  // A profile [z, y] pulled along x, seen from the side its normals point to: right of travel when turn is 1.
  const strip = (pts, xa, xb, mat, s, turn = 1, v = 0) => {
    const pos = [], nor = [], uv = [], idx = [], seg = pts.slice(1).map(([z, y], i) => { const a = z - pts[i][0], b = y - pts[i][1], l = Math.hypot(a, b); return { l, z: (b / l) * turn, y: (-a / l) * turn }; });
    seg.forEach((e, i) => {
      const soft = (o) => (o && o.z * e.z + o.y * e.y > 0.8 ? [e.z + o.z, e.y + o.y] : [e.z, e.y]), n = pos.length / 3;   // smooth along curves, sharp at corners
      for (const [p, near, at] of [[pts[i], seg[i - 1], v], [pts[i + 1], seg[i + 1], v + e.l]]) { const [nz, ny] = soft(near), l = Math.hypot(nz, ny); for (const x of [xa, xb]) { pos.push(x, p[1], p[0]); nor.push(0, ny / l, nz / l); uv.push(x * s, at * s); } }
      idx.push(...(turn < 0 ? [n, n + 2, n + 1, n + 1, n + 2, n + 3] : [n, n + 1, n + 2, n + 1, n + 3, n + 2])); v += e.l;
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    return add(g, mat);
  };
  // Dressed stones around an arch, each a separate wedge. c: springing height, r: inner radius.
  const stones = (n, cy, r, width, depth, x, mat, from = 0, to = Math.PI) => {
    const gs = [], gap = 0.006 / r;
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * i) / n + gap, b = from + ((to - from) * (i + 1)) / n - gap, o = r + width + (i % 2 ? 0 : 0.035), p = (q, t) => new THREE.Vector2(Math.cos(t) * q, Math.sin(t) * q), m = (a + b) / 2;
      const g = new THREE.ExtrudeGeometry(new THREE.Shape([p(r, a), p(o, a), p(o, m), p(o, b), p(r, b), p(r, m)]), { depth, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1 });
      const u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getX(k) * 0.4 + i * 0.37, u.getY(k) * 0.4 + i * 0.21); gs.push(g);
    }
    const m = add(mergeGeometries(gs), mat); m.rotation.y = Math.PI / 2; m.position.set(x, cy, 0); return m;
  };

  // shell: side walls, the vault with a hole for the grate, and flat ends
  box(x0 - T, d.end + T, -T, 0, z0 - T, z1 + T, bed, 0.5);
  box(x0 - T, x1 + T, 0, S, z0 - T, z0, brick, B); box(x0 - T, x1 + T, 0, S, z1, z1 + T, brick, B);
  const arc = (a, b, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [Math.cos(t) * z1, S + Math.sin(t) * (h - S)]; });
  // Beside the grate the vault reuses the same points and courses, so the pieces meet without a crack; the curb hides the raw edge.
  const whole = arc(0, Math.PI, 64), south = whole.filter(([z]) => z >= w.z1), north = whole.filter(([z]) => z <= w.z0), skip = whole.slice(1, whole.length - north.length + 1).reduce((l, [z, y], i) => l + Math.hypot(z - whole[i][0], y - whole[i][1]), 0);
  strip(whole, x0 - 0.05, w.x0, vault, B, -1); strip(whole, w.x1, x1 + 0.05, vault, B, -1);
  strip(south, w.x0, w.x1, vault, B, -1); strip(north, w.x0, w.x1, vault, B, -1, skip);
  box(x0 - T, x0, 0, h + 0.1, z0, z1, brick, B);
  const face = new THREE.Shape([[z0, 0], [z1, 0], [z1, h + 0.1], [z0, h + 0.1]].map((p) => new THREE.Vector2(...p))), cy = d.y1 - dz;
  const mouth = [[-dz, d.y0], [dz, d.y0], ...Array.from({ length: 33 }, (_, i) => [Math.cos((i / 32) * Math.PI) * dz, cy + Math.sin((i / 32) * Math.PI) * dz])];
  face.holes.push(new THREE.Path([...mouth].reverse().map((p) => new THREE.Vector2(...p))));
  const fg = new THREE.ShapeGeometry(face), fu = fg.attributes.uv; for (let i = 0; i < fu.count; i++) fu.setXY(i, fu.getX(i) * B, fu.getY(i) * B);
  const east = add(fg, brick); east.rotation.y = -Math.PI / 2; east.position.x = x1;
  // flooded culvert behind the gate
  strip([...mouth, mouth[0]], x1 - 0.01, d.end + 0.02, tunnel, B, -1); box(d.end, d.end + T, 0, h, d.z0 - T, d.z1 + T, dark);

  // piers and ribs that carry the vault
  for (const { box: [a, b, c, e, t] } of SOLIDS) box(a, b, 0, t, c, e, stone, 0.4);
  for (const x of [-1.9, 1.9]) {
    const inner = Array.from({ length: 65 }, (_, i) => { const t = (i / 64) * Math.PI; return [Math.cos(t) * (z1 - 0.12), S + Math.sin(t) * (h - S - 0.12)]; });
    strip(inner, x - 0.183, x + 0.183, stone, 0.4, -1);
    const cheek = new THREE.Shape(), outer = arc(0, Math.PI, 64); cheek.setFromPoints([...outer, ...[...inner].reverse()].map((p) => new THREE.Vector2(...p)));
    for (const s of [-1, 1]) { const g = new THREE.ShapeGeometry(cheek), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 0.4, u.getY(i) * 0.4); const m = add(g, stone); m.rotation.y = (s * Math.PI) / 2; m.position.x = x + s * 0.18; }
  }

  // walkways: brick with a coping slab (inset 2 cm so spilling water hangs in front of the edge)
  for (const [a, b, c, e, t] of STEPS) {
    const c1 = c > 0 ? c + 0.02 : c, e1 = e < 0 ? e - 0.02 : e;
    const a1 = a === x0 ? a - 0.05 : a, b1 = b === x1 ? b + 0.05 : b;   // run into the end walls
    box(a1, b1, 0, t - 0.09, c1 + (c > 0 ? 0.015 : 0), e1 - (e < 0 ? 0.015 : 0), brick, B); box(a1, b1, t - 0.09, t, c1, e1, slab, 0.5);
  }
  for (let x = x0 + 0.8; x < x1; x += 0.8) for (const s of [-1, 1]) if (!STEPS.some(([a, b, c, , t]) => t < 0.5 && Math.sign(c) === s && x > a && x < b)) { const m = box(x - 0.004, x + 0.004, 0.45, 0.5515, s > 0 ? 0.918 : -1.28, s > 0 ? 1.28 : -0.918, dark); m.castShadow = false; }
  const foot = BANKS.filter(([, , c]) => c > 0), rise = [[foot[0][2], foot[0][4]], ...foot.map((f) => [f[3], f[5]])]; rise.push([rise.at(-1)[0] + 0.05, rise.at(-1)[1]]);
  strip(rise, x0 - 0.05, x1 + 0.05, bed, 0.5, -1); strip(rise.map(([z, y]) => [-z, y]), x0 - 0.05, x1 + 0.05, bed, 0.5, 1);

  // the grate: a short shaft up to the street
  const top = w.top, lip = w.y - 0.05, q = 0.16;
  box(w.x0 - q, w.x0, lip, top + 0.1, w.z0 - q, w.z1 + q, stone, 0.4); box(w.x1, w.x1 + q, lip, top + 0.1, w.z0 - q, w.z1 + q, stone, 0.4);
  box(w.x0, w.x1, lip, top + 0.1, w.z0 - q, w.z0, stone, 0.4); box(w.x0, w.x1, lip, top + 0.1, w.z1, w.z1 + q, stone, 0.4);
  // the street itself, which keeps the sun off the thin vault
  box(x0 - T, w.x0 - q, top, top + 0.1, z0 - T, z1 + T, dark); box(w.x1 + q, d.end + T, top, top + 0.1, z0 - T, z1 + T, dark); box(w.x0 - q, w.x1 + q, top, top + 0.1, z0 - T, w.z0 - q, dark); box(w.x0 - q, w.x1 + q, top, top + 0.1, w.z1 + q, z1 + T, dark);
  const pitch = (w.x1 - w.x0) / w.bars, bars = [];
  for (let i = 0; i <= w.bars; i++) { const g = new THREE.BoxGeometry(w.bar, 0.05, w.z1 - w.z0); g.translate(w.x0 + i * pitch, top, 0); bars.push(g); }
  for (const z of [-0.17, 0.17]) { const g = new THREE.BoxGeometry(w.x1 - w.x0, 0.03, 0.02); g.translate(0, top - 0.02, z); bars.push(g); }
  add(mergeGeometries(bars), iron);

  box(x1 - 0.17, x1 + 0.02, 0, d.y0, -dz - 0.16, dz + 0.16, stone, 0.4);   // sill
  // sluice gate: a rusted plate in guide rails that lifts through a slot in the vault
  const gx = x1 - 0.13, gw = dz + 0.17, gh = d.y1 - d.y0 + 0.12, door = new THREE.Group(); door.position.set(gx, d.y0, 0); scene.add(door);
  box(-0.012, 0.025, -0.02, gh, -gw, gw, rust, 1, door);
  for (const y of [0.05, 0.68, 1.31, gh - 0.07]) { box(-0.075, -0.012, y - 0.03, y + 0.03, -gw, gw, rust, 1, door); }
  for (const z of [-0.5, 0, 0.5]) box(-0.055, -0.012, 0, gh - 0.05, z - 0.025, z + 0.025, rust, 1, door);
  const bolts = []; for (const y of [0.05, 0.68, 1.31, gh - 0.07]) for (let i = 0; i < 9; i++) { const g = new THREE.CylinderGeometry(0.014, 0.014, 0.014, 6); g.rotateZ(Math.PI / 2); g.translate(-0.08, y, -gw + 0.09 + (i * (gw - 0.09)) / 4); bolts.push(g); }
  const bm = new THREE.Mesh(mergeGeometries(bolts), iron); bm.castShadow = bm.receiveShadow = true; door.add(bm);
  cyl(0.032, 2.2, steel, -0.02, gh + 1.1, 0, 0, 0, door); box(-0.09, 0.02, gh - 0.04, gh + 0.12, -0.1, 0.1, iron, 1, door);
  const rail = vaultAt(gw) + 0.05; for (const s of [-1, 1]) { const a = s * (gw - 0.03), b = s * (gw + 0.06), lo = Math.min(a, b), hi = Math.max(a, b); box(gx - 0.075, gx - 0.035, 0.18, rail, lo, hi, iron); box(gx - 0.075, x1, 0.18, rail, s * (gw + 0.04) - 0.025, s * (gw + 0.04) + 0.025, iron); }
  stones(15, cy, dz + 0.001, 0.24, 0.05, x1 - 0.056, stone);
  for (const s of [-1, 1]) for (let y = 0.58, i = 0; y < cy - 0.05; y += 0.29, i++) box(x1 - 0.056, x1, y, Math.min(y + 0.283, cy - 0.006), s > 0 ? dz : -dz - (i % 2 ? 0.24 : 0.3), s > 0 ? dz + (i % 2 ? 0.24 : 0.3) : -dz, stone, 0.4);

  // storm pipe in the far wall, its valve, and the main along the side
  const py = PIPE.burst, R = 0.17, pg = new THREE.CylinderGeometry(R, R, PIPE.x - x0, 40, 1, true), pi = new THREE.CylinderGeometry(R - 0.018, R - 0.018, PIPE.x - x0, 40, 1, true);
  for (const [g, m] of [[pg, rust], [pi, std({ color: 0x1a1512, roughness: 0.8, side: THREE.BackSide }, { porous: 0.1 })]]) { const o = add(g, m); o.rotation.z = Math.PI / 2; o.position.set((x0 + PIPE.x) / 2, py, 0); }
  const lipRing = add(new THREE.TorusGeometry(R - 0.009, 0.011, 10, 48), rust); lipRing.rotation.y = Math.PI / 2; lipRing.position.set(PIPE.x, py, 0);
  const cap = add(new THREE.CircleGeometry(R, 32), dark); cap.rotation.y = Math.PI / 2; cap.position.set(x0 + 0.03, py, 0);
  stones(14, py, R + 0.012, 0.16, 0.04, x0, stone, 0, Math.PI * 2); const col = cyl(R + 0.04, 0.03, rust, x0 + 0.2, py, 0, 0, Math.PI / 2); col.castShadow = true;
  const [vx, vy, vz] = PIPE.wheel, valve = K.addWheel(vx, vy, vz);
  cyl(0.05, 0.16, iron, x0 + 0.05, vy, vz, 0, Math.PI / 2); cyl(0.03, vz - R - 0.1, iron, x0 + 0.05, vy, (vz + R + 0.1) / 2, Math.PI / 2); cyl(0.045, 0.1, iron, x0 + 0.05, vy, R + 0.22, Math.PI / 2);
  const mz = z0 + 0.14, my = 1.51; cyl(0.11, x1 - x0, rust, 0, my, mz, 0, Math.PI / 2);
  for (const x of [-3.3, -0.9, 0.9, 3.1]) { cyl(0.145, 0.05, rust, x, my, mz, 0, Math.PI / 2); box(x + 0.28, x + 0.32, my - 0.17, my - 0.11, z0, mz + 0.08, iron); cyl(0.118, 0.04, iron, x + 0.3, my, mz, 0, Math.PI / 2); }
  // rungs up the end wall
  for (let y = 0.85; y < 2.6; y += 0.3) { cyl(0.011, 0.36, iron, x0 + 0.13, y, -1.75, Math.PI / 2); for (const s of [-1, 1]) cyl(0.011, 0.13, iron, x0 + 0.065, y, -1.75 + s * 0.175, 0, Math.PI / 2); }
  const grate = K.addDrain();

  const { sun, sky } = K.addDaylight(), lamps = [[0, 1.98, z0, 0], [2.9, 1.62, z1, Math.PI], [x0, 1.85, -2.45, Math.PI / 2]];   // the last number is the way it faces
  const [bulb] = lamps.map(([x, y, z, a]) => K.addBulb(0xffc288, 5, x + Math.sin(a) * 0.3, y, z + Math.cos(a) * 0.3));

  await Promise.all([K.outside, K.load(['industrial_wall_lamp', 'Barrel_01', 'trashbag', 'WetFloorSign_01', 'plunger', 'barrel_03', 'old_tyre', 'plastic_crate_01', 'plastic_jerrycan', 'rubber_duck_toy', 'wooden_crate_01', 'cardboard_box_01', 'wooden_bucket_01', 'plastic_bottle_gallon'])]);
  cache.industrial_wall_lamp.traverse((o) => { if (!o.isMesh) return; o.castShadow = false; if (/glass/.test(o.material.name)) Object.assign(o.material, { opacity: 0.35, emissive: new THREE.Color(0xffc288), emissiveIntensity: 2.5 }); else o.material.emissiveIntensity = 12; });
  for (const [x, y, z, a] of lamps) put('industrial_wall_lamp', x + Math.sin(a) * 0.004, y, z + Math.cos(a) * 0.004, a);
  cyl(0.013, x1 - x0, iron, 0, 1.94, z1 - 0.02, 0, Math.PI / 2); cyl(0.013, 0.12, iron, 2.9, 1.89, z1 - 0.02);
  return { sun, sky, bulb, door, valve, grate, prop };
}
