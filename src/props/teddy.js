// A sitting teddy bear, 37 cm tall, with real tufts of fur. It looks along +z.
import * as THREE from 'three';
import { merge, painted, plain, random, stretch } from '../shapes.js';
import { bead } from '../toys.js';

export default {
  mass: 0.42, rel: 0.2, low: 0.6, make,
  parts: [
    [0, -0.065, -0.035, 0.08, 0.112, 0.07], [0, 0.105, -0.025, 0.07, 0.065, 0.065],
    ...[-1, 1].flatMap((s) => [[s * 0.065, -0.14, 0.06, 0.04, 0.04, 0.075], [s * 0.1, -0.03, -0.005, 0.03, 0.06, 0.035]]),
  ],
};

// A limb: a long bead, thicker at the far end, from one point to another.
function limb(r, from, to) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), d = b.clone().sub(a);
  const g = new THREE.CapsuleGeometry(r, d.length(), 10, 22), p = g.attributes.position, l = d.length() / 2 + r;
  for (let i = 0; i < p.count; i++) { const k = 1 + 0.16 * (p.getY(i) / l); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  const m = a.add(b).multiplyScalar(0.5); return g.translate(m.x, m.y, m.z);
}

// Tufts: thin leaves that stand on the surface, combed a little downwards. Each is there twice, back to back,
// because the far side of a single one would be lit as if it faced the other way.
function fur(shapes, count, long, rnd) {
  const tris = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let sum = 0;
  for (const g of shapes.map(plain)) for (let i = 0, p = g.attributes.position; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a);
    sum += b.cross(c).length(); tris.push([g, i, sum]);
  }
  const pos = [], nor = [], uv = [], n = new THREE.Vector3(), o = new THREE.Vector3(), t = new THREE.Vector3(); let at = 0;
  for (let k = 0; k < count; k++) {
    const want = ((k + 0.5) / count) * sum; while (tris[at][2] < want) at++;
    const [g, i] = tris[at], P = g.attributes.position, N = g.attributes.normal; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    o.set(0, 0, 0); n.set(0, 0, 0);
    [1 - u - v, u, v].forEach((w, q) => { o.addScaledVector(a.fromBufferAttribute(P, i + q), w); n.addScaledVector(a.fromBufferAttribute(N, i + q), w); });
    n.normalize(); t.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).cross(n).normalize().multiplyScalar(0.0013);
    const tip = b.copy(n).multiplyScalar(0.8).add(c.set(rnd(-0.5, 0.5), rnd(-0.9, 0.1), rnd(-0.5, 0.5))).normalize().multiplyScalar(long * rnd(0.6, 1.2)).add(o);
    const l = [o.x - t.x, o.y - t.y, o.z - t.z], r = [o.x + t.x, o.y + t.y, o.z + t.z], top = tip.toArray();
    pos.push(...l, ...r, ...top, ...r, ...l, ...top);
    const x = rnd(), y = rnd(); for (let q = 0; q < 6; q++) { nor.push(n.x, n.y, n.z); uv.push(x + q * 0.01, y); }
  }
  const g = new THREE.BufferGeometry();
  for (const [k, l, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, s));
  return g;
}

async function make(K) {
  const rnd = random(77), look = (color) => ({ color, roughness: 1, normalScale: new THREE.Vector2(1.4, 1.4) });
  const [brown, cream] = await Promise.all([0xb07a45, 0xe6cda2].map((c) => K.surf('curly_teddy_natural', look(c), { porous: 0.6 })));
  const both = (f) => [-1, 1].flatMap(f), M = 0.185;
  const coat = [
    bead(0.1, 0, 0.115, -0.035, [0.86, 1.08, 0.78], 32), bead(0.08, 0, 0.272, -0.025, [1, 0.92, 0.88], 32),
    ...both((s) => [
      limb(0.034, [s * 0.05, 0.043, 0], [s * 0.078, 0.042, 0.092]), limb(0.027, [s * 0.078, 0.18, -0.02], [s * 0.112, 0.105, 0.025]),
      bead(0.031, s * 0.062, 0.335, -0.03, [1, 1, 0.5]),
    ]),
  ];
  const pale = [
    bead(0.038, 0, 0.252, 0.04, [1, 0.8, 0.8]), bead(0.07, 0, 0.115, 0.012, [0.72, 0.95, 0.5], 24),
    ...both((s) => [bead(0.02, s * 0.061, 0.334, -0.018, [1, 1, 0.45]), bead(0.026, s * 0.08, 0.043, 0.128, [0.95, 1.05, 0.3])]),
  ];
  for (const g of [...coat, ...pale]) { g.translate(0, -M, 0); stretch(g, 1.6, 1.2); }
  const many = K.LITE ? 0.35 : 1, g = new THREE.Group();
  merge([...coat, fur(coat, 12000 * many, 0.0105, rnd)], brown, g);
  merge([...pale, fur(pale, 2600 * many, 0.006, rnd)], cream, g);
  const bow = (s) => new THREE.ConeGeometry(0.024, 0.05, 20).scale(1, 1, 0.5).rotateZ(s * Math.PI / 2).translate(s * 0.026, 0.199 - M, 0.048);
  const mouth = (s) => new THREE.TorusGeometry(0.011, 0.0013, 6, 14, Math.PI * 0.8).rotateZ(Math.PI * 1.1).translate(s * 0.0105, 0.2475 - M, 0.0705);
  const face = painted(K, [
    ['#1c1210', bead(0.0115, 0, 0.264 - M, 0.069, [1.15, 0.8, 0.7]), ...both((s) => [bead(0.0085, s * 0.029, 0.288 - M, 0.0385), mouth(s)]), bead(0.0016, 0, 0.255 - M, 0.0715, [1, 5, 1], 8)],
    ['#ffffff', ...both((s) => [bead(0.002, s * 0.029 + 0.003, 0.2915 - M, 0.0458, [1, 1, 1], 8)])],
    ['#b8231c', bow(-1), bow(1), bead(0.011, 0, 0.199 - M, 0.051), new THREE.TorusGeometry(0.052, 0.006, 8, 30).rotateX(Math.PI / 2 + 0.12).scale(1, 1, 0.95).translate(0, 0.204 - M, -0.012)],
  ], { roughness: 0.25 });
  g.add(face); return g;
}
