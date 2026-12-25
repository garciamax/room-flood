// The steel of the hangar: columns and roof trusses, the crane that runs over the tank, and the gantry beside it.
import * as THREE from 'three';
import { ROOM } from '../../config.js';
import { merge } from '../../shapes.js';
import { rod } from '../../toys.js';
import { CRANE, GANTRY, TREADS } from './layout.js';

const bar = (x0, x1, y0, y1, z0, z1) =>
  new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0)
    .translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);

export function addTrusses(scene, K, { frame }, posts) {
  const list = [], { z0, z1, h } = ROOM, low = h - 0.5;
  for (const x of posts) {
    for (const [a, b] of [[z0, z0 + 0.16], [z1 - 0.16, z1]]) {   // a column with two flanges
      list.push(bar(x - 0.09, x + 0.09, 0, h, a, a + 0.016), bar(x - 0.09, x + 0.09, 0, h, b - 0.016, b));
      list.push(bar(x - 0.006, x + 0.006, 0, h, a, b), bar(x - 0.14, x + 0.14, 0, 0.02, a, b + (a > 0 ? 0 : 0.04)));
    }
    for (const y of [low, h - 0.06]) list.push(bar(x - 0.05, x + 0.05, y, y + 0.05, z0, z1));
    const n = 12, step = (z1 - z0) / n;
    for (let i = 0; i < n; i++) {
      const a = z0 + i * step, up = i % 2;
      list.push(rod(0.018, [x, up ? h - 0.04 : low + 0.03, a], [x, up ? low + 0.03 : h - 0.04, a + step], 6));
    }
  }
  for (const z of [-3.6, -1.8, 0, 1.8, 3.6]) list.push(bar(ROOM.x0, ROOM.x1, h - 0.1, h, z - 0.03, z + 0.03));
  merge(list, frame, scene);
}

export function addCrane(scene, K, { frame, yellow, steel, dark }) {
  const { x, rail: y } = CRANE, { x0, x1, z0, z1 } = ROOM, beams = [], body = [], links = [], black = [];
  for (const s of [-1, 1]) {                       // a rail on brackets along each wall
    const z = s > 0 ? z1 - 0.3 : z0 + 0.3; beams.push(bar(x0, x1, y - 0.2, y - 0.04, z - 0.06, z + 0.06));
    links.push(bar(x0, x1, y - 0.04, y, z - 0.025, z + 0.025));
  }
  for (const s of [-0.2, 0.2]) {
    body.push(bar(x + s - 0.07, x + s + 0.07, y + 0.1, y + 0.4, z0 + 0.2, z1 - 0.2));
  }
  for (const z of [z0 + 0.3, z1 - 0.3]) {
    body.push(bar(x - 0.5, x + 0.5, y + 0.04, y + 0.2, z - 0.09, z + 0.09));
    for (const s of [-0.36, 0.36]) black.push(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 20).rotateX(Math.PI / 2).translate(x + s, y + 0.07, z));
  }
  // the trolley, its chain and the hook
  const z = 0.9, hook = 3.35; body.push(bar(x - 0.3, x + 0.3, y + 0.4, y + 0.56, z - 0.22, z + 0.22));
  black.push(new THREE.CylinderGeometry(0.11, 0.11, 0.34, 24).rotateZ(Math.PI / 2).translate(x, y + 0.22, z));
  for (let i = 0, n = Math.round((y + 0.1 - hook) / 0.06); i < n; i++) {
    const g = new THREE.TorusGeometry(0.024, 0.007, 6, 12).scale(1, 1.6, 1);
    links.push(g.rotateY(i % 2 ? Math.PI / 2 : 0).translate(x, hook + 0.1 + i * 0.06, z));
  }
  body.push(bar(x - 0.07, x + 0.07, hook - 0.06, hook + 0.1, z - 0.05, z + 0.05));
  links.push(new THREE.TorusGeometry(0.075, 0.02, 10, 24, 4.3).rotateZ(2.3).translate(x, hook - 0.17, z));
  merge(beams, frame, scene); merge(body, yellow, scene); merge(links, steel, scene); merge(black, dark, scene);
}

export function addGantry(scene, K, { frame, yellow, steel }) {
  const G = GANTRY, { x0, x1, z0, z1, top } = G, posts = [], deck = [], rail = [];
  for (const x of G.posts) {
    for (const z of [z0 + 0.05, z1 - 0.05]) posts.push(bar(x - 0.035, x + 0.035, 0, top - 0.06, z - 0.035, z + 0.035), bar(x - 0.09, x + 0.09, 0, 0.012, z - 0.05, z + 0.05));
    posts.push(rod(0.014, [x, 0.2, z0 + 0.05], [x, top - 0.2, z1 - 0.05], 6), rod(0.014, [x, top - 0.2, z0 + 0.05], [x, 0.2, z1 - 0.05], 6));
  }
  for (const z of [z0, z1 - 0.05]) posts.push(bar(x0, x1, top - 0.1, top - 0.012, z, z + 0.05));
  // an open grating, so that water falls through
  for (let x = x0; x < x1; x += 0.045) deck.push(bar(x, x + 0.006, top - 0.03, top, z0, z1));
  for (let z = z0; z <= z1; z += 0.1) deck.push(bar(x0, x1, top - 0.02, top - 0.012, z - 0.003, z + 0.003));
  // the steps between two strings, and rails on both sides of them
  const [run, rise] = G.step, slope = rise / run, end = x1 + run * 10;
  for (const [x, y] of TREADS) {
    for (let k = 0; k < 7; k++) deck.push(bar(x + k * 0.042, x + k * 0.042 + 0.008, y - 0.035, y, z0 + 0.12, z1 - 0.12));
    for (const z of [z0 + 0.12, z1 - 0.14]) deck.push(bar(x, x + run, y - 0.04, y, z, z + 0.02));
  }
  for (const z of [z0 + 0.09, z1 - 0.09]) {
    const g = bar(0, Math.hypot(run * 10, rise * 10), -0.18, 0.04, -0.015, 0.015);
    posts.push(g.rotateZ(-Math.atan(slope)).translate(x1, top - 0.02, z));
  }
  const tube = (a, b) => rail.push(rod(0.018, a, b, 10)), zb = z1 - 0.02;
  for (const y of [0.52, 1.03]) { tube([x0 + 0.02, top + y, zb], [x1, top + y, zb]); tube([x0 + 0.02, top + y, z0], [x0 + 0.02, top + y, zb]); }
  for (let i = 0; i <= 4; i++) { const x = x0 + 0.02 + ((x1 - x0 - 0.02) * i) / 4; tube([x, top - 0.05, zb], [x, top + 1.03, zb]); }
  tube([x0 + 0.02, top - 0.05, z0 + 0.02], [x0 + 0.02, top + 1.03, z0 + 0.02]);
  const zs = z1 - 0.09; tube([x1, top + 1.03, zb], [end, 1.03, zs]);
  for (let i = 1; i <= 10; i += 3) { const x = x1 + run * i; tube([x, top - rise * i, zs], [x, top - rise * i + 1.03, zs]); }
  rail.push(bar(x0, x1, top, top + 0.1, zb - 0.004, zb + 0.004));
  K.box(end - run, end + 0.1, 0, 0.2, z0 + 0.1, z1 - 0.1, K.mats.conc);
  merge(posts, frame, scene); merge(deck, steel, scene); merge(rail, yellow, scene);
}
