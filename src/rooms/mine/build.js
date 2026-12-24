import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ROOM, DOOR, WINDOW, PIPE, STEPS, HUNG, SOLIDS, ROCKS, HEAPS, floorAt, heapAt, clamp } from '../../config.js';
import { makeKit } from '../../kit.js';
import { LITE } from '../../device.js';
import { noise, cleats, slab, joint, cave, lump, rocky } from './rock.js';

const FINE = LITE ? 0 : 1;                        // detail of the small stones
const SEAM = [0.62, 1.78];                        // the coal between beds of shale, height above the floor

export async function build(scene, renderer) {
  const K = await makeKit(scene, renderer), { std, surf, box, cyl, put, prop, cache } = K, { steel, dark } = K.mats;
  const flat = (k) => new THREE.Vector2(k, k);
  const [stone, coal, wood, plank, ground, rust] = await Promise.all([
    surf('rock_face_03', { color: 0xb9b7b2, normalScale: flat(1.2) }, { porous: 0.5 }),
    surf('dark_rock_02', { color: 0x55575a, roughness: 0.85, normalScale: flat(1.2) }, { porous: 0.25 }),
    surf('rough_wood', { color: 0xa39c92 }, { porous: 0.6 }),
    surf('brown_planks_09', { color: 0x7d7a72 }, { porous: 0.6 }),
    surf('river_small_rocks', { color: 0x5b5753 }, { porous: 0.6 }),
    surf('rusty_metal_04', { color: 0xcfc4ba, metalness: 0.4, normalScale: flat(0.8) }, { porous: 0.15 }),
  ]);
  const rock = rocky(stone, coal, SEAM), iron = std({ color: 0x2f3233, roughness: 0.55, metalness: 0.75 }, { porous: 0.05 });
  const { x0, x1, z0, z1, h } = ROOM, w = WINDOW, d = DOOR;
  const add = (g, mat, cast = true, parent = scene) => { const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; };
  let seed = 11; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + ((b - a) * seed) / 2147483647; };   // the same mine every time

  // --- rock: the room minus everything left standing, roughened, with a shaft through the roof
  const room = slab([x0 + 0.15, x1 + 2, -2, h + 0.03, z0 + 0.15, z1 - 0.15], 0.3), left = ROCKS.slice(3).map(([a, b, c, e]) => slab([a, b === x1 ? b + 3 : b, -3, 6, c === z0 ? c - 1 : c, e === z1 ? e + 1 : e], 0.12));
  const hole = slab([w.x0 - 0.13, w.x1 + 0.13, 2, 6, w.z0 - 0.13, w.z1 + 0.13], 0.02);
  const air = (x, y, z) => {
    let s = room(x, y, z); for (const l of left) s = joint(s, -l(x, y, z), 0.3);
    if (Math.abs(s) < 0.35) {
      const seam = clamp((y - SEAM[0]) * 8, 0, 1) * clamp((SEAM[1] - y) * 8, 0, 1), bed = noise(x * 0.8, y * 7 + x * 0.3, z * 0.8);
      s += (noise(x * 1.4, y * 1.4, z * 1.4) - 0.5) * 0.15 + (noise(x * 4, y * 4, z * 4) - 0.5) * 0.07 + (cleats(x, y, z) - 0.5) * 0.085 * seam + ((bed - 0.5) * 0.1 + (cleats(x * 0.62 + 9, y * 0.7, z * 0.62) - 0.5) * 0.11) * (1 - seam);
    }
    return Math.min(s, hole(x, y, z));
  };
  add(cave(air, [x0 - 0.1, -0.15, z0 - 0.1], [x1 + 0.12, h + 0.32, z1 + 0.1], LITE ? 0.1 : 0.06), rock);

  const fg = new THREE.PlaneGeometry(x1 - x0 + 0.2, z1 - z0, LITE ? 72 : 120, LITE ? 54 : 90); fg.rotateX(-Math.PI / 2);
  for (let i = 0, p = fg.attributes.position, u = fg.attributes.uv; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, floorAt(x, z)); u.setXY(i, x * 0.4, z * 0.4); }
  fg.computeVertexNormals(); add(fg, ground);

  // fallen pieces along the foot of the walls, and the heap under the face
  const bits = { stone: [], coal: [] };
  for (let i = 0; i < (LITE ? 1000 : 1900); i++) {
    const x = rnd(x0, x1 - 0.1), z = rnd(z0, z1), s = air(x, 0.35, z), r = rnd(0.018, 0.075) * (s > -0.1 ? 1.3 : 0.8); if (s > 0.02 || s < -0.3 * rnd() || Math.abs(z) < 0.75 || STEPS.some(([a, b, c, e]) => x > a - 0.1 && x < b + 0.1 && z > c && z < e + 0.1)) continue;
    bits[rnd() < 0.6 ? 'coal' : 'stone'].push(lump(r, i, x, floorAt(x, z) + r * 0.25, z, r > 0.045 ? FINE + 1 : FINE));
  }
  for (const [hx, hz, r, t] of HEAPS) {
    const ring = new THREE.RingGeometry(0.001, r + 0.12, LITE ? 40 : 72, LITE ? 14 : 26); ring.rotateX(-Math.PI / 2);
    for (let i = 0, p = ring.attributes.position, u = ring.attributes.uv; i < p.count; i++) { const x = p.getX(i) + hx, z = p.getZ(i) + hz, y = heapAt(x, z); p.setXYZ(i, x, y > 0 ? y + (noise(x * 9, 3, z * 9) - 0.6) * 0.07 : -0.05, z); u.setXY(i, x * 0.8, z * 0.8); }
    ring.computeVertexNormals(); add(ring, coal);
    for (let i = 0; i < (LITE ? 200 : 420); i++) { const a = rnd(0, 6.283), q = Math.sqrt(rnd()) * (r + 0.1), x = hx + Math.cos(a) * q, z = hz + Math.sin(a) * q, k = rnd(0.02, 0.05) + (q / r) ** 3 * rnd(0, 0.06); if (x > x0 + 0.1 && z < z1 - 0.1) bits.coal.push(lump(k, i + 5000, x, heapAt(x, z) + k * 0.15, z, k > 0.05 ? FINE + 1 : FINE)); }
  }
  const scale = (g, k) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * k, u.getY(i) * k); return g; };
  const loose = std({ map: stone.map, normalMap: stone.normalMap, color: 0x6d6b68, roughness: 0.92 }, { porous: 0.5 });
  add(scale(mergeGeometries(bits.stone), 0.9), loose); add(scale(mergeGeometries(bits.coal), 0.9), coal);

  // --- timber. Everything of one material becomes one mesh.
  const parts = new Map(), keep = (mat, g) => { parts.has(mat) ? parts.get(mat).push(g) : parts.set(mat, [g]); };
  // A squared beam with the grain along its longest side, texture coordinates in metres.
  const beam = (a, b, c, e, f, g, mat = wood, s = 1.3) => {
    const G = new THREE.BoxGeometry(b - a, e - c, g - f), p = G.attributes.position, n = G.attributes.normal, u = G.attributes.uv, L = [b - a, e - c, g - f], k = L.indexOf(Math.max(...L)), o = rnd(), q = rnd(), at = (i, j) => p.array[i * 3 + j];
    for (let i = 0; i < p.count; i++) { const m = [0, 1, 2].findIndex((j) => Math.abs(n.array[i * 3 + j]) > 0.5), v = m === k ? (k + 1) % 3 : k, t = 3 - m - v; u.setXY(i, at(i, t) * s + o, at(i, v) * s + q); }
    G.translate((a + b) / 2, (c + e) / 2, (f + g) / 2); return G;
  };
  const timber = (...a) => keep(wood, beam(...a));
  // A trunk between two points: a little bent, a little lumpy, sawn at the ends.
  const trunk = (r, from, to, bend = 0.012) => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), l = a.distanceTo(b), G = new THREE.CylinderGeometry(r * 0.93, r, l, 18, Math.max(2, Math.round(l * 5))), p = G.attributes.position, u = G.attributes.uv, o = rnd(0, 50);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + (noise(p.getX(i) / r + o, y * 2.5, p.getZ(i) / r) - 0.5) * 0.16; p.setXYZ(i, p.getX(i) * k + Math.sin((y / l) * 3 + o) * bend, y, p.getZ(i) * k); u.setXY(i, u.getX(i) + o, u.getY(i) * l * 1.5); }
    G.computeVertexNormals(); G.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())); G.translate(...a.add(b).multiplyScalar(0.5).toArray()); return G;
  };
  const rod = (r, a, b, mat = iron, n = 14) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), G = new THREE.CylinderGeometry(r, r, A.distanceTo(B), n); G.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); G.translate(...A.add(B).multiplyScalar(0.5).toArray()); keep(mat, G); };

  // sets of two props and a roof beam, with boards above to catch loose rock
  const beams = HUNG.slice(0, -1).map(([a, b]) => (a + b) / 2);
  for (const x of beams) { keep(wood, trunk(0.1, [x, 2.46, -1.56], [x, 2.46, 1.56], 0.02)); for (const s of [-1, 1]) { timber(x - 0.07, x + 0.07, 2.32, 2.37, s * 1.28 - 0.14, s * 1.28 + 0.14); keep(iron, new THREE.BoxGeometry(0.012, 0.24, 0.04).translate(x + 0.092, 2.36, s * 1.28)); } }
  for (const { name, round: q } of SOLIDS) if (name === 'prop') keep(wood, trunk(q[2], [q[0], -0.05, q[1]], [q[0] + rnd(-0.02, 0.02), 2.34, q[1]]));
  for (const [x, z] of [[1.15, 2.4], [0.9, -2.2]]) { timber(x - 0.26, x + 0.26, 2.34, 2.4, z - 0.1, z + 0.1); timber(x - 0.22, x + 0.2, 2.4, 2.47, z - 0.08, z + 0.09); timber(x - 0.26, x + 0.24, 2.47, 2.7, z - 0.09, z + 0.1); }
  for (const [i, x] of beams.entries()) if (i + 1 < beams.length && i !== 1) for (let z = -1.4; z < 1.4; z += 0.27) if (rnd() > 0.12) { const k = rnd(-0.02, 0.02); keep(plank, beam(x - rnd(0.1, 0.2), beams[i + 1] + rnd(0.1, 0.2), 2.565 + k * 0.3, 2.59 + k * 0.3, z + k, z + 0.19 + k, plank, 0.5)); }

  // loading stage: boards on a frame (fronts set back 2 cm so spilling water hangs in front of the edge)
  for (const [i, [a, b, c, e, t]] of STEPS.entries()) {
    const n = Math.round((b - a) / 0.2), k = (b - a) / n; for (let j = 0; j < n; j++) keep(plank, beam(a + j * k + (j ? 0.004 : 0), a + (j + 1) * k - 0.004, t - 0.04 - rnd(0, 0.003), t, c, e, plank, 0.5));
    box(a, b - 0.05, -0.05, t - 0.05, c, e - 0.06, dark);
    for (let y = -0.04; y < t - 0.06; y += 0.185) keep(plank, beam(a, b - 0.02, y, Math.min(y + 0.178, t - 0.045), e - 0.05, e - 0.022, plank, 0.5));
    timber(b - 0.05, b - 0.02, -0.05, t - 0.045, c, e - 0.02); if (!i) for (let x = a + 0.3; x < b; x += 1.05) timber(x - 0.05, x + 0.05, -0.05, t - 0.045, e - 0.08, e - 0.005);
  }

  // --- track: sleepers, two rails, and a buffer at the coal face
  for (let x = x0 + 0.75; x < x1 - 0.1; x += 0.56) { const k = rnd(-0.03, 0.03); timber(x - 0.07 + k, x + 0.07 + k, -0.06, 0.045 + rnd(0, 0.012), -0.5 + k, 0.5 + rnd(-0.03, 0.03)); for (const s of [-1, 1]) for (const o of [-0.045, 0.045]) rod(0.009, [x + k + o * 0.3, 0.05, s * 0.3 + o], [x + k + o * 0.3, 0.075, s * 0.3 + o], iron, 6); }
  for (const s of [-1, 1]) { const z = s * 0.3, a = -3.4, b = x1 - 0.01; keep(rust, beam(a, b, 0.05, 0.062, z - 0.035, z + 0.035, rust, 0.8)); keep(rust, beam(a, b, 0.06, 0.1, z - 0.008, z + 0.008, rust, 0.8)); keep(steel, beam(a, b, 0.098, 0.116, z - 0.019, z + 0.019, steel)); }
  const [ba, bb, bc, be, bt] = SOLIDS.find((s) => s.name === 'buffer').box; timber(ba, bb - 0.02, bt - 0.24, bt, bc, be); for (const s of [-1, 1]) { timber(ba, bb - 0.03, 0, bt - 0.24, s * 0.3 - 0.07, s * 0.3 + 0.07); keep(iron, new THREE.BoxGeometry(0.02, 0.17, 0.17).translate(bb - 0.01, bt - 0.12, s * 0.2)); }

  // --- the dam: heavy timbers across the tunnel, a door in the middle, and the flooded workings behind it
  const T = 0.2, far = 1.75;
  timber(x1 - 0.015, x1 + T, -0.1, d.y0, d.z0, d.z1);
  for (let y = d.y1 - 0.23 * 10; y < h + 0.2; y += 0.23) { const k = rnd(-0.012, 0.012); if (y < d.y1 - 0.02) for (const s of [-1, 1]) timber(x1 + k, x1 + T, y, y + 0.227, s > 0 ? d.z1 : -far, s > 0 ? far : d.z0); else timber(x1 + k, x1 + T, y, y + 0.227, -far, far); }
  timber(x1 - 0.05, x1 + 0.03, d.y1 + 0.001, d.y1 + 0.17, d.z0 - 0.26, d.z1 + 0.26); for (const s of [-1, 1]) { timber(x1 - 0.05, x1 + 0.03, 0, d.y1, s > 0 ? d.z1 : d.z0 - 0.15, s > 0 ? d.z1 + 0.15 : d.z0); for (const y of [0.45, 1.25, 1.95]) { keep(iron, new THREE.BoxGeometry(0.012, 0.06, 0.62).translate(x1 - 0.056, y, s * (d.z1 + 0.32))); for (const o of [0.08, 0.3, 0.55]) rod(0.016, [x1 - 0.058, y, s * (d.z1 + o)], [x1 - 0.072, y, s * (d.z1 + o)], iron, 6); } }
  const door = new THREE.Group(); door.position.set(x1 + 0.004, d.y0, d.z1); scene.add(door);
  const dw = d.z1 - d.z0, dh = d.y1 - d.y0, leaf = [], strap = [], np = 7;
  for (let i = 0; i < np; i++) leaf.push(beam(rnd(0, 0.006), 0.055, 0.004, dh - 0.006, -dw + 0.004 + (i * (dw - 0.008)) / np + 0.002, -dw + 0.004 + ((i + 1) * (dw - 0.008)) / np - 0.002));
  for (const y of [0.28, 1.05, dh - 0.28]) { strap.push(new THREE.BoxGeometry(0.012, 0.07, dw - 0.16).translate(-0.004, y, -dw / 2 + 0.06)); for (let i = 0; i < np; i++) strap.push(new THREE.CylinderGeometry(0.014, 0.014, 0.014, 6).rotateZ(Math.PI / 2).translate(-0.014, y, -dw + ((i + 0.5) * dw) / np)); strap.push(new THREE.CylinderGeometry(0.022, 0.022, 0.13, 14).translate(-0.012, y, -0.01)); }
  strap.push(new THREE.TorusGeometry(0.07, 0.011, 10, 28).rotateY(Math.PI / 2).translate(-0.03, 0.88, -dw + 0.16), new THREE.BoxGeometry(0.02, 0.05, 0.05).translate(-0.012, 0.95, -dw + 0.16));
  add(mergeGeometries(leaf), wood, true, door); add(mergeGeometries(strap), iron, true, door);
  const back = [[x1 + T, d.end, d.y0 - 0.3, d.y0, d.z0, d.z1], [x1 + T, d.end, d.y0, d.y1 + 0.3, d.z0 - 0.3, d.z0], [x1 + T, d.end, d.y0, d.y1 + 0.3, d.z1, d.z1 + 0.3], [x1 + T, d.end, d.y1, d.y1 + 0.3, d.z0, d.z1], [d.end, d.end + 0.2, 0, d.y1 + 0.3, d.z0 - 0.3, d.z1 + 0.3]];
  for (const b of back) box(...b, loose, 0.42);

  // --- air shaft: cribbed with timber up to a grate in the daylight
  const top = w.top, q = 0.15;
  for (let y = w.y - 0.2, i = 0; y < top + 0.02; y += 0.165, i++) {
    const g = i % 2 ? 0 : q, f = q - g, k = () => rnd(0, 0.012), Y = y + 0.158;
    for (const s of [-1, 1]) { timber(w.x0 - g, w.x1 + g, y, Y, s < 0 ? w.z0 - q : w.z1 + k(), s < 0 ? w.z0 - k() : w.z1 + q); timber(s < 0 ? w.x0 - q : w.x1 + k(), s < 0 ? w.x0 - k() : w.x1 + q, y, Y, w.z0 - f, w.z1 + f); }
  }
  // the ground above, which keeps the sun off the thin roof
  const G = [x0 - 0.5, d.end + 0.5, z0 - 0.5, z1 + 0.5], a0 = w.x0 - q, a1 = w.x1 + q, c0 = w.z0 - q, c1 = w.z1 + q;
  for (const [a, b, c, e] of [[G[0], a0, G[2], G[3]], [a1, G[1], G[2], G[3]], [a0, a1, G[2], c0], [a0, a1, c1, G[3]]]) box(a, b, top - 0.05, top + 0.1, c, e, dark);
  const pitch = (w.x1 - w.x0) / w.bars; for (let i = 0; i <= w.bars; i++) keep(iron, new THREE.BoxGeometry(w.bar, 0.03, w.z1 - w.z0 + 0.1).translate(w.x0 + i * pitch, top, (w.z0 + w.z1) / 2));
  keep(iron, new THREE.BoxGeometry(w.x1 - w.x0, 0.025, 0.04).translate((w.x0 + w.x1) / 2, top + 0.025, (w.z0 + w.z1) / 2));

  // --- pump main: up from the floor, then out along the props to the dam, with a split joint
  const { x: px, z: pz } = PIPE, py = 2.26, R = 0.06, tube = (a, b, r = R, mat = rust) => rod(r, a, b, mat, 28);
  tube([px, -0.05, pz], [px, py, pz]); tube([px, py, pz], [x1 + 0.05, py, pz]); keep(rust, new THREE.SphereGeometry(R * 1.25, 24, 16).translate(px, py, pz));
  const flange = (x, y, up) => { for (const o of [-0.013, 0.013]) tube(up ? [x, y + o - 0.011, pz] : [x + o - 0.011, y, pz], up ? [x, y + o + 0.011, pz] : [x + o + 0.011, y, pz], 0.105); for (let i = 0; i < 6; i++) { const a = i * 1.0472, u = Math.cos(a) * 0.084, v = Math.sin(a) * 0.084; up ? rod(0.011, [x + u, y - 0.036, pz + v], [x + u, y + 0.036, pz + v], iron, 6) : rod(0.011, [x - 0.036, y + u, pz + v], [x + 0.036, y + u, pz + v], iron, 6); } };
  for (const y of [0.3, PIPE.valve - 0.2, PIPE.valve + 0.2]) flange(px, y, true); for (const x of [-1.9, 0.1, 1.7, 3.1]) flange(x, py, false);
  for (const x of beams) { keep(iron, new THREE.TorusGeometry(R + 0.006, 0.008, 8, 28).rotateY(Math.PI / 2).translate(x, py, pz)); rod(0.009, [x, py, pz - R], [x, py, -1.28]); }
  tube([px, PIPE.valve - 0.11, pz], [px, PIPE.valve + 0.11, pz], 0.095); rod(0.02, [px, PIPE.valve, pz], [px + 0.13, PIPE.valve, pz], iron); tube([px, PIPE.burst - 0.09, pz], [px, PIPE.burst + 0.09, pz], 0.078); cyl(0.028, 0.03, dark, px + 0.07, PIPE.burst, pz, 0, Math.PI / 2);
  const valve = K.addWheel(px + 0.17, PIPE.valve, pz); valve.scale.setScalar(1.35);
  const grate = K.addDrain();

  for (const [mat, gs] of parts) add(mergeGeometries(gs), mat);

  // --- light: lamps on the props, the sun down the shaft, and the lamp on your helmet (set back a little, so things in your hands do not burn out)
  const { sun, sky } = K.addDaylight(), lamps = [[beams[1], 1.86, -1.185, 0], [beams[3], 1.8, 1.185, Math.PI], [beams[0], 1.8, 1.185, Math.PI]];   // the last number is the way it faces
  const [bulb] = lamps.slice(0, LITE ? 2 : 3).map(([x, y, z, a]) => K.addBulb(0xffbe80, 6.5, x, y, z + Math.cos(a) * 0.3));
  const headlamp = new THREE.SpotLight(0xfff1dc, 6, 14, 0.62, 0.95, 1); headlamp.position.set(0, 0.25, 0.7); headlamp.target.position.set(0, -0.1, -2);
  const wire = lamps.map(([x, y, z, a]) => [[x + 0.02, y + 0.2, z], [x + 0.02, 2.34, z + Math.cos(a) * -0.01]]); for (const [a, b] of wire) add(new THREE.CylinderGeometry(0.007, 0.007, b[1] - a[1], 8).translate(a[0], (a[1] + b[1]) / 2, a[2]), dark, false);

  // --- the coal tub, built standing on the rails
  const tub = new THREE.Group(), tw = [], ti = [], L = 0.5, W = 0.35, lo = 0.4, hi = 0.93, wheel = 0.13;
  for (let i = 0; i < 3; i++) { const y = lo + (i * (hi - lo)) / 3, e = y + (hi - lo) / 3 - 0.006; for (const s of [-1, 1]) { tw.push(beam(-L, L, y, e, s * W - 0.02, s * W + 0.02)); tw.push(beam(s * L - 0.02, s * L + 0.02, y, e, -W + 0.02, W - 0.02)); } }
  tw.push(beam(-L, L, lo - 0.03, lo, -W, W)); for (const s of [-1, 1]) tw.push(beam(-L - 0.09, L + 0.09, lo - 0.12, lo - 0.03, s * 0.2 - 0.045, s * 0.2 + 0.045));
  const bar = (a, b, c, e, f, g) => ti.push(new THREE.BoxGeometry(b - a, e - c, g - f).translate((a + b) / 2, (c + e) / 2, (f + g) / 2));
  for (const s of [-1, 1]) {
    bar(-L - 0.03, L + 0.03, hi - 0.03, hi + 0.012, s * W - 0.028, s * W + 0.028); bar(s * L - 0.028, s * L + 0.028, hi - 0.03, hi + 0.012, -W, W);
    for (const x of [-L, -0.17, 0.17, L]) bar(x - 0.03, x + 0.03, lo - 0.04, hi, s * (W + 0.024) - 0.005, s * (W + 0.024) + 0.005);
    for (const z of [-W, W]) bar(s * (L + 0.024) - 0.005, s * (L + 0.024) + 0.005, lo - 0.04, hi, z - 0.03 * Math.sign(z) - 0.03, z - 0.03 * Math.sign(z) + 0.03);
    for (const x of [-L, -0.17, 0.17, L]) for (const y of [lo + 0.08, lo + 0.26, lo + 0.43]) ti.push(new THREE.SphereGeometry(0.012, 8, 6).translate(x, y, s * (W + 0.03)));
    bar(s * (L + 0.09), s * (L + 0.115), lo - 0.14, lo - 0.01, -0.27, 0.27); ti.push(new THREE.TorusGeometry(0.035, 0.009, 8, 20).translate(s * (L + 0.14), lo - 0.08, 0)); for (const x of [-0.28, 0.28]) bar(x - 0.045, x + 0.045, 0.2, lo - 0.1, s * 0.22 - 0.02, s * 0.22 + 0.02);
  }
  const fill = new THREE.PlaneGeometry(L * 2 - 0.04, W * 2 - 0.04, 14, 10).rotateX(-Math.PI / 2), load = []; for (let i = 0, p = fill.attributes.position; i < p.count; i++) { const x = p.getX(i) / L, z = p.getZ(i) / W; p.setY(i, hi - 0.05 + 0.08 * (1 - x * x) * (1 - z * z) + rnd(-0.01, 0.01)); }
  fill.computeVertexNormals(); for (let i = 0; i < 190; i++) { const x = rnd(-0.92, 0.92), z = rnd(-0.88, 0.88), r = rnd(0.022, 0.062); load.push(lump(r, i + 9000, x * (L - 0.04), hi - 0.05 + 0.08 * (1 - x * x) * (1 - z * z) + r * 0.2, z * (W - 0.04), r > 0.045 ? FINE + 1 : FINE)); }
  add(mergeGeometries(tw), wood, true, tub); add(mergeGeometries(ti), rust, true, tub); add(fill, coal, true, tub); add(scale(mergeGeometries(load), 0.9), coal, true, tub);
  const spokes = []; for (const s of [-1, 1]) { spokes.push(new THREE.CylinderGeometry(wheel, wheel, 0.05, 32).rotateX(Math.PI / 2).translate(0, 0, s * 0.3), new THREE.CylinderGeometry(wheel + 0.025, wheel + 0.025, 0.012, 32).rotateX(Math.PI / 2).translate(0, 0, s * 0.268), new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16).rotateX(Math.PI / 2).translate(0, 0, s * 0.335)); for (let i = 0; i < 5; i++) spokes.push(new THREE.BoxGeometry(0.03, wheel * 0.9, 0.014).translate(0, wheel * 0.5, s * 0.328).rotateZ((i * Math.PI * 2) / 5)); }
  spokes.push(new THREE.CylinderGeometry(0.018, 0.018, 0.6, 12).rotateX(Math.PI / 2)); const axle = mergeGeometries(spokes);
  for (const x of [-0.28, 0.28]) { const m = add(axle, rust, true, tub); m.name = 'axle'; m.position.set(x, 0.116 + wheel, 0); }
  cache.coal_tub = tub;

  cache.coal_lump = new THREE.Group(); add(scale(lump(0.16, 77, 0, 0, 0, LITE ? 3 : 5), 0.9), coal, true, cache.coal_lump);
  cache.pit_prop = new THREE.Group(); add(trunk(0.075, [0, -0.6, 0], [0, 0.6, 0], 0.004), wood, true, cache.pit_prop);

  await Promise.all([K.outside, K.load(['industrial_wall_lamp', 'Lantern_01', 'picke_dirty_01', 'rusted_spade_01', 'barrel_03', 'wine_barrel_01', 'wooden_crate_01', 'cardboard_box_01', 'wooden_bucket_01', 'wooden_stool_01', 'plastic_jerrycan', 'plastic_bottle_gallon', 'rubber_duck_toy'])]);
  cache.industrial_wall_lamp.traverse((o) => { if (!o.isMesh) return; o.castShadow = false; if (/glass/.test(o.material.name)) Object.assign(o.material, { opacity: 0.35, emissive: new THREE.Color(0xffbe80), emissiveIntensity: 2.5 }); else o.material.emissiveIntensity = 12; });
  for (const [x, y, z, a] of lamps) put('industrial_wall_lamp', x, y, z, a);
  // the lantern carries its own light wherever it drifts
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 10), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xff9a3c, emissiveIntensity: 30 })); flame.scale.y = 1.7; flame.position.y = 0.095; cache.Lantern_01.add(flame);
  const light = new THREE.PointLight(0xffa552, 2.2, 6, 2); light.position.y = 0.12; cache.Lantern_01.add(light);

  let cart, axles;
  const tick = (phys) => { cart ??= phys.bodies.find((b) => b.name === 'cart'); axles ??= cart.mesh.getObjectsByProperty('name', 'axle'); for (const a of axles) a.rotation.z = -cart.pos.x / wheel; };
  return { sun, sky, bulb, door, valve, grate, prop, headlamp, tick };
}
