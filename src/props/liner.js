// A toy ocean liner in the style of 1912, 56 cm long: x runs from stern to bow, y up from the keel.
import * as THREE from 'three';
import { assemble } from '../shapes.js';

export default {
  mass: 0.62, rel: 0.36, low: 0.9, make,
  parts: [
    [0, -0.054, 0, 0.25, 0.025, 0.011],
    ...[-1, 1].map((s) => [-0.02, -0.054, s * 0.028, 0.2, 0.025, 0.007]),
    [-0.01, -0.012, 0, 0.13, 0.017, 0.024],
  ],
};

function make(K) {
  const g = liner(), skin = (color, roughness) => K.std({ color, roughness }, { porous: 0 });
  return assemble(
    [skin(0x9c2418, 0.3), ...g.red], [skin(0x101214, 0.25), ...g.black], [skin(0xf2eee4, 0.3), ...g.white],
    [skin(0xc98a3c, 0.35), ...g.buff], [skin(0x9a6b42, 0.6), ...g.wood], [skin(0x1c2226, 0.2), ...g.glass],
    [K.mats.brass, ...g.gold],
  );
}

const LINER = { length: 0.56, beam: 0.068, deck: 0.05 };
const { length: L, beam: W, deck: H } = LINER;

// Half the width of the hull, t from 0 at the stern to 1 at the bow: rounded behind, straight-sided, then a sharp stem.
const plan = (t) => (W / 2) * (t < 0.2 ? Math.sqrt(Math.max(0, 1 - ((0.2 - t) / 0.2) ** 2.4)) : t > 0.66 ? 1 - ((t - 0.66) / 0.34) ** 2.1 : 1);
const sheer = (t) => 0.006 * Math.max(0, t - 0.55) ** 2 / 0.2 + 0.003 * Math.max(0, 0.3 - t) ** 2 / 0.09;   // decks rise towards both ends

// A solid with the plan of the ship between t0 and t1. levels: [y, share of the width, how far the stern is cut away]
function solid(t0, t1, levels, inset = 0) {
  const n = 64, pos = [], ix = [], R = 2 * (n + 1);
  for (const [y, k, cut = 0] of levels) for (const s of [1, -1]) for (let i = 0; i <= n; i++) { const u = (1 - Math.cos((i / n) * Math.PI)) / 2, t = t0 + (t1 - t0) * u; pos.push(-L / 2 + t * L + cut * (1 - u) ** 4, y + (y > 0.01 ? sheer(t) : 0), s * Math.max(0.0002, plan(t) * k - inset)); }
  const quad = (a, b, c, d) => ix.push(a, b, c, a, c, d);
  for (let j = 0; j + 1 < levels.length; j++) { const o = j * R, p = o + R, m = n + 1; for (let i = 0; i < n; i++) { quad(o + i, o + i + 1, p + i + 1, p + i); quad(o + m + i + 1, o + m + i, p + m + i, p + m + i + 1); } quad(o + m, o, p, p + m); quad(o + n, o + m + n, p + m + n, p + n); }
  const e = (levels.length - 1) * R, m = n + 1; for (let i = 0; i < n; i++) { quad(e + i, e + i + 1, e + m + i + 1, e + m + i); quad(i + 1, i, m + i, m + i + 1); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(ix);
  g.computeVertexNormals(); const round = g.toNonIndexed(), N = round.attributes.normal, P = round.attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < P.count; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1).sub(a); c.fromBufferAttribute(P, i + 2).sub(a); b.cross(c).normalize(); if (Math.abs(b.y) > 0.9) for (let q = 0; q < 3; q++) N.setXYZ(i + q, b.x, b.y, b.z); else for (let q = 0; q < 3; q++) { c.fromBufferAttribute(N, i + q); c.y = b.y; c.normalize(); N.setXYZ(i + q, c.x, c.y, c.z); } }   // crisp edges where decks meet sides
  return round;
}

// Lists of geometry by colour.
function liner() {
  const red = [], black = [], white = [], buff = [], wood = [], glass = [], gold = [], X = (t) => -L / 2 + t * L, V = (...a) => new THREE.Vector3(...a);
  const box = (list, x, y, z, a, b, c) => list.push(new THREE.BoxGeometry(a, b, c).translate(x, y, z));
  const rod = (list, r, a, b, seg = 6) => { const A = V(...a), B = V(...b), d = B.clone().sub(A); list.push(new THREE.CylinderGeometry(r, r, d.length(), seg).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())).translate(...A.add(B).multiplyScalar(0.5).toArray())); };

  red.push(solid(0, 1, [[0, 0.62, 0.05], [0.003, 0.84, 0.045], [0.008, 0.96, 0.035], [0.014, 1, 0.024], [0.0195, 1, 0.016]]));
  black.push(solid(0, 1, [[0.0195, 1, 0.016], [0.03, 1, 0.006], [0.0425, 1]])); gold.push(solid(0, 1, [[0.0425, 1.004], [0.0436, 1.004]])); white.push(solid(0, 1, [[0.0436, 1], [H, 1]]));
  wood.push(solid(0.012, 0.985, [[H, 1], [H + 0.0004, 1]], 0.0015));
  // raised bow and stern, then the decks stacked amidships
  for (const [a, b] of [[0.83, 1], [0, 0.13]]) { white.push(solid(a, b, [[H, 1], [H + 0.006, 1]])); wood.push(solid(a + 0.006, b - 0.008, [[H + 0.006, 1], [H + 0.0064, 1]], 0.0015)); }
  const decks = [[0.2, 0.755, 0.0092, 0.0005], [0.225, 0.735, 0.0082, 0.0035], [0.25, 0.715, 0.0075, 0.007]]; let y = H;
  for (const [a, b, h, inset] of decks) {
    white.push(solid(a, b, [[y, 1], [y + h, 1]], inset)); wood.push(solid(a - 0.006, b + 0.006, [[y + h, 1], [y + h + 0.0007, 1]], inset - 0.0012));
    const n = Math.round((b - a) * 118); for (let i = 1; i < n; i++) { const t = a + ((b - a) * i) / n; for (const s of [-1, 1]) box(glass, X(t), y + h * 0.55 + sheer(t), s * (plan(t) - inset), 0.0027, h * 0.42, 0.0006); }
    y += h + 0.0007;
  }
  for (const [yy, a, b] of [[0.0375, 0.07, 0.93], [0.0315, 0.09, 0.91], [0.0466, 0.05, 0.95]]) { const n = 74; for (let i = 0; i <= n; i++) { const t = a + ((b - a) * i) / n, turn = Math.atan2(plan(t + 0.004) - plan(t - 0.004), 0.008 * L); for (const s of [-1, 1]) (yy > 0.044 ? glass : gold).push(new THREE.CylinderGeometry(0.00085, 0.00085, 0.0008, 8).rotateX(Math.PI / 2).rotateY(-s * turn).translate(X(t), yy + sheer(t), s * plan(t))); } }   // portholes
  // bridge with its wings
  box(white, X(0.7), y + 0.004, 0, 0.018, 0.008, 0.036); box(wood, X(0.7), y + 0.0084, 0, 0.021, 0.0008, 0.066); for (let i = -4; i <= 4; i++) box(glass, X(0.7) + 0.0091, y + 0.0052, i * 0.0038, 0.0006, 0.0028, 0.0026);
  // four funnels, leaning back a little
  const tilt = 0.13, fun = [0.625, 0.52, 0.415, 0.31];
  for (const t of fun) {
    const place = (g, u) => g.scale(1.25, 1, 0.95).translate(0, u, 0).rotateZ(tilt).translate(X(t), y - 0.002, 0), cyl = (r, h) => new THREE.CylinderGeometry(r, r, h, 36, 1, true);
    box(white, X(t), y + 0.0025, 0, 0.034, 0.005, 0.026); buff.push(place(cyl(0.0094, 0.036), 0.018)); black.push(place(cyl(0.0096, 0.0115), 0.0415), place(new THREE.CylinderGeometry(0.0085, 0.0085, 0.001, 30), 0.043)); black.push(place(new THREE.RingGeometry(0.0084, 0.0096, 36).rotateX(-Math.PI / 2), 0.0472));
    for (const u of [0.012, 0.026]) buff.push(place(new THREE.TorusGeometry(0.0095, 0.0004, 6, 36).rotateX(Math.PI / 2), u)); rod(gold, 0.0005, [X(t) + 0.0118, y + 0.004, 0], [X(t) + 0.0072, y + 0.04, 0]);
  }
  // lifeboats along both sides, on their davits
  for (const t of [0.665, 0.63, 0.595, 0.56, 0.38, 0.345, 0.31, 0.275]) for (const s of [-1, 1]) { white.push(new THREE.SphereGeometry(1, 14, 10).scale(0.0078, 0.0034, 0.0032).translate(X(t), y + 0.0052, s * 0.0265)); for (const d of [-0.0062, 0.0062]) rod(white, 0.0004, [X(t) + d, y, s * 0.0285], [X(t) + d, y + 0.0088, s * 0.0262]); }
  // masts and rigging
  const m1 = [X(0.86) - 0.012, 0.158, 0], m2 = [X(0.13) - 0.012, 0.15, 0]; rod(buff, 0.0013, [X(0.86), H, 0], m1, 10); rod(buff, 0.0013, [X(0.13), H, 0], m2, 10); buff.push(new THREE.CylinderGeometry(0.0032, 0.0026, 0.005, 14).translate(X(0.86) - 0.006, 0.105, 0));
  rod(glass, 0.0003, m1, m2, 4); rod(glass, 0.0003, m1, [X(0.985), H + 0.008, 0], 4); rod(glass, 0.0003, m2, [X(0.015), H + 0.007, 0], 4); for (const [m, t] of [[m1, 0.8], [m2, 0.19]]) for (const s of [-1, 1]) for (const k of [0, 0.012]) rod(glass, 0.0003, m, [X(t + k), H, s * (plan(t + k) - 0.002)], 4);
  // cranes and hatches fore and aft
  for (const t of [0.79, 0.165]) box(white, X(t), H + 0.002, 0, 0.014, 0.004, 0.02); for (const t of [0.89, 0.075]) { box(white, X(t), H + 0.008, 0, 0.012, 0.004, 0.014); for (const s of [-1, 1]) rod(white, 0.0007, [X(t) - 0.01, H + 0.006, s * 0.009], [X(t) - 0.003, H + 0.018, s * 0.007]); }
  // rudder and three screws
  box(red, X(0) + 0.03, 0.013, 0, 0.018, 0.024, 0.0022);
  for (const [x, z, r] of [[0.044, 0, 0.0065], [0.066, 0.017, 0.0078], [0.066, -0.017, 0.0078]]) { rod(red, 0.0022, [X(0) + x, 0.009, z], [X(0) + x + 0.045, 0.01, z * 0.8], 10); gold.push(new THREE.SphereGeometry(0.0022, 10, 8).translate(X(0) + x, 0.009, z)); for (let i = 0; i < 3; i++) gold.push(new THREE.SphereGeometry(1, 10, 6).scale(0.0007, r / 2, 0.0024).rotateY(0.6).translate(0, r / 2, 0).rotateX((i * Math.PI * 2) / 3).translate(X(0) + x, 0.009, z)); }
  return { red, black, white, buff, wood, glass, gold };
}
