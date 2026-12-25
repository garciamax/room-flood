// The timber of the tower: the frame round the shaft, stairs, gallery and roof.
import * as THREE from 'three';
import { ROOM } from '../../config.js';
import { merge, random } from '../../shapes.js';
import { carpenter } from '../../timber.js';
import { rod } from '../../toys.js';
import { DECK, FRAME, RAIL, THICK, TURN, UP } from './layout.js';

const Y = new THREE.Vector3(0, 1, 0);

export function addTimber(scene, { oak, boards, iron }) {
  const rnd = random(77317), { beam } = carpenter(rnd), { in: I, half: H, low, top, bearer } = FRAME, { x0: W, h } = ROOM, R = -W;
  const thick = [], planks = [], metal = [];
  // A squared timber from one point to another, w wide and d deep.
  const strut = (a, b, w, d, list = thick) => {
    const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), l = p.distanceTo(q);
    const g = beam(-w / 2, w / 2, -l / 2, l / 2, -d / 2, d / 2);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, q.clone().sub(p).normalize()));
    list.push(g.translate(...p.add(q).multiplyScalar(0.5).toArray()));
  };

  // --- posts, the ring of beams under the bell, braces, and what the axle lies on
  for (const x of [-I, I]) for (const z of [-I, I]) {
    thick.push(beam(x - H, x + H, 0.12, h, z - H, z + H));
    const s = -Math.sign(x), t = -Math.sign(z);
    strut([x, low - 0.75, z], [x + s * 0.7, low + 0.03, z], 0.09, 0.09); strut([x, low - 0.75, z], [x, low + 0.03, z + t * 0.7], 0.09, 0.09);
  }
  for (const v of [-I, I]) {
    thick.push(beam(v - H, v + H, low, top, -R, R), beam(-R, R, low + 0.02, top - 0.02, v - H + 0.01, v + H - 0.01));
    thick.push(beam(v - H, v + H, h - 0.2, h, -R, R), beam(-R, R, h - 0.18, h - 0.01, v - H + 0.01, v + H - 0.01));
  }
  for (const z of [-0.8, 0.8]) thick.push(beam(-I, I, top, bearer, z - 0.07, z + 0.07));

  // --- landings and gallery: joists, with boards across them
  const floor = (a, b, c, d, y, along) => {
    const n = Math.round((along ? d - c : b - a) / 0.19), s = (along ? d - c : b - a) / n;
    for (let i = 0; i < n; i++) {
      const o = (along ? c : a) + i * s, e = o + s - 0.006, t = y - rnd(0, 0.004);
      planks.push(along ? beam(a, b, y - THICK, t, o, e) : beam(o, e, y - THICK, t, c, d));
    }
    for (const k of [0.05, 0.5, 0.95]) {
      if (along) { const x = a + (b - a) * k; thick.push(beam(x - 0.045, x + 0.045, y - 0.19, y - THICK, c, d)); }
      else { const z = c + (d - c) * k; thick.push(beam(a, b, y - 0.19, y - THICK, z - 0.045, z + 0.045)); }
    }
  };
  floor(-R, -I, I, R, TURN, false); floor(-R, R, -R, -I, DECK, false); floor(I, R, -I, I, DECK, true);

  // --- the stairs. On paper both flights run the same way; at() turns that into the room.
  const flights = [[UP[0], (s, y, k) => [s, y, I + k], 0], [UP[1], (s, y, k) => [-I - k, y, s], TURN]];
  for (const [steps, at, base] of flights) {
    const run = steps[0][1] - steps[0][0], deep = R - I;
    steps.forEach(([a, b, y], i) => {
      if (base || i) {
        const p = at(a - 0.025, 0, 0.02), q = at(b, 0, deep), lo = (k) => Math.min(p[k], q[k]), hi = (k) => Math.max(p[k], q[k]);
        planks.push(beam(lo(0), hi(0), y - THICK, y, lo(2), hi(2)));
      }
      const mid = (a + b) / 2; if (i % 2 === 0) strut(at(mid, y - 0.02, 0), at(mid, y + RAIL + 0.02, 0), 0.035, 0.035);
    });
    const s0 = steps[0][1], s1 = steps.at(-1)[0], y0 = base, y1 = steps.at(-1)[2], rise = steps[0][2] - base;
    for (const k of [0.03, deep - 0.03]) strut(at(s0, y0 - 0.02 + (base ? 0 : 0.1), k), at(s1, y1 - 0.02, k), 0.05, 0.22);
    strut(at(s0, y0 + rise / 2 + RAIL, 0), at(s1, y1 + rise / 2 + RAIL, 0), 0.06, 0.07);
    strut(at(s0, y0 + rise / 2 + 0.5, 0), at(s1, y1 + rise / 2 + 0.5, 0), 0.03, 0.05);
  }
  // rails round the gallery
  const rail = (a, b) => {
    for (const [y, w, d] of [[RAIL, 0.07, 0.07], [0.5, 0.035, 0.05]]) strut([a[0], DECK + y, a[1]], [b[0], DECK + y, b[1]], w, d);
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.45));
    for (let i = 1; i < n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; strut([x, DECK, z], [x, DECK + RAIL, z], 0.04, 0.04); }
  };
  rail([-I, -I], [I, -I]); rail([I, -I], [I, I]); rail([I, I], [R, I]);

  // --- the roof: four slopes of boards on rafters, up to a point
  const tip = [0, h + 2.7, 0], eave = R + 0.05;
  for (const s of [-1, 1]) for (const t of [-1, 1]) strut([s * eave, h, t * eave], tip, 0.12, 0.14);
  for (const k of [-0.62, -0.31, 0, 0.31, 0.62]) for (const s of [-1, 1]) {
    const up = 1 - Math.abs(k), y = h + 2.7 * up, o = s * eave * (1 - up), e = k * eave;
    strut([e, h, s * eave], [e, y, o], 0.08, 0.1); strut([s * eave, h, e], [o, y, e], 0.08, 0.1);
  }
  thick.push(beam(-0.07, 0.07, h + 1.3, h + 2.75, -0.07, 0.07));
  for (const s of [-1, 1]) { strut([0, h + 1.35, 0], [s * 1.2, h + 1.32, 0], 0.09, 0.09); strut([0, h + 1.45, 0], [0, h + 1.42, s * 1.2], 0.09, 0.09); }

  // iron straps where posts and beams meet
  for (const x of [-I, I]) for (const z of [-I, I]) {
    for (const y of [0.5, low - 0.06, top + 0.05]) metal.push(new THREE.BoxGeometry(H * 2 + 0.012, 0.05, H * 2 + 0.012).translate(x, y, z));
    for (const s of [-1, 1]) metal.push(rod(0.012, [x + s * (H + 0.012), low + 0.12, z], [x - s * (H + 0.012), low + 0.12, z], 8));
  }
  merge(thick, oak, scene); merge(planks, boards, scene); merge(metal, iron, scene);
}
