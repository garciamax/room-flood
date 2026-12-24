import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ROOM, DOOR, WINDOW, BASINS, HUNG, SOLIDS } from './config.js';
import { makeKit } from './kit.js';
import { loft, bowl, ringPoint } from './basins.js';
import { glassMaterial } from './glass.js';
import { LITE } from './device.js';

const V = (...a) => new THREE.Vector3(...a);

// Little white hexagons with dark flowers. The pattern repeats every 12 by 12 tiles.
const HEX = 0.05, FW = HEX * 12, FH = HEX * 12 * Math.sqrt(0.75);
function hexFloor(an) {
  const W = LITE ? 512 : 1152, H = Math.round((W * FH) / FW), hgt = new Float32Array(W * H), col = new Uint8ClampedArray(W * H * 4), arm = new Uint8ClampedArray(W * H * 4), nor = new Uint8ClampedArray(W * H * 4);
  const rowH = HEX * Math.sqrt(0.75), rand = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const petal = new Set(); for (const [c, r] of [[3, 3], [9, 9]]) { const o = r & 1; for (const [dc, dr] of [[1, 0], [-1, 0], [o, 1], [o - 1, 1], [o, -1], [o - 1, -1]]) petal.add(`${c + dc},${r + dr}`); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const px = ((x + 0.5) / W) * FW, py = ((y + 0.5) / H) * FH; let best = 1e9, bc = 0, br = 0, e = 0;
    for (let r = Math.floor(py / rowH) - 1; r <= Math.floor(py / rowH) + 1; r++) { const off = ((r + 12) & 1) * 0.5, c = Math.round(px / HEX - 0.5 - off); const dx = px - (c + 0.5 + off) * HEX, dy = py - (r + 0.5) * rowH, d = dx * dx + dy * dy; if (d < best) { best = d; bc = (c + 12) % 12; br = (r + 12) % 12; e = HEX / 2 - Math.max(Math.abs(dx), Math.abs(dx) * 0.5 + Math.abs(dy) * 0.866); } }
    const i = y * W + x, q = i * 4, t = THREE.MathUtils.smoothstep(e, 0.0011, 0.0019), tone = rand(bc + 1, br + 1), dark = petal.has(`${bc},${br}`), k = 0.95 + tone * 0.07, c = dark ? [34, 52, 48] : [233, 229, 219];
    hgt[i] = THREE.MathUtils.smoothstep(e, 0.0008, 0.005) + (rand(x, y) - 0.5) * (t < 0.5 ? 0.12 : 0.004) + (tone - 0.5) * 0.25 * t;
    const n = rand(x * 0.7, y * 1.3) * 10; for (let j = 0; j < 3; j++) col[q + j] = c[j] * k * t + ([150, 144, 132][j] + n) * (1 - t); col[q + 3] = 255;
    arm[q] = 255; arm[q + 1] = (0.1 + tone * 0.07) * 255 * t + 225 * (1 - t); arm[q + 3] = 255;
  }
  const s = (W / 1152) * 2.6; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = (y * W + x) * 4, dx = hgt[y * W + ((x + W - 1) % W)] - hgt[y * W + ((x + 1) % W)], dy = hgt[((y + H - 1) % H) * W + x] - hgt[((y + 1) % H) * W + x], l = Math.hypot(dx * s, dy * s, 1); nor[q] = ((dx * s) / l) * 127 + 128; nor[q + 1] = ((dy * s) / l) * 127 + 128; nor[q + 2] = 127 / l + 128; nor[q + 3] = 255; }
  return [col, nor, arm].map((a, i) => { const t = new THREE.DataTexture(new Uint8Array(a.buffer), W, H); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, an); if (!i) t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1 / FW, 1 / FH); t.needsUpdate = true; return t; });
}

export async function build(scene, renderer) {
  const K = await makeKit(scene, renderer), { std, surf, box, cache, prop } = K, { paint, doorPaint, brass, dark, conc } = K.mats;
  const flat = (k) => new THREE.Vector2(k, k), [map, normalMap, roughnessMap] = hexFloor(renderer.capabilities.getMaxAnisotropy());
  const floor = std({ map, normalMap, roughnessMap, roughness: 1 }, { porous: 0.08 });
  const [wall, ceil, tile, wood, terry] = await Promise.all([
    surf('painted_plaster_wall', { color: new THREE.Color(1.28, 0.86, 0.72), normalScale: flat(0.4) }, { porous: 0.55 }),
    surf('painted_plaster_wall', { color: 0xffffff, normalScale: flat(0.25) }),
    surf('long_white_tiles', { color: 0xffffff }, { porous: 0.1 }),
    surf('kitchen_wood', { color: 0x9a5a38 }, { porous: 0.4 }),
    surf('terry_cloth', { map: null, color: 0xeadfca, side: THREE.DoubleSide }, { porous: 0.6 }),
  ]);
  for (const k of ['normalMap', 'roughnessMap']) terry[k].repeat.set(1 / 0.367, 1 / 0.363);
  const teal = std({ normalMap: terry.normalMap, roughnessMap: terry.roughnessMap, color: 0x2f6b62, side: THREE.DoubleSide }, { porous: 0.6 });
  const china = std({ color: 0xf5f3ee, roughness: 0.09 }, { porous: 0 }), chinaOut = std({ color: 0xf5f3ee, roughness: 0.09 }, { porous: 0, shell: true });
  const bathOut = std({ color: 0x14433c, roughness: 0.22 }, { porous: 0, shell: true }), brassOut = std({ color: 0xc9a254, roughness: 0.28, metalness: 1 }, { porous: 0, shell: true });
  const glaze = std({ color: 0x1d4a42, roughness: 0.12 }, { porous: 0 }), iron = std({ color: 0xe9e4d8, roughness: 0.35 }, { porous: 0 });
  const opal = std({ color: 0xfff4e2, roughness: 0.25, emissive: 0xffd9a8, emissiveIntensity: 1.7 }, { porous: 0 });
  doorPaint.color.set(0x24524a);

  // --- the shell of the room
  const { x0, x1, z0, z1, h } = ROOM, T = 0.24, w = WINDOW, d = DOOR;
  box(x0 - T, d.end + T, -T, 0, z0 - T, z1 + T, floor); box(x0 - T, x1 + T, h, h + T, z0 - T, z1 + T, ceil, 0.5);
  box(x0 - T, x0, 0, h, z0 - T, z1 + T, wall, 0.5); box(x0, x1 + T, 0, h, z1, z1 + T, wall, 0.5);
  box(x0, w.x0, 0, h, z0 - T, z0, wall, 0.5); box(w.x1, x1 + T, 0, h, z0 - T, z0, wall, 0.5); box(w.x0, w.x1, 0, w.y0, z0 - T, z0, wall, 0.5); box(w.x0, w.x1, w.y1, h, z0 - T, z0, wall, 0.5);
  box(x1, x1 + 0.12, 0, h, z0, d.z0, wall, 0.5); box(x1, x1 + 0.12, 0, h, d.z1, z1, wall, 0.5); box(x1, x1 + 0.12, d.y1, h, d.z0, d.z1, wall, 0.5);
  box(x1 + 0.12, d.end + T, 0, h, d.z0 - T, d.z0, conc); box(x1 + 0.12, d.end + T, 0, h, d.z1, d.z1 + T, conc); box(d.end, d.end + T, 0, h, d.z0, d.z1, conc); box(x1 + 0.12, d.end, d.y1, d.y1 + T, d.z0, d.z1, conc);

  // Everything of one material becomes one mesh.
  const parts = new Map(), plain = (g) => (g.index ? g.toNonIndexed() : g), keep = (mat, g) => { g = plain(g); parts.has(mat) ? parts.get(mat).push(g) : parts.set(mat, [g]); };
  const bar = (mat, a, b, c, e, f, g) => keep(mat, new THREE.BoxGeometry(b - a, e - c, Math.abs(g - f)).translate((a + b) / 2, (c + e) / 2, (f + g) / 2));
  const merge = (list, mat, parent) => { const m = new THREE.Mesh(mergeGeometries(list.map(plain)), mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const rod = (mat, r, a, b, r2 = r) => { const A = V(...a), B = V(...b); keep(mat, new THREE.CylinderGeometry(r2, r, A.distanceTo(B), 24).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize())).translate(...A.add(B).multiplyScalar(0.5).toArray())); };
  const tube = (mat, r, pts, seg = 48) => keep(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), false, 'centripetal'), seg, r, 18));
  const ball = (mat, r, x, y, z, sy = 1) => keep(mat, new THREE.SphereGeometry(r, 24, 16).scale(1, sy, 1).translate(x, y, z));
  const lathe = (pts, seg = 40) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), seg);
  const smooth = (pts, n) => new THREE.CatmullRomCurve3(pts.map(([a, b]) => V(a, b, 0)), false, 'centripetal').getSpacedPoints(n).map((p) => [p.x, p.y]);

  // white tiles up to the window sill, with a green line and a rail on top; a green skirting
  const top = w.y0 - 0.035, c7 = 0.07, ts = 1 / 1.27;
  const run = (axis, a, b, at, s) => {               // along a wall from a to b, on the plane `at`, facing s
    const put = (mat, y0, y1, t, k) => { const [p, q] = s > 0 ? [at, at + t] : [at - t, at], r = axis === 'x' ? [a, b, y0, y1, p, q] : [p, q, y0, y1, a, b]; k ? box(...r, mat, k) : bar(mat, ...r); };
    put(tile, 0.14, top, 0.012, ts); put(glaze, 0, 0.14, 0.02); put(glaze, top - 0.12, top - 0.09, 0.0145); put(glaze, top - 0.03, top, 0.024);
  };
  run('x', x0, x1, z0, 1); run('x', x0, x1, z1, -1); run('z', z0, z1, x0, 1); run('z', z0, d.z0 - c7, x1, -1); run('z', d.z1 + c7, z1, x1, -1);
  for (const [a, b, c, e] of [[x0, x1, z0, z0 + 0.05], [x0, x1, z1 - 0.05, z1], [x0, x0 + 0.05, z0, z1], [x1 - 0.05, x1, z0, z1]]) { bar(paint, a, b, h - 0.05, h, c, e); bar(paint, a === x0 && b === x1 ? a : a === x0 ? a : a + 0.022, a === x0 && b === x1 ? b : a === x0 ? b - 0.022 : b, h - 0.085, h - 0.05, e === z1 ? c + 0.022 : c, c === z0 && e !== z1 ? e - 0.022 : e); }

  const [bath, sink, loo] = BASINS;
  // The inside of a vessel, following exactly what the water stands on.
  const inside = (B, n = 22) => Array.from({ length: n }, (_, i) => { const o = B.wall + B.slope * (1 - Math.cos(((i + 1) / n) * Math.PI / 2)); return [o, bowl(B, o)]; });

  // --- the bath: a cast iron roll-top on feet
  { const B = bath, y = B.rim, end = Math.min(...B.half) - 0.012;
    const out = smooth([[end, 0.165], [0.24, 0.166], [0.15, 0.185], [0.095, 0.26], [0.062, 0.38], [0.045, 0.49], [0.038, y - 0.055]], 40);
    const roll = Array.from({ length: 15 }, (_, i) => { const a = -0.9 + (i / 14) * (Math.PI + 0.9); return [0.035 - Math.cos(a) * 0.035, y - 0.026 + Math.sin(a) * 0.026]; });
    const [skin, lip] = loft(B, [...out, ...roll, ...inside(B), [end, B.floor]], [out.length - 1], 160); keep(bathOut, skin); keep(china, lip);
    const [cx, cz] = B.at; for (const sx of [-1, 1]) for (const sz of [-1, 1]) {      // ball and claw
      const x = cx + sx * 0.56, z = cz + sz * 0.27, C = new THREE.CatmullRomCurve3([[0, 0.29, 0.03], [0, 0.23, 0.055], [0, 0.15, 0.05], [0, 0.09, 0.02], [0, 0.05, 0.022]].map(([a, b, c]) => V(x + a, b, z + sz * c)), false, 'centripetal'), g = new THREE.TubeGeometry(C, 24, 1, 14), p = g.attributes.position;
      for (let i = 0; i <= 24; i++) { const o = C.getPointAt(i / 24), r = 0.017 + 0.03 * (1 - i / 24) ** 1.6 + (i > 20 ? (i - 20) * 0.0022 : 0); for (let j = 0; j <= 14; j++) { const k = i * 15 + j; p.setXYZ(k, o.x + (p.getX(k) - o.x) * r * 1.35, o.y + (p.getY(k) - o.y) * r, o.z + (p.getZ(k) - o.z) * r); } }
      g.computeVertexNormals(); keep(brassOut, g); ball(brassOut, 0.031, x, 0.03, z + sz * 0.022);
      for (let q = 0; q < 4; q++) { const a = q * 1.571 + 0.785; keep(brassOut, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.012, 0.066], [0.029, 0.05], [0.034, 0.028], [0.028, 0.008]].map(([r, yy]) => V(x + Math.cos(a) * r, yy, z + sz * 0.022 + Math.sin(a) * r))), 10, 0.0068, 8)); }
    }
    rod(brass, 0.032, [cx + 0.3, B.floor + 0.001, cz], [cx + 0.3, B.floor + 0.005, cz]); rod(dark, 0.02, [cx + 0.3, B.floor + 0.004, cz], [cx + 0.3, B.floor + 0.0065, cz]);
  }

  // --- taps that turn: [mesh group, how far]
  const spin = { bath: [], sink: [], toilet: [] };
  const cross = (x, y, z, id, r = 0.032, hot = true) => {   // a cross-headed tap standing on (x, y, z)
    rod(brass, 0.017, [x, y, z], [x, y + 0.03, z], 0.012); const o = new THREE.Group(); o.position.set(x, y + 0.045, z); scene.add(o);
    const g = [new THREE.CylinderGeometry(0.012, 0.012, 0.024, 20)]; for (const a of [0, Math.PI / 2]) g.push(new THREE.CylinderGeometry(0.0055, 0.0055, r * 2, 12).rotateZ(Math.PI / 2).rotateY(a)); for (let i = 0; i < 4; i++) g.push(new THREE.SphereGeometry(0.0085, 14, 10).translate(Math.cos(i * 1.5708) * r, 0, Math.sin(i * 1.5708) * r));
    merge(g, brass, o); merge([new THREE.CylinderGeometry(0.0095, 0.0095, 0.006, 20).translate(0, 0.014, 0)], china, o); merge([new THREE.CylinderGeometry(0.0035, 0.0035, 0.002, 12).translate(0, 0.0175, 0)], hot ? K.mats.red : glaze, o); spin[id].push(o);
  };
  { const x = 0.45, [, cz] = bath.at, y = 0.76, px = 0.735;      // standpipes from the floor, a mixer across them, and a riser to the shower
    for (const s of [-1, 1]) { rod(brass, 0.013, [x, 0, cz + s * 0.09], [x, y, cz + s * 0.09]); rod(brass, 0.034, [x, 0, cz + s * 0.09], [x, 0.012, cz + s * 0.09], 0.026); ball(brass, 0.024, x, y, cz + s * 0.09); cross(x, y + 0.02, cz + s * 0.09, 'bath', 0.034, s < 0); }
    rod(brass, 0.019, [x, y, cz - 0.09], [x, y, cz + 0.09]); ball(brass, 0.031, x, y, cz);
    tube(brass, 0.0165, [[x, y, cz], [x + 0.1, y + 0.012, cz], [px - 0.045, y + 0.01, cz], [px - 0.008, y - 0.006, cz], [px, y - 0.04, cz]]); rod(brass, 0.02, [px, y - 0.036, cz], [px, y - 0.052, cz]);
    tube(brass, 0.0115, [[x, y, cz], [x, 1.2, cz], [x, 1.9, cz], [x + 0.02, 2.1, cz], [x + 0.12, 2.22, cz], [x + 0.32, 2.24, cz], [0.95, 2.22, cz], [1, 2.16, cz], [1, 2.09, cz]], 90);
    ball(brass, 0.02, 1, 2.1, cz); keep(brass, lathe([[0.001, 2.095], [0.03, 2.09], [0.085, 2.075], [0.112, 2.062], [0.112, 2.054], [0.001, 2.052]], 48).translate(1, 0, cz)); rod(dark, 0.1, [1, 2.0505, cz], [1, 2.0515, cz]);
    rod(brass, 0.007, [x, 1.75, cz], [x, 1.75, z0]); rod(brass, 0.024, [x, 1.75, z0 + 0.008], [x, 1.75, z0]); ball(brass, 0.017, x, 1.75, cz);
  }

  // --- the sink, on a pedestal
  { const B = sink, y = B.rim, [cx, cz] = B.at, end = Math.min(...B.half) - 0.012;
    const out = smooth([[end, 0.665], [0.2, 0.67], [0.13, 0.695], [0.06, 0.745], [0.022, 0.795], [0.012, y - 0.028]], 26), roll = Array.from({ length: 9 }, (_, i) => { const a = -0.8 + (i / 8) * (Math.PI / 2 + 0.8); return [0.014 - Math.cos(a) * 0.014, y - 0.014 + Math.sin(a) * 0.014]; });
    const [skin, lip] = loft(B, [...out, ...roll, [B.wall * 0.5, y], [B.wall * 0.86, y - 0.001], [B.wall * 0.97, y - 0.004], ...inside(B), [end, B.floor]], [out.length - 1], 144); keep(chinaOut, skin); keep(china, lip);
    keep(chinaOut, lathe(smooth([[0.001, 0], [0.13, 0], [0.132, 0.03], [0.112, 0.055], [0.1, 0.12], [0.086, 0.3], [0.088, 0.5], [0.108, 0.62], [0.14, 0.69]], 50), 56).scale(0.95, 1, 1.05).translate(cx - 0.04, 0, cz));
    rod(brass, 0.024, [cx + 0.03, B.floor, cz], [cx + 0.03, B.floor + 0.004, cz]); rod(dark, 0.015, [cx + 0.03, B.floor + 0.003, cz], [cx + 0.03, B.floor + 0.0055, cz]);
    const x = -1.13, px = -0.955; rod(brass, 0.026, [x, y, cz], [x, y + 0.012, cz], 0.021);
    tube(brass, 0.0115, [[x, y, cz], [x, y + 0.1, cz], [x + 0.02, y + 0.17, cz], [x + 0.08, y + 0.205, cz], [px - 0.02, y + 0.188, cz], [px, y + 0.145, cz]], 60); rod(brass, 0.0145, [px, y + 0.155, cz], [px, y + 0.138, cz]);
    for (const s of [-1, 1]) cross(x, y, cz + s * 0.115, 'sink', 0.029, s < 0);
  }

  // --- the toilet: a pan on the floor and a cistern high up on the wall
  { const B = loo, y = B.rim, [cx, cz] = B.at, end = Math.min(...B.half) - 0.008;
    const out = smooth([[0.03, 0], [0.028, 0.03], [0.05, 0.06], [0.075, 0.13], [0.074, 0.2], [0.045, 0.28], [0.014, 0.34], [0.005, y - 0.03]], 44), roll = Array.from({ length: 9 }, (_, i) => { const a = -0.6 + (i / 8) * (Math.PI / 2 + 0.6); return [0.012 - Math.cos(a) * 0.012, y - 0.012 + Math.sin(a) * 0.012]; });
    const [skin, lip] = loft(B, [...out, ...roll, [0.05, y], [0.062, y - 0.003], ...inside(B, 18), [end, B.floor]], [out.length - 1], 112); keep(chinaOut, skin); keep(china, lip);
    tube(chinaOut, 0.052, [[cx, 0.16, cz - 0.1], [cx, 0.2, cz - 0.2], [cx, 0.24, cz - 0.3], [cx, 0.21, cz - 0.4], [cx, 0.19, z0]]); rod(chinaOut, 0.066, [cx, 0.19, z0 + 0.04], [cx, 0.19, z0]);
    // seat down, lid up, the grain running along them
    const grain = (g) => { const p = g.attributes.position, q = g.attributes.uv; for (let i = 0; i < p.count; i++) q.setXY(i, p.getZ(i) * 0.8, p.getX(i) * 0.8); return g; };
    const seat = loft(B, [[0.004, y + 0.008], [-0.004, y + 0.014], [-0.002, y + 0.024], [0.015, y + 0.031], [0.045, y + 0.03], [0.066, y + 0.022], [0.071, y + 0.013], [0.064, y + 0.007], [0.004, y + 0.008]], [], 96, true)[0]; keep(wood, grain(seat));
    const lid = loft({ ...B, at: [0, 0], shift: [0, 0] }, [[B.half[0] - 0.006, 0], [0.012, 0], [0, 0.005], [0, 0.014], [0.012, 0.02], [B.half[0] - 0.006, 0.022]], [], 96)[0]; keep(wood, grain(lid).rotateX(-Math.PI / 2 - 0.12).rotateY(Math.PI).translate(cx, y + 0.27, cz - 0.27));
    for (const s of [-1, 1]) { rod(brass, 0.011, [cx + s * 0.075, y, cz - 0.215], [cx + s * 0.075, y + 0.04, cz - 0.235]); } rod(brass, 0.008, [cx - 0.1, y + 0.036, cz - 0.235], [cx + 0.1, y + 0.036, cz - 0.235]);
    const [[a, b, c, e, , f]] = HUNG, m = (c + e) / 2, zc = (z0 + f) / 2;
    keep(china, new RoundedBoxGeometry(b - a, e - c - 0.03, f - z0, 5, 0.03).translate((a + b) / 2, m - 0.015, zc)); keep(china, new RoundedBoxGeometry(b - a + 0.03, 0.035, f - z0 + 0.02, 5, 0.014).translate((a + b) / 2, e - 0.018, zc + 0.01));
    for (const s of [-1, 1]) { const x = (a + b) / 2 + s * 0.17; bar(brass, x - 0.01, x + 0.01, c - 0.2, c, z0, z0 + 0.012); bar(brass, x - 0.01, x + 0.01, c - 0.012, c, z0, f - 0.01); tube(brass, 0.006, [[x, c - 0.18, z0 + 0.012], [x, c - 0.13, z0 + 0.09], [x, c - 0.012, f - 0.04]], 20); }
    const zp = z0 + 0.07; tube(brass, 0.018, [[cx, c, zp], [cx, 1.4, zp], [cx, 0.62, zp], [cx, 0.42, zp + 0.01], [cx, 0.335, zp + 0.06], [cx, 0.325, cz - 0.2]], 80); rod(brass, 0.026, [cx, c - 0.03, zp], [cx, c, zp]); rod(brass, 0.026, [cx, 0.325, cz - 0.245], [cx, 0.325, cz - 0.215]); rod(brass, 0.008, [cx, 1.25, zp], [cx, 1.25, z0]); rod(brass, 0.023, [cx, 1.24, zp], [cx, 1.26, zp]);
    // lever and chain
    const arm = new THREE.Group(); arm.position.set(cx, e + 0.012, zc); scene.add(arm); merge([new THREE.BoxGeometry(0.3, 0.012, 0.016).translate(0.13, 0, 0), new THREE.SphereGeometry(0.016, 16, 12)], brass, arm);
    const L = 0.95, links = []; for (let i = 0; i < 60; i++) links.push(new THREE.TorusGeometry(0.006, 0.0014, 6, 12).scale(0.7, 1.35, 1).rotateY((i % 2) * Math.PI / 2).translate(0.27, -0.01 - (i / 60) * (L - 0.05), 0)); merge(links, brass, arm);
    merge([lathe(smooth([[0.001, 0], [0.012, 0.004], [0.018, 0.03], [0.013, 0.06], [0.007, 0.085], [0.001, 0.09]], 24), 24).translate(0.27, -L - 0.03, 0)], china, arm); spin.toilet.push(arm);
    // paper on the wall
    const rx = 3.62, ry = 0.78, rz = z0 + 0.085; rod(brass, 0.007, [rx - 0.075, ry, rz], [rx + 0.075, ry, rz]); for (const s of [-1, 1]) { rod(brass, 0.006, [rx + s * 0.075, ry, rz], [rx + s * 0.075, ry, z0]); ball(brass, 0.01, rx + s * 0.075, ry, rz); rod(brass, 0.018, [rx + s * 0.075, ry, z0 + 0.018], [rx + s * 0.075, ry, z0 + 0.01]); }
  }

  // --- mirror over the sink, a lamp on either side
  const zs = sink.at[1], my = 1.24, mw = 0.29, mh = 0.56, X = x0;
  { const arch = (k) => { const s = new THREE.Shape(); s.moveTo(-mw - k, my - k); s.lineTo(mw + k, my - k); s.lineTo(mw + k, my + mh); s.absarc(0, my + mh, mw + k, 0, Math.PI); s.lineTo(-mw - k, my - k); return s; }, turn = (g, x) => g.rotateY(Math.PI / 2).translate(x, 0, zs);
    const path = arch(0.008).getSpacedPoints(160).slice(0, -1).map((p) => V(p.x, p.y, 0)), frame = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path, true), 320, 0.012, 14, true); keep(brass, turn(frame, X + 0.02)); keep(dark, turn(new THREE.ShapeGeometry(arch(0.005), 48), X + 0.0135)); }
  const face = new THREE.Shape(); face.moveTo(-mw, -mh); face.lineTo(mw, -mh); face.lineTo(mw, 0); face.absarc(0, 0, mw, 0, Math.PI); face.lineTo(-mw, -mh);
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(face, 48), glassMaterial()); glass.position.set(X + 0.022, my + mh, zs); glass.rotation.y = Math.PI / 2; scene.add(glass); glass.updateMatrixWorld();
  for (const s of [-1, 1]) { const z = zs + s * 0.5, y = 1.72; rod(brass, 0.042, [X, y, z], [X + 0.014, y, z], 0.036); tube(brass, 0.0085, [[X, y, z], [X + 0.07, y - 0.01, z], [X + 0.115, y + 0.02, z], [X + 0.115, y + 0.06, z]], 24); rod(brass, 0.026, [X + 0.115, y + 0.055, z], [X + 0.115, y + 0.08, z], 0.034); }

  // --- a column radiator with a towel over it
  const [ra, rb, rc, rd, rt] = SOLIDS[0].box, rx = (ra + rb) / 2 + 0.02, n = 9;
  for (let i = 0; i < n; i++) { const z = rc + 0.05 + ((rd - rc - 0.1) * i) / (n - 1); for (const s of [-1, 0, 1]) keep(iron, new THREE.CapsuleGeometry(0.0165, rt - 0.17, 6, 14).translate(rx + s * 0.042, 0.08 + rt / 2 - 0.02, z)); for (const y of [0.13, rt - 0.04]) keep(iron, new THREE.CapsuleGeometry(0.026, 0.09, 6, 16).rotateZ(Math.PI / 2).translate(rx, y, z)); if (!i || i === n - 1) for (const s of [-1, 1]) keep(iron, new THREE.CylinderGeometry(0.013, 0.02, 0.12, 14).translate(rx + s * 0.042, 0.06, z)); }
  for (const y of [0.13, rt - 0.04]) rod(iron, 0.021, [rx, y, rc + 0.05], [rx, y, rd - 0.05]);
  rod(brass, 0.009, [rx, 0, rd - 0.012], [rx, 0.13, rd - 0.012]); rod(brass, 0.018, [rx, 0.1, rd - 0.012], [rx, 0.16, rd - 0.012]); rod(brass, 0.013, [rx, 0.13, rd - 0.05], [rx, 0.13, rd - 0.012]);
  const drape = (mat, x, y, z, r, front, back, wide) => {      // a strip of cloth hung over a bar that runs along z
    const pts = [[x + r + 0.004, y - front]]; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8]); } pts.push([x - r - 0.002, y - back]);
    const s = new THREE.Shape(), N = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }), t = 0.0045;
    const loop = [...pts.map((p, i) => [p[0] + N[i][0] * t, p[1] + N[i][1] * t]), ...pts.map((p, i) => [p[0] - N[i][0] * t, p[1] - N[i][1] * t]).reverse()]; loop.forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p)));
    const g = new THREE.ExtrudeGeometry(s, { depth: wide, steps: 24, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 }).translate(0, 0, z - wide / 2), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const k = Math.max(0, y - q.getY(i)); q.setX(i, q.getX(i) + Math.sin(q.getZ(i) * 38 + k * 3) * 0.02 * k * (q.getX(i) > x ? 1 : 0)); } g.computeVertexNormals(); keep(mat, g);
  };
  drape(teal, rx, rt + 0.012, (rc + rd) / 2 - 0.06, 0.075, 0.44, 0.3, 0.36);

  for (const [mat, list] of parts) merge(list, mat, scene);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.068, 32, 24), opal); m.position.set(X + 0.115, 1.858, zs + s * 0.5); m.receiveShadow = false; scene.add(m); }
  const lx = 1.6, lz = 0.35, cap = []; { const m = new THREE.Mesh(new THREE.SphereGeometry(0.15, 40, 28).scale(1, 0.86, 1), opal); m.position.set(lx, h - 0.55, lz); scene.add(m); cap.push(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 14).translate(lx, h - 0.2, lz), new THREE.CylinderGeometry(0.03, 0.055, 0.03, 32).translate(lx, h - 0.015, lz), new THREE.CylinderGeometry(0.03, 0.062, 0.06, 32).translate(lx, h - 0.4, lz)); merge(cap, brass, scene).castShadow = false; }

  K.addWindow(); const door = K.addDoor(), grate = K.addDrain();
  const { sun, sky } = K.addDaylight(), bulb = K.addBulb(0xffd2a0, 5, lx, h - 0.55, lz); K.addBulb(0xffcf9a, 1.6, X + 0.3, 1.86, zs);

  // --- things that float, or do not
  const make = (name, ...list) => { const g = (cache[name] = new THREE.Group()); for (const [mat, ...geos] of list) merge(geos, mat, g); return g; };
  const paper = std({ color: 0xf6f3ec, roughness: 0.95 }, { porous: 0.35 }), card = std({ color: 0x9a7650, roughness: 0.95 }, { porous: 0.5 });
  const rollGeo = (s = 1) => lathe([[0.021, 0], [0.052, 0], [0.055, 0.003], [0.055, 0.099], [0.052, 0.102], [0.021, 0.102]], 40).scale(s, 1, s);
  make('loo_roll', [paper, rollGeo()], [card, lathe([[0.021, 0.101], [0.021, 0.001]], 32), lathe([[0.0195, 0.001], [0.0195, 0.101]], 32)]);
  { const g = new THREE.Group(); merge([rollGeo(0.95), new THREE.BoxGeometry(0.0015, 0.1, 0.09).translate(0.052, 0.051, 0.045)], paper, g); g.rotation.set(0, 0, Math.PI / 2); g.rotation.order = 'XYZ'; g.position.set(3.62 + 0.051, 0.78 - 0.012, z0 + 0.085); scene.add(g); }
  make('soap', [std({ color: 0xc9d8b0, roughness: 0.35 }, { porous: 0 }), new RoundedBoxGeometry(0.088, 0.032, 0.058, 6, 0.014)]);
  { const g = new THREE.IcosahedronGeometry(0.06, 24), p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const u = v.clone().multiplyScalar(90), hole = Math.max(0, Math.sin(u.x + Math.sin(u.y * 1.3)) * Math.sin(u.y + Math.sin(u.z * 1.1)) * Math.sin(u.z + Math.sin(u.x * 0.9))); v.multiplyScalar(1 - hole * 0.28 + Math.sin(u.x * 0.3) * 0.05); p.setXYZ(i, v.x * 1.25, v.y * 0.72, v.z); } g.computeVertexNormals(); make('sponge', [std({ color: 0xe0b04a, roughness: 1 }, { porous: 0.5 }), g]); }
  { const brush = (a, c) => { const m = new THREE.Matrix4().makeRotationZ(a).setPosition(a * 0.12, 0.012, c); return [new THREE.CapsuleGeometry(0.0042, 0.15, 4, 10).translate(0, 0.08, 0).applyMatrix4(m), new THREE.BoxGeometry(0.012, 0.026, 0.009).translate(0.008, 0.15, 0).applyMatrix4(m)]; }, [a, a2] = brush(-0.22, 0.008), [b, b2] = brush(0.24, -0.008);
    make('tooth_mug', [china, lathe([[0.001, 0], [0.031, 0], [0.035, 0.004], [0.038, 0.095], [0.036, 0.097], [0.0345, 0.095], [0.0315, 0.008], [0.001, 0.008]], 40)], [K.mats.red, a], [glaze, b], [paper, a2, b2]); }
  { const slats = []; for (let i = 0; i < 9; i++) slats.push(new RoundedBoxGeometry(0.82, 0.016, 0.046, 3, 0.004).translate(0, 0.02, -0.22 + i * 0.055)); for (const x of [-0.32, 0, 0.32]) slats.push(new THREE.BoxGeometry(0.04, 0.013, 0.47).translate(x, 0.0065, 0)); make('bath_mat', [wood, ...slats]); }
  const cloth = (g, u, v) => { const q = g.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, q.getX(i) * u, q.getY(i) * v); return g; };
  { const spiral = (y, s) => { const c = []; for (let i = 0; i <= 90; i++) { const a = i * 0.21; c.push(V(Math.cos(a) * (0.012 + i * 0.00058), y, Math.sin(a) * (0.012 + i * 0.00058))); } return cloth(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 180, 0.0052, 8).scale(1, s, 1).translate(0, y * (1 - s), 0), 1.2, 0.03); };
    make('rolled_towel', [terry, cloth(lathe([[0.001, -0.168], [0.055, -0.17], [0.068, -0.166], [0.0705, -0.155], [0.0705, 0.155], [0.068, 0.166], [0.055, 0.17], [0.001, 0.168]], 48), 0.44, 0.36), spiral(0.168, 0.8), spiral(-0.168, 0.8)]); }
  { const fold = (y, k) => [0, 1].map((i) => cloth(new RoundedBoxGeometry(0.4 - k, 0.033, 0.27 - k, 5, 0.0155).translate(0, y + 0.0165 + i * 0.032, 0), 0.4, 0.27)); make('folded_towels', [teal, ...fold(0, 0), ...fold(0.132, 0.012)], [terry, ...fold(0.066, 0.006)]); }
  { const hull = (k) => { const s = new THREE.Shape(); s.moveTo(-0.1 * k, -0.034 * k); s.lineTo(0.02, -0.042 * k); s.quadraticCurveTo(0.08 * k, -0.036 * k, 0.125 * k, 0); s.quadraticCurveTo(0.08 * k, 0.036 * k, 0.02, 0.042 * k); s.lineTo(-0.1 * k, 0.034 * k); s.closePath(); return s; }, up = (g, y) => g.rotateX(-Math.PI / 2).translate(0, y, 0), ex = (k, d) => new THREE.ExtrudeGeometry(hull(k), { depth: d, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 4, curveSegments: 20 }), red = std({ color: 0xb5271d, roughness: 0.25 }, { porous: 0 }), white = std({ color: 0xf2eee4, roughness: 0.3 }, { porous: 0 });
    make('toy_boat', [red, up(ex(0.94, 0.03), 0), new THREE.CylinderGeometry(0.012, 0.012, 0.022, 24).translate(-0.03, 0.108, 0)], [white, up(ex(1, 0.008), 0.034), new RoundedBoxGeometry(0.075, 0.032, 0.045, 4, 0.005).translate(-0.02, 0.062, 0), new THREE.CylinderGeometry(0.012, 0.012, 0.024, 24).translate(-0.03, 0.086, 0)], [glaze, new RoundedBoxGeometry(0.088, 0.006, 0.054, 3, 0.002).translate(-0.02, 0.08, 0), new THREE.CylinderGeometry(0.0123, 0.0123, 0.008, 24).translate(-0.03, 0.123, 0)]); }

  await Promise.all([K.outside, K.load(['wicker_basket_02', 'painted_wooden_cabinet', 'bleach_bottle', 'all_purpose_cleaner', 'multi_cleaner_bottle', 'wooden_stool_01', 'plunger', 'rubber_duck_toy', 'potted_plant_02', 'potted_plant_04'])]);

  // open: 0 to 1
  const turn = (id, open) => { for (const o of spin[id]) if (id === 'toilet') o.rotation.z = -0.3 * open; else o.rotation.y = open * 3.7; };
  return { sun, sky, bulb, door, grate, prop, glass, turn };
}
