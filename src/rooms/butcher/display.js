// The counter with its lit display, the marble bench, the shop window's ledge, the shelves, and knives on the wall.
import * as THREE from 'three';
import { merge, painted, random } from '../../shapes.js';
import { bead, block, rod, swept } from '../../lean.js';
import { cut, picture, write } from '../../toys.js';
import { blotch, linkLine } from '../../meat.js';
import { ROOM } from '../../config.js';
import { BENCH, COUNTER, PLINTH, SHELVES } from './layout.js';

export function addCounter(scene, K, { tiles, marble, steel, oxblood, dark }) {
  const { box } = K, { x: [a, b], z: [c, d], top, glass, foot } = COUNTER, S = 0.5, t = 0.045, e = 0.02;
  // Everything but the slab stands back 2 cm, so that what runs over hangs in front of it.
  const x0 = a + e, x1 = b - e, z0 = c + e, z1 = d - e, m = glass;
  box(x0, x1, 0.1, foot, z0, z1, tiles, S); box(x0 + 0.03, x1 - 0.03, 0, 0.1, z0 + 0.03, z1 - 0.03, dark);
  box(x0 - 0.004, x1 + 0.004, foot - 0.07, foot, z0 - 0.004, z1 + 0.004, oxblood);
  box(m, x1, foot, top - t, z0, z1, tiles, S); box(a, b, top - t, top, c, d, marble);
  // the display: a steel floor and back, posts at the corners, glass in front and at the end
  const y0 = foot, y1 = top - t, list = [block(x0, m, y0, y0 + 0.03, z0, z1, 0.002), block(x0, m, y0, y1, z1 - 0.012, z1, 0.002)];
  for (const x of [x0, (x0 + m) / 2 - 0.009, m - 0.018]) list.push(block(x, x + 0.018, y0, y1, z0, z0 + 0.018, 0.002));
  list.push(block(x0, x0 + 0.018, y0, y1, z1 - 0.018, z1, 0.002), block(x0, m, y1 - 0.02, y1, z0, z0 + 0.018, 0.002), block(x0 + 0.02, m - 0.02, 0.795, 0.805, z1 - 0.3, z1 - 0.012, 0.002));
  for (let i = 0; i < 4; i++) { const x = x0 + ((i + 0.5) * (m - x0)) / 4; list.push(block(x - 0.05, x + 0.05, 0.93, 0.945, z1, z1 + 0.014, 0.003)); }   // handles of its sliding doors
  merge(list, steel, scene);
  const pane = new THREE.MeshStandardMaterial({ color: 0x0a0f0f, roughness: 0.03, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide });
  const panes = merge([new THREE.PlaneGeometry(m - x0, y1 - y0).translate((x0 + m) / 2, (y0 + y1) / 2, z0 + 0.006), new THREE.PlaneGeometry(z1 - z0, y1 - y0).rotateY(Math.PI / 2).translate(x0 + 0.006, (y0 + y1) / 2, (z0 + z1) / 2)], pane, scene);
  panes.castShadow = false; panes.renderOrder = 1;
  const strip = merge([block(x0 + 0.05, m - 0.05, y1 - 0.016, y1 - 0.004, z0 + 0.03, z0 + 0.05, 0.002)], K.std({ color: 0xfff1e0, emissive: 0xffe2c4, emissiveIntensity: 5 }, { porous: 0 }), scene);
  strip.castShadow = false;
  for (const k of [0.25, 0.75]) K.addBulb(0xffdcc0, 0.7, x0 + (m - x0) * k, y1 - 0.1, z0 + 0.12, 1.3);
}

// What lies in the display. Bakes many copies into one mesh for each material.
export function addMeat(scene, K, { enamel }) {
  const { x: [a], z: [c, d], glass: m, foot } = COUNTER, rnd = random(3907), baked = new Map(), trays = [], green = [], links = [], mince = [], cards = [];
  const at = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), e = new THREE.Euler();
  const lay = (name, x, y, z, ry, rx = 0) => {
    at.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, 0, 'YXZ')), one); K.cache[name].updateMatrixWorld(true);
    K.cache[name].traverse((o) => { if (o.isMesh) { if (!baked.has(o.material)) baked.set(o.material, []); baked.get(o.material).push(o.geometry.clone().applyMatrix4(o.matrixWorld).applyMatrix4(at)); } });
  };
  const low = foot + 0.03, high = 0.805, front = c + 0.08, n = 4, wide = (m - a - 0.12) / n;
  const tray = (x0, x1, y, z0, z1) => {
    trays.push(block(x0, x1, y, y + 0.006, z0, z1, 0.0015)); for (const z of [[z0, z0 + 0.006], [z1 - 0.006, z1]]) trays.push(block(x0, x1, y, y + 0.028, ...z, 0.002)); for (const x of [[x0, x0 + 0.006], [x1 - 0.006, x1]]) trays.push(block(...x, y, y + 0.028, z0, z1, 0.002));
    for (let x = x0 + 0.02; x < x1 - 0.015; x += 0.028) green.push(bead(rnd(0.012, 0.018), x, y + 0.026, z0 - 0.012 + rnd(-0.003, 0.003), [1, 0.8, 0.6], 8));   // parsley along the front
  };
  for (let i = 0; i < n; i++) {
    const x0 = a + 0.06 + i * wide + 0.012, x1 = x0 + wide - 0.024, x = (x0 + x1) / 2;
    tray(x0, x1, low, front, front + 0.32); tray(x0, x1, high, d - 0.29, d - 0.05); cards.push([x, low + 0.05, front - 0.02, i], [x, high + 0.045, d - 0.31, i + 4]);
    if (i % 2 === 0) for (let k = 0; k < 6; k++) lay('steak', x0 + 0.13 + (k % 3) * 0.145, low + 0.012 + (k % 3) * 0.012, front + 0.1 + (k > 2) * 0.13, 0.3 + rnd(-0.15, 0.15), 0.14);
    else if (i === 1) heap(mince, x, low + 0.004, front + 0.16, (x1 - x0) / 2 - 0.03, 0.13, rnd);
    else for (let k = 0; k < 9; k++) links.push(blotch(swept(linkLine([x0 + 0.04, low + 0.025, front + 0.035 + k * 0.032], [x0 + 0.04 + (x1 - x0) / 2 - 0.05, low + 0.025, front + 0.035 + k * 0.032], 0.0155, 0.004).map(([u, v, w, r]) => [u, v, w, r]), 20, 12), '#c98f78', '#e0b8a2', 0.03), blotch(swept(linkLine([(x0 + x1) / 2 + 0.01, low + 0.025, front + 0.035 + k * 0.032], [x1 - 0.04, low + 0.025, front + 0.035 + k * 0.032], 0.0155, 0.004), 20, 12), '#a8472c', '#c26a40', 0.03));
    // above: salami in a pile, more steaks
    if (i % 2) for (let k = 0; k < 4; k++) lay('steak', x0 + 0.1 + k * 0.1, high + 0.01 + k * 0.012, d - 0.17, 0.4 + rnd(-0.1, 0.1), 0.05);
    else for (let k = 0; k < 5; k++) { const top = k > 2; links.push(blotch(swept(linkLine([x0 + 0.03, high + 0.034 + top * 0.047, d - 0.24 + (top ? k - 2.5 : k) * 0.056 + 0.01], [x1 - 0.03, high + 0.034 + top * 0.047, d - 0.24 + (top ? k - 2.5 : k) * 0.056 + 0.01], 0.027, 0.002), 30, 16), '#7c2f28', '#d8cbba', 0.03, k * 0.05)); }
  }
  for (const [mat, list] of baked) merge(list, mat, scene).castShadow = false;
  merge(trays, enamel, scene).castShadow = false;
  merge(mince, K.std({ vertexColors: true, roughness: 0.42 }, { porous: 0.05 }), scene).castShadow = false; merge(links, K.std({ vertexColors: true, roughness: 0.4 }, { porous: 0.05 }), scene).castShadow = false;
  const leaf = painted(K, [['#3f7a2c', green.filter((_, i) => i % 2)], ['#2e6322', green.filter((_, i) => i % 2 === 0)]], { roughness: 0.6 }); leaf.children[0].castShadow = false; scene.add(leaf);
  addCards(scene, K, cards);
}

// A mound of minced meat, in strands.
function heap(list, x, y, z, rx, rz, rnd) {
  list.push(blotch(new THREE.SphereGeometry(1, 28, 12, 0, 6.2832, 0, Math.PI / 2).scale(rx * 0.95, 0.075, rz * 0.95).translate(x, y, z), '#8f2620', '#b84a3c', 0.012));
  for (let i = 0; i < 210; i++) {
    const a = rnd(0, 6.28), k = Math.sqrt(rnd()), u = Math.cos(a) * k, w = Math.sin(a) * k, v = Math.sqrt(1 - k * k), turn = rnd(0, 6.28), l = 0.022;
    const p = (s) => [x + u * rx + Math.cos(turn) * s, y + 0.004 + v * 0.078 - Math.abs(s) * 0.25, z + w * rz + Math.sin(turn) * s];
    list.push(blotch(swept([[...p(-l), 0.001], [...p(-l * 0.8), 0.0042], [...p(0), 0.0045], [...p(l * 0.8), 0.0042], [...p(l), 0.001]], 8, 7), rnd() < 0.2 ? '#d99a86' : '#a5332a', '#c65a48', 0.01));
  }
}

// Price cards: all of them in one picture, and one mesh.
const PRICES = [['T-bone', '24.90'], ['Mince', '9.50'], ['Ribeye', '29.80'], ['Bratwurst', '11.20'], ['Salami', '18.40'], ['Rump', '19.60'], ['Chorizo', '16.90'], ['Sirloin', '22.70']];
function addCards(scene, K, cards) {
  const W = K.LITE ? 256 : 512, map = picture(W, W, (g) => {
    g.scale(W / 512, W / 512); PRICES.forEach(([name, price], i) => {
      g.save(); g.translate((i % 2) * 256, (i >> 1) * 128); g.fillStyle = '#fbf7ea'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#a51d18'; g.lineWidth = 6; g.strokeRect(7, 7, 242, 114);
      write(g, name, 128, 40, 38, '#1c1a18', 'Georgia, serif'); write(g, price, 128, 87, 46, '#a51d18', 'Georgia, serif'); g.restore();
    });
  });
  const list = cards.map(([x, y, z, i]) => {
    const p = new THREE.PlaneGeometry(0.09, 0.045), uv = p.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, ((i % 2) + uv.getX(k)) / 2, 1 - ((i >> 1) + 1 - uv.getY(k)) / 4);
    return p.rotateY(Math.PI).rotateX(0.2).translate(x, y, z);
  });
  merge(list, K.std({ map, roughness: 0.6, side: THREE.DoubleSide }, { porous: 0.1 }), scene).castShadow = false;
}

export function addBench(scene, K, { tiles, marble, steel, oxblood, dark }) {
  const { box } = K, { x: [a, b], z: [c, d], top } = BENCH, t = 0.045, e = 0.02;
  box(a, b, top - t, top, c, d, marble); box(a + e, b - e, 0.1, top - t, c + e, d, tiles, 0.5); box(a + e + 0.03, b - e - 0.03, 0, 0.1, c + e + 0.03, d, dark);
  box(a + e - 0.004, b - e + 0.004, top - t - 0.06, top - t, c + e - 0.004, d, oxblood);
  // knives on a magnet on the wall, and a steel to whet them
  const y = 1.32, z = ROOM.z1, x0 = -2.05, wood = [], blade = [block(x0 - 0.06, x0 + 1.02, y - 0.022, y + 0.022, z - 0.016, z, 0.002)];
  for (const [i, [l, w, tip]] of [[0.3, 0.05, 0.6], [0.26, 0.04, 0.7], [0.2, 0.09, 0.98], [0.22, 0.028, 0.6], [0.17, 0.026, 0.6], [0.14, 0.022, 0.5]].entries()) {
    const x = x0 + 0.05 + i * 0.165;                // [length, width, where it begins to narrow]: the point is up
    blade.push(cut([[0, 0], [w, 0], [w, l * tip], [w * 0.55, l * 0.93], [0.002, l], [0, l * 0.9]], -0.0012, 0.0012, 0).translate(x - w / 2, y - l * 0.55, z - 0.0185));
    wood.push(block(x - Math.min(w / 2, 0.014), x + Math.min(w / 2, 0.014), y - l * 0.55 - 0.115, y - l * 0.55 + 0.004, z - 0.027, z - 0.01, 0.004));
  }
  merge(blade, steel, scene); merge(wood, K.std({ color: 0x3c2314, roughness: 0.55 }, { porous: 0.3 }), scene);
}

export function addPlinth(scene, K, { tiles, marble, oxblood }) {
  const { box } = K, { x: [a, b], z: [c, d], top } = PLINTH, e = 0.02;
  box(a, b, top - 0.04, top, c, d, marble); box(a + e, b - e, 0, top - 0.04, c, d - e, tiles, 0.5); box(a + e - 0.004, b - e + 0.004, 0, 0.1, c, d - e + 0.004, oxblood);
}

export function addShelves(scene, { wood, beam, iron }) {
  const { x: [a, b], z: [c, d], y, t } = SHELVES, list = [], metal = [], n = 4;
  for (const v of y) list.push(beam(a, b, v - t, v, c, d, 1.1));
  for (let i = 0; i < n; i++) {                    // iron brackets, one under the other
    const z = c + 0.2 + ((d - c - 0.4) * i) / (n - 1); metal.push(block(b - 0.012, b, y[0] - 0.24, y.at(-1) - t, z - 0.014, z + 0.014, 0.002));
    for (const v of y) metal.push(block(a + 0.03, b, v - t - 0.01, v - t, z - 0.012, z + 0.012, 0.002), rod(0.006, [a + 0.05, v - t - 0.006, z], [b - 0.008, v - t - 0.19, z], 8));
  }
  merge(list, wood, scene); merge(metal, iron, scene);
}
