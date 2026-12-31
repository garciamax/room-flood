import * as THREE from 'three';
import { DOOR, ROOM } from '../../config.js';
import { makeKit } from '../../kit.js';
import { addFacades } from './facades.js';
import { addGate, addPassageThings } from './gate.js';
import { BOLLARDS, PASSAGE, PAVEMENT, PORCH, TREADS, YARD } from './layout.js';
import { addBeyond, addFirewall, addTree } from './outside.js';
import { addWaterWorks } from './waterworks.js';

const flat = (k) => new THREE.Vector2(k, k);

export async function build(scene, renderer) {
  const K = await makeKit(scene, renderer), { std, surf, box, prop } = K;
  const [cobble, stone, step, plaster, brick, rust] = await Promise.all([
    surf('cobblestone_floor_04', { color: 0xb0aca4 }, { porous: 0.5 }),
    surf('concrete_wall_008', { color: 0xa9a498 }, { porous: 0.55, grime: 0.3 }),
    surf('concrete_floor_02', { color: 0xaaa69c }, { porous: 0.55 }),
    surf('cracked_concrete_wall', { color: 0xd8c9a4, normalScale: flat(0.8) }, { porous: 0.6, grime: 0.35 }),
    surf('red_brick_03', { color: 0xc4ab9a }, { porous: 0.6, grime: 0.3 }),
    surf('rusty_metal_04', { color: 0xb8a798, metalness: 0.35, normalScale: flat(0.8) }, { porous: 0.15 }),
  ]);
  const iron = std({ color: 0x24282a, roughness: 0.55, metalness: 0.65 }, { porous: 0.05 });
  const M = { cobble, stone, step, plaster, brick, rust, iron };

  // --- the ground, the steps of the entrance, the pavement and the iron posts
  const { x0, x1, z0, z1 } = ROOM, T = 0.24, d = DOOR, Y = YARD, A = PASSAGE;
  box(x0 - T, d.end + T, -T, 0, z0 - T, z1 + T, cobble, 0.42).castShadow = false;
  const slab = ([a, b, c, e, t]) => {
    box(a, b, 0, t - 0.05, c, e, stone, 0.5);
    box(a, b + 0.015, t - 0.05, t, c, e + (e < z1 ? 0.015 : 0), step, 0.5);
  };
  slab([PORCH.x0, PORCH.x1, PORCH.z0, PORCH.z1, PORCH.top]); TREADS.forEach(slab);
  const [pa, pb, pc, pe, pt] = PAVEMENT;
  box(pa, pb, 0, pt, pc + 0.14, pe, step, 0.5);
  for (let x = pa; x < pb - 0.1; x += 1.1) box(x + 0.004, Math.min(pb, x + 1.1) - 0.004, 0, pt + 0.004, pc, pc + 0.14, stone, 0.6);
  for (const [x, z, r, t] of BOLLARDS) {
    const p = [[0, t], [r * 0.45, t - 0.01], [r * 0.7, t - 0.05], [r * 0.62, t - 0.12], [r * 0.7, 0.2], [r, 0.12], [r, 0]];
    const m = new THREE.Mesh(new THREE.LatheGeometry(p.reverse().map((q) => new THREE.Vector2(...q)), 28), iron);
    m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; scene.add(m);
  }

  // --- the passage: side walls, a flat vault on them, and the wall round the street gate
  for (const s of [-1, 1]) {
    const a = s * A.z, b = s * (A.z + T), lo = Math.min(a, b), hi = Math.max(a, b);
    box(A.x0 + 0.02, x1, 0.62, A.h, lo, hi, plaster, 0.4);
    box(A.x0 + 0.02, x1, 0, 0.62, lo - (s > 0 ? 0.02 : 0), hi + (s < 0 ? 0.02 : 0), stone, 0.4);
  }
  addVault(scene, plaster);
  const wx = x1 + 0.12, side = (c, e, lo = 0, hi = A.h) => box(x1, wx, lo, hi, c, e, plaster, 0.4);
  side(-A.z, d.z0); side(d.z1, A.z); side(d.z0, d.z1, d.y1);
  // the roof of the house keeps the sun off the passage
  box(Y.x1 + 0.3, d.end + T, 4.4, 4.6, z0 - T, z1 + T, iron);

  const door = await addGate(scene, K, M);
  await Promise.all([addPassageThings(scene, K, M), addFacades(scene, K, M), addFirewall(scene, K, M), addTree(scene, K)]);
  addBeyond(scene, K, M);
  const { valve, turn } = await addWaterWorks(scene, K, M), grate = K.addDrain();

  const { sun, sky } = K.addDaylight();
  const lamps = [[3.1, 3.45, 0, 7], [5.8, 3.45, 0, 7], [-2.4, 2.86, -4.0, 3]];
  const [bulb] = lamps.map(([x, y, z, p]) => K.addBulb(0xffc98e, p, x, y, z, 9));
  await Promise.all([K.outside, K.load()]);
  return { sun, sky, bulb, door, valve, grate, prop, turn };
}

// A flat arch over the passage, from the spring line at the walls up to the crown.
function addVault(scene, mat) {
  const { x0, x1, z, spring, h } = PASSAGE, n = 28, pos = [], nor = [], uv = [], idx = [];
  const at = (t) => [Math.cos(t) * z, spring + Math.sin(t) * (h - spring)];
  let along = 0, last = at(0);
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI, [c, y] = at(t), l = Math.hypot(Math.cos(t) / z, Math.sin(t) / (h - spring));
    along += Math.hypot(c - last[0], y - last[1]); last = [c, y];
    for (const x of [x0, x1 + 0.02]) {
      pos.push(x, y, c); uv.push(x * 0.4, along * 0.4);
      nor.push(0, -Math.sin(t) / (h - spring) / l, -Math.cos(t) / z / l);
    }
    if (i < n) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const g = new THREE.BufferGeometry(); g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = true; scene.add(m);
}
