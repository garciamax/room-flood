// A small wooden pond yacht, 30 cm long: x runs from stern to bow, y up from the foot of the keel.
import * as THREE from 'three';
import { assemble } from '../shapes.js';

export default {
  mass: 0.21, rel: 0.5, low: 0.8, make,
  parts: [
    [0, -0.125, 0, 0.12, 0.013, 0.009],
    ...[-1, 1].map((s) => [0, -0.121, s * 0.018, 0.085, 0.011, 0.009]),
    [-0.005, -0.17, 0, 0.034, 0.034, 0.005],
    [-0.015, 0.05, 0.008, 0.055, 0.12, 0.004],
  ],
};

function make(K) {
  const g = yacht(), skin = (color, roughness) => K.std({ color, roughness }, { porous: 0 });
  const two = (color, roughness) => K.std({ color, roughness, side: THREE.DoubleSide }, { porous: 0.1 });
  return assemble(
    [skin(0xf4f1e8, 0.2), ...g.white], [two(0x1b3157, 0.3), ...g.navy], [skin(0xa8632e, 0.28), ...g.wood],
    [two(0xf3ead6, 0.85), ...g.sail], [K.mats.brass, ...g.brass], [skin(0x6a5b46, 0.8), ...g.line],
  );
}

const L = 0.3, B = 0.036, DECK = 0.092, WATER = 0.076, N = 44;
const beam = (t) => B * Math.max(0, Math.sin(Math.PI * Math.min(1, (t * 0.93 + 0.07) ** 0.82))) ** 0.75, sheer = (t) => DECK + 0.022 * (t - 0.42) ** 2 * (t > 0.42 ? 2 : 1);
const depth = (t) => 0.004 + 0.034 * Math.max(0, Math.sin(Math.PI * t)) ** 0.8;       // long overhangs at both ends

function surface(nu, nv, at) {                       // a smooth grid, at(u, v) for both from 0 to 1
  const pos = [], uv = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...at(i / nu, j / nv)); uv.push(i / nu, j / nv); if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const side = (s, from, to) => surface(N, 10, (t, v) => {
  const top = sheer(t), low = top - depth(t), y = Math.max(low, from(t, low) + (to(t, low) - from(t, low)) * v), k = Math.min(1, (top - y) / depth(t));
  return [-L / 2 + t * L, y, s * beam(t) * Math.sqrt(Math.max(0, 1 - k ** 2.2))];
});

// Lists of geometry by material.
function yacht() {
  const white = [], navy = [], wood = [], sail = [], brass = [], line = [], V = (...a) => new THREE.Vector3(...a), X = (t) => -L / 2 + t * L;
  const rod = (list, r, a, b, r2 = r, seg = 10) => { const A = V(...a), E = V(...b), d = E.clone().sub(A); list.push(new THREE.CylinderGeometry(r2, r, d.length(), seg).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())).translate(...A.add(E).multiplyScalar(0.5).toArray())); };
  const flip = (g, s) => { if (s > 0) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) [a[i], a[i + 1]] = [a[i + 1], a[i]]; g.computeVertexNormals(); } return g; };
  for (const s of [1, -1]) {
    white.push(flip(side(s, (t, low) => Math.max(low, WATER), (t) => sheer(t)), s)); navy.push(flip(side(s, (t, low) => low, (t, low) => Math.max(low, WATER)), s));
    const rail = []; for (let i = 0; i <= 40; i++) { const t = i / 40; rail.push(V(X(t), sheer(t) + 0.001, s * beam(t))); } wood.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rail), 80, 0.0017, 8));
  }
  wood.push(surface(N, 6, (t, v) => [X(t), sheer(t) + 0.0004 + 0.0015 * Math.sin(v * Math.PI), beam(t) * (1 - 2 * v)]));
  { const a = wood.at(-1).index.array; for (let i = 0; i < a.length; i += 3) [a[i], a[i + 1]] = [a[i + 1], a[i]]; wood.at(-1).computeVertexNormals(); }

  // fin keel with a lead bulb, and the rudder
  const fin = new THREE.Shape(); fin.moveTo(X(0.36), 0.066); fin.lineTo(X(0.66), 0.066); fin.lineTo(X(0.58), 0.008); fin.lineTo(X(0.4), 0.008); fin.closePath();
  navy.push(new THREE.ExtrudeGeometry(fin, { depth: 0.002, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 3 }).translate(0, 0, -0.001), new THREE.SphereGeometry(1, 28, 16).scale(0.036, 0.0078, 0.0085).translate(X(0.485), 0.0078, 0));
  const blade = new THREE.Shape(); blade.moveTo(X(0.15), 0.08); blade.lineTo(X(0.2), 0.077); blade.lineTo(X(0.19), 0.038); blade.lineTo(X(0.15), 0.038); blade.closePath(); navy.push(new THREE.ExtrudeGeometry(blade, { depth: 0.0016, bevelEnabled: false }).translate(0, 0, -0.0008)); rod(wood, 0.0011, [X(0.17), 0.096, 0], [X(0.27), 0.101, 0.006]);

  // cabin with portholes, a cockpit coaming
  const cab = new THREE.Shape(); cab.moveTo(-0.032, -0.0145); cab.lineTo(0.02, -0.0125); cab.quadraticCurveTo(0.036, 0, 0.02, 0.0125); cab.lineTo(-0.032, 0.0145); cab.closePath();
  wood.push(new THREE.ExtrudeGeometry(cab, { depth: 0.01, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 3, curveSegments: 14 }).rotateX(-Math.PI / 2).translate(X(0.48), DECK, 0)); white.push(new THREE.ExtrudeGeometry(cab, { depth: 0.0012, bevelSize: 0.0022, bevelThickness: 0.0008, bevelSegments: 2, curveSegments: 14 }).rotateX(-Math.PI / 2).translate(X(0.48), DECK + 0.0118, 0));
  for (const s of [-1, 1]) for (const x of [-0.02, -0.007, 0.006]) brass.push(new THREE.TorusGeometry(0.0024, 0.0006, 8, 18).translate(X(0.48) + x, DECK + 0.0062, s * 0.0152)); for (const s of [-1, 1]) wood.push(new THREE.BoxGeometry(0.045, 0.005, 0.0016).translate(X(0.27), DECK + 0.003, s * 0.0135)); for (const x of [-0.0225, 0.0225]) wood.push(new THREE.BoxGeometry(0.0016, 0.005, 0.0285).translate(X(0.27) + x, DECK + 0.003, 0));

  // mast, boom, sails full of wind, and the wires that hold it all up
  const mx = X(0.6), top = 0.412, boom = 0.128, tack = X(0.985);
  rod(wood, 0.0026, [mx, DECK, 0], [mx, top, 0], 0.0014); rod(wood, 0.0017, [mx, boom, 0], [X(0.1), boom, 0.02], 0.0013); brass.push(new THREE.SphereGeometry(0.0026, 14, 10).translate(mx, top + 0.001, 0));
  const E = V(X(0.11), boom + 0.003, 0.0195);
  sail.push(surface(20, 30, (u, v) => { const w = (1 - v) * (1 + 0.55 * v) + 0.015, belly = Math.sin(Math.PI * u ** 0.8) * 0.017 * (1 - v * 0.75); return [mx - 0.0025 + (E.x - mx) * u * w, boom + 0.003 + v * (top - boom - 0.016), E.z * u * w + belly]; }));
  const A = V(tack - 0.003, 0.113, 0), H = V(mx + 0.004, top - 0.05, 0), C = V(mx - 0.012, 0.119, 0.022);
  sail.push(surface(16, 26, (u, v) => { const p = A.clone().lerp(H, v), q = C.clone().lerp(H, v); p.lerp(q, u); p.z += Math.sin(Math.PI * u) * 0.013 * (1 - v); return p.toArray(); }));
  rod(line, 0.0004, [tack, sheer(0.985), 0], [mx, top - 0.045, 0], 0.0004, 5); rod(line, 0.0004, [X(0.01), sheer(0.01), 0], [mx, top, 0], 0.0004, 5); for (const s of [-1, 1]) rod(line, 0.0004, [mx - 0.003, DECK + 0.001, s * (beam(0.6) - 0.002)], [mx, top - 0.05, 0], 0.0004, 5); rod(line, 0.0004, [X(0.16), boom, 0.019], [X(0.19), DECK + 0.004, 0], 0.0004, 5);
  // a pennant
  navy.push(surface(10, 3, (u, v) => [mx - 0.0015 - u * 0.03, top - 0.002 - v * 0.011 * (1 - u * 0.95) - u * 0.004, Math.sin(u * 5) * 0.0025]));
  return { white, navy, wood, sail, brass, line };
}
