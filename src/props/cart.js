// A coal tub, full, built standing on the rails. It rolls along x, so it needs a track.
import * as THREE from 'three';
import { assemble, merge, random, stretch } from '../shapes.js';
import { carpenter } from '../timber.js';
import { lump } from '../rock.js';
import { coal } from './coal.js';

export default {
  mass: 240, rel: 1.4, rail: [-2.5, 3.25], make, moved,
  parts: [[0, 0.06, 0, 0.52, 0.36, 0.37], [0, -0.38, 0, 0.42, 0.07, 0.33]],
};

const L = 0.5, W = 0.35, LO = 0.4, HI = 0.93;       // half length, half width, the bottom and the brim
const WHEEL = 0.13, ENDS = [-1, 1];

function moved(b) {
  b.axles ??= b.mesh.getObjectsByProperty('name', 'axle');
  for (const a of b.axles) a.rotation.z = -b.pos.x / WHEEL;
}

function planks(beam) {
  const list = [];
  for (let i = 0; i < 3; i++) {
    const y = LO + (i * (HI - LO)) / 3, e = y + (HI - LO) / 3 - 0.006;
    for (const s of ENDS) {
      list.push(beam(-L, L, y, e, s * W - 0.02, s * W + 0.02));
      list.push(beam(s * L - 0.02, s * L + 0.02, y, e, -W + 0.02, W - 0.02));
    }
  }
  list.push(beam(-L, L, LO - 0.03, LO, -W, W));
  for (const s of ENDS) list.push(beam(-L - 0.09, L + 0.09, LO - 0.12, LO - 0.03, s * 0.2 - 0.045, s * 0.2 + 0.045));
  return list;
}

function straps() {
  const list = [], ribs = [-L, -0.17, 0.17, L];
  const bar = (a, b, c, e, f, g) =>
    list.push(new THREE.BoxGeometry(b - a, e - c, g - f).translate((a + b) / 2, (c + e) / 2, (f + g) / 2));
  for (const s of ENDS) {
    const side = s * (W + 0.024), end = s * (L + 0.024);
    bar(-L - 0.03, L + 0.03, HI - 0.03, HI + 0.012, s * W - 0.028, s * W + 0.028);
    bar(s * L - 0.028, s * L + 0.028, HI - 0.03, HI + 0.012, -W, W);
    for (const x of ribs) bar(x - 0.03, x + 0.03, LO - 0.04, HI, side - 0.005, side + 0.005);
    for (const z of [-W, W]) {
      const c = z - 0.03 * Math.sign(z); bar(end - 0.005, end + 0.005, LO - 0.04, HI, c - 0.03, c + 0.03);
    }
    for (const x of ribs) for (const y of [LO + 0.08, LO + 0.26, LO + 0.43]) {
      list.push(new THREE.SphereGeometry(0.012, 8, 6).translate(x, y, s * (W + 0.03)));
    }
    // buffers with a ring to pull it by, and the bearings
    const out = s * (L + 0.1025);
    bar(out - 0.0125, out + 0.0125, LO - 0.14, LO - 0.01, -0.27, 0.27);
    list.push(new THREE.TorusGeometry(0.035, 0.009, 8, 20).translate(s * (L + 0.14), LO - 0.08, 0));
    for (const x of [-0.28, 0.28]) bar(x - 0.045, x + 0.045, 0.2, LO - 0.1, s * 0.22 - 0.02, s * 0.22 + 0.02);
  }
  return list;
}

function load(rnd, fine) {
  const heap = (x, z) => HI - 0.05 + 0.08 * (1 - x * x) * (1 - z * z);
  const top = new THREE.PlaneGeometry(L * 2 - 0.04, W * 2 - 0.04, 14, 10).rotateX(-Math.PI / 2);
  for (let i = 0, p = top.attributes.position; i < p.count; i++) {
    p.setY(i, heap(p.getX(i) / L, p.getZ(i) / W) + rnd(-0.01, 0.01));
  }
  top.computeVertexNormals();
  const list = [top];
  for (let i = 0; i < 190; i++) {
    const x = rnd(-0.92, 0.92), z = rnd(-0.88, 0.88), r = rnd(0.022, 0.062);
    const g = lump(r, i + 9000, x * (L - 0.04), heap(x, z) + r * 0.2, z * (W - 0.04), r > 0.045 ? fine + 1 : fine);
    list.push(stretch(g, 0.9));
  }
  return list;
}

function wheels() {
  const list = [], disc = (r, d, z, n = 32) =>
    list.push(new THREE.CylinderGeometry(r, r, d, n).rotateX(Math.PI / 2).translate(0, 0, z));
  for (const s of ENDS) {
    disc(WHEEL, 0.05, s * 0.3); disc(WHEEL + 0.025, 0.012, s * 0.268); disc(0.035, 0.03, s * 0.335, 16);
    for (let i = 0; i < 5; i++) {
      const g = new THREE.BoxGeometry(0.03, WHEEL * 0.9, 0.014).translate(0, WHEEL * 0.5, s * 0.328);
      list.push(g.rotateZ((i * Math.PI * 2) / 5));
    }
  }
  disc(0.018, 0.6, 0, 12); return list;
}

async function make(K) {
  const rnd = random(1649585519), { beam } = carpenter(rnd);
  const [wood, rust, black] = await Promise.all([
    K.surf('rough_wood', { color: 0xa39c92 }, { porous: 0.6 }),
    K.surf('rusty_metal_04', { color: 0xcfc4ba, metalness: 0.4, normalScale: new THREE.Vector2(0.8, 0.8) }, { porous: 0.15 }),
    coal(K),
  ]);
  const tub = assemble([wood, ...planks(beam)], [rust, ...straps()], [black, ...load(rnd, K.LITE ? 0 : 1)]);
  const front = merge(wheels(), rust, tub); front.name = 'axle'; front.position.set(0.28, 0.116 + WHEEL, 0);
  const back = front.clone(); back.position.x = -0.28; tub.add(back);
  return tub;
}
