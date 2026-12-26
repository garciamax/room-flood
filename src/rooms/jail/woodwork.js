// The stairs, the ceiling, the cabinet and the bunk.
import * as THREE from 'three';
import { ROOM, WELL } from '../../config.js';
import { merge, random } from '../../shapes.js';
import { carpenter } from '../../timber.js';
import { bead, block, rod } from '../../toys.js';
import { BUNK, CABINET, FLIGHT, FOOT, N, RAIL, RISE, RUN, slope, treads } from './layout.js';

const Y = new THREE.Vector3(0, 1, 0);
const { beam } = carpenter(random(60221));
const strut = (a, b, w, d) => {                    // from one point to another, w along z when it lies in the plane of the stairs
  const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), l = p.distanceTo(q);
  const g = beam(-w / 2, w / 2, -l / 2, l / 2, -d / 2, d / 2);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, q.clone().sub(p).normalize()));
  return g.translate(...p.add(q).multiplyScalar(0.5).toArray());
};

export function addStairs(scene, { oak, tread }) {
  const { z0, z1, thick, deck } = FLIGHT, thickList = [], steps = [], end = treads[N - 1][1], edge = 0.02;
  steps.push(beam(treads[0][0] + edge, treads[0][1], RISE - thick, RISE, z0 - 0.02, z1), beam(treads[0][0] + edge + 0.025, treads[0][1] - 0.01, 0, RISE - thick, z0 + 0.02, z1));
  for (const [a, b, y] of treads.slice(1)) steps.push(beam(a - 0.012, b, y - thick, y, z0 + 0.004, z1 - 0.004));
  const n = 5, w = (z1 - z0) / n; for (let i = 0; i < n; i++) steps.push(beam(end - 0.015, ROOM.x1, deck - thick, deck, z0 + i * w + 0.002, z0 + (i + 1) * w - 0.002));
  // strings on both sides, cut to steps on top like the ones in an old house: a block under the end of every tread
  for (const z of [z0 + 0.02, z1 - 0.03]) {
    const up = (x) => slope(x) - RISE - 0.075;
    thickList.push(strut([FOOT + 0.24, 0.09, z], [end + 0.05, up(end + 0.05) + 0.09, z], 0.2, 0.045));
    for (const [a, b, y] of treads.slice(1)) thickList.push(beam(a + 0.02, b - 0.004, y - thick - 0.13, y - thick, z - 0.0215, z + 0.0215));
  }
  thickList.push(beam(end, ROOM.x1, deck - thick - 0.14, deck - thick, z0, z0 + 0.05), beam(end + 0.02, end + 0.07, deck - thick - 0.14, deck - thick, z0, z1));
  // newel post with a cap, handrail and balusters. Past the front of the cell the bars take over.
  const z = z0 - 0.02, last = treads.findLast(([, b]) => b <= 2)[1], nx = FOOT + 0.06, top = (x) => slope(x) - RISE / 2 + RAIL;
  thickList.push(beam(nx - 0.05, nx + 0.05, 0, top(nx) + 0.14, z - 0.05, z + 0.05), beam(nx - 0.066, nx + 0.066, 0, 0.16, z - 0.066, z + 0.066));
  thickList.push(beam(nx - 0.066, nx + 0.066, top(nx) + 0.14, top(nx) + 0.17, z - 0.066, z + 0.066), new THREE.ConeGeometry(0.075, 0.05, 4).rotateY(Math.PI / 4).translate(nx, top(nx) + 0.195, z));
  thickList.push(strut([nx, top(nx), z], [last - 0.06, top(last - 0.06), z], 0.05, 0.075));
  for (const [a, b, y] of treads) if (b <= last && a > nx) thickList.push(beam((a + b) / 2 - 0.017, (a + b) / 2 + 0.017, y - 0.01, top((a + b) / 2), z - 0.017, z + 0.017));
  merge(thickList, oak, scene); merge(steps, tread, scene);
}

// Beams along z carry the floor of the office. boards: sawyer's, laid along x.
export function addCeiling(scene, { oak, pine, saw }) {
  const { x0, x1, z0, z1, h } = ROOM, list = [], laid = [], wide = 0.21, n = Math.round((z1 - z0) / wide), w = (z1 - z0) / n;
  for (let i = 0; i < n; i++) {
    const z = z0 + (i + 0.5) * w, to = z > WELL.z0 ? WELL.x0 : x1;
    laid.push(saw.board(to - x0, w - 0.005, 0.02).rotateZ(-Math.PI / 2).rotateX(Math.PI / 2).translate(x0, h + 0.02, z));
  }
  for (let x = x0 + 0.5; x < x1; x += 0.78) list.push(beam(x - 0.05, x + 0.05, h - 0.17, h + 0.005, z0, x > WELL.x0 - 0.12 ? WELL.z0 - 0.05 : z1));
  list.push(beam(WELL.x0 - 0.06, x1, h - 0.17, h + 0.16, WELL.z0 - 0.06, WELL.z0), beam(WELL.x0 - 0.06, WELL.x0, h - 0.17, h + 0.16, WELL.z0, z1));
  merge(list, oak, scene); merge(laid, pine, scene);
}

// Nine drawers for cards, an open shelf above them, doors below.
export function addCabinet(scene, K, { red, books }) {
  const [x0, x1, z0, z1, h] = CABINET, list = [], tags = [], t = 0.035, f = z1 - 0.03, w = (x1 - x0 - 2 * t) / 3;
  list.push(beam(x0, x0 + t, 0, h - 0.06, z0, f), beam(x1 - t, x1, 0, h - 0.06, z0, f), beam(x0 + t, x1 - t, 0.02, h - 0.06, z0, z0 + 0.02));
  list.push(beam(x0 - 0.06, x1 + 0.06, h - 0.035, h, z0, z1 + 0.04), beam(x0 - 0.035, x1 + 0.035, h - 0.065, h - 0.035, z0, z1 + 0.015));
  const lines = [0.08, 0.53, 0.86, 1.19, 1.52];    // the boards between the rows
  for (const y of lines) list.push(beam(x0 + t, x1 - t, y - 0.03, y, z0 + 0.02, f));
  list.push(beam(x0, x1, 0, 0.1, f, z1), beam(x0, x1, h - 0.13, h - 0.06, f, z1));
  for (let i = 0; i <= 3; i++) { const x = x0 + (i * (x1 - x0 - 0.05)) / 3; list.push(beam(x, x + 0.05, 0.1, i % 3 ? 1.52 : h - 0.13, f, z1)); }
  for (const y of lines.slice(1)) list.push(beam(x0 + 0.05, x1 - 0.05, y - 0.045, y + 0.005, f, z1 - 0.002));
  for (let i = 0; i < 3; i++) {
    const a = x0 + (i * (x1 - x0 - 0.05)) / 3 + 0.05, b = x0 + ((i + 1) * (x1 - x0 - 0.05)) / 3;
    list.push(beam(a, b, 0.1, 0.485, f - 0.02, f + 0.006));
    for (let k = 1; k < 4; k++) {
      const c = lines[k] + 0.005, d = lines[k + 1] - 0.045, m = (a + b) / 2, y = (c + d) / 2, o = [0.004, -0.002, 0.012, 0][(i * 2 + k) % 4];
      list.push(beam(a + 0.003, b - 0.003, c + 0.003, d - 0.003, z0 + 0.1, f + o), beam(a + 0.03, b - 0.03, c + 0.03, d - 0.03, f + o - 0.002, f + o + 0.007));
      tags.push(block(m - 0.062, m + 0.062, y - 0.032, y + 0.032, f + o + 0.004, f + o + 0.013, 0.003), bead(0.012, m, y - 0.014, f + o + 0.022, [1, 1, 1], 14));
    }
  }
  merge(list, red, scene); merge(tags, K.std({ color: 0xb09a63, roughness: 0.42, metalness: 0.75 }, { porous: 0 }), scene);
  // paper in the frames
  const slips = []; for (let i = 0; i < 3; i++) for (let k = 1; k < 4; k++) { const a = x0 + ((i + 0.5) * (x1 - x0 - 0.05)) / 3 + 0.025, y = (lines[k] + lines[k + 1]) / 2 - 0.02; slips.push(block(a - 0.05, a + 0.05, y + 0.004, y + 0.026, f + 0.012, f + 0.0262, 0.001)); }
  merge(slips, K.std({ color: 0xd9cba4, roughness: 0.9 }, { porous: 0.4 }), scene);
  // files on the open shelf, some of them leaning
  const rnd = random(5077), rows = books.map((m) => [m]); let x = x0 + 0.06;
  while (x < x1 - 0.62) {
    const b = rnd(0.028, 0.055), tall = rnd(0.2, 0.27), d = rnd(0.17, 0.21);
    rows[Math.floor(rnd(0, rows.length - 0.001))].push(block(x, x + b - 0.002, 1.521, 1.521 + tall, f - 0.06 - d, f - 0.06, 0.004)); x += b;
  }
  rows[0].push(block(0, 0.045, 0, 0.25, f - 0.25, f - 0.06, 0.004).rotateZ(0.32).translate(x + 0.082, 1.521, 0));
  for (const [m, ...g] of rows) if (g.length) merge(g, m, scene);
}

// Boards on two bearers, hung from the wall on chains.
export function addBunk(scene, { oak, iron }) {
  const [x0, x1, z0, z1, y] = BUNK, list = [], metal = [], n = 4, w = (z1 - z0) / n;
  for (let i = 0; i < n; i++) list.push(beam(x0, x1, y - 0.03, y, z0 + i * w + 0.003, z0 + (i + 1) * w - 0.003));
  for (const x of [x0 + 0.25, x1 - 0.25]) {
    list.push(beam(x - 0.03, x + 0.03, y - 0.08, y - 0.03, z0, z1 - 0.01));
    const a = [x, y + 0.01, z1 - 0.03], b = [x, 1.35, z0 + 0.02], l = Math.hypot(b[1] - a[1], b[2] - a[2]), k = Math.round(l / 0.036), lean = Math.atan2(b[2] - a[2], b[1] - a[1]);
    for (let i = 0; i < k; i++) {
      const t = (i + 0.5) / k, g = new THREE.TorusGeometry(0.0125, 0.0036, 6, 12).scale(1, 1.75, 1); if (i % 2) g.rotateY(Math.PI / 2);
      metal.push(g.rotateX(lean).translate(x, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t));
    }
    metal.push(new THREE.TorusGeometry(0.022, 0.006, 8, 16).translate(b[0], b[1], b[2]), block(x - 0.03, x + 0.03, 1.31, 1.4, z0, z0 + 0.008, 0.002), rod(0.007, [x, y + 0.02, z1 - 0.03], [x, y - 0.09, z1 - 0.03], 8));
  }
  merge(list, oak, scene); merge(metal, iron, scene);
}
