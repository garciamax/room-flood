// The counter with its trough, the brass font with five taps, the shelves behind it, and the glasses over it.
import * as THREE from 'three';
import { lathe, merge, painted, random } from '../../shapes.js';
import { bead, block, ringed, rod, swept, upright } from '../../lean.js';
import { BACKBAR, COUNTER, FONT, GANTRY, SHELVES, TAPS, TROUGH } from './layout.js';

const COLORS = ['#b3261c', '#1f5c36', '#e6b52e', '#7a3b12', '#1b1b1d'];

export function addCounter(scene, K, { wood, oak, brass, steel, dark, beam }) {
  const { x: [a, b], z: [c, d], top } = COUNTER, { x: [p, q], z: [r, s], floor } = TROUGH, body = [], slab = [], metal = [], t = 0.05;
  // Everything stands back 2 cm, so that what runs over hangs in front of it.
  const lo = a + 0.02, hi = b - 0.02, end = d - 0.02, front = hi - 0.05;
  for (const g of [[lo, p, c, end], [q, hi, c, end], [p, q, c, r], [p, q, s, end]]) slab.push(beam(g[0], g[1], top - t, top, g[2], g[3], 1.1));
  body.push(beam(lo + 0.03, p - 0.012, 0.1, top - t, c, end - 0.04), beam(q + 0.012, front, 0.1, top - t, c, end - 0.04), beam(lo + 0.03, front, 0.1, floor - 0.02, c, end - 0.045), beam(p - 0.015, q + 0.015, floor - 0.02, top - t, s + 0.012, end - 0.04), beam(p - 0.015, q + 0.015, floor - 0.02, top - t, c, r - 0.012));
  // raised panels along the front and at the end
  const n = 6, w = (end - 0.04 - c) / n;
  for (let i = 0; i < n; i++) {
    const z0 = c + i * w, z1 = z0 + w;
    body.push(beam(front, front + 0.02, 0.14, top - t, z0, z0 + 0.05), beam(front, front + 0.02, 0.14, top - t, z1 - 0.05, z1), beam(front, front + 0.018, 0.14, 0.24, z0 + 0.05, z1 - 0.05), beam(front, front + 0.018, top - t - 0.1, top - t, z0 + 0.05, z1 - 0.05));
    body.push(beam(front, front + 0.012, 0.3, top - t - 0.16, z0 + 0.11, z1 - 0.11));
  }
  body.push(beam(front - 0.05, front + 0.03, 0, 0.14, c, end), beam(lo + 0.03, front + 0.03, 0, 0.14, end - 0.05, end), beam(front, hi, top - t - 0.035, top - t, c, end));
  for (const x of [[lo + 0.03, lo + 0.09], [front - 0.06, front]]) body.push(beam(...x, 0.14, top - t, end - 0.042, end - 0.022));
  merge(slab, oak, scene); merge(body, wood, scene);
  // the trough, with a grating over its drain hole
  const g = 0.012, lip = 0.004;
  metal.push(block(p - g, q + g, floor - g, floor, r - g, s + g, 0.002));
  for (const e of [[p - g, p, r, s], [q, q + g, r, s], [p - g, q + g, r - g, r], [p - g, q + g, s, s + g]]) metal.push(block(e[0], e[1], floor - 0.01, top + lip, e[2], e[3], 0.002));
  merge(metal, steel, scene); merge([upright(0.03, 0.004, (p + q) / 2, floor + 0.001, s - 0.12)], dark, scene);
  // a rail for the feet
  const rail = [rod(0.02, [b + 0.07, 0.2, c + 0.05], [b + 0.07, 0.2, end - 0.02]), bead(0.026, b + 0.07, 0.2, end - 0.015)];
  for (let i = 0; i < 5; i++) { const z = c + 0.25 + i * 0.83; rail.push(rod(0.012, [b + 0.07, 0.2, z], [front, 0.2, z]), ringed(0.021, 0.006).translate(b + 0.07, 0.2, z), rod(0.028, [front + 0.02, 0.2, z], [front + 0.035, 0.2, z])); }
  merge(rail, brass, scene);
}

// Returns what tilts the handles, from 0 to 1.
export function addFont(scene, K, { brass, dark }) {
  const { x, y, z: [c, d] } = FONT, T = TAPS, list = [], hole = [], top = COUNTER.top;
  list.push(rod(0.034, [x, y, c], [x, y, d])); for (const z of [c, d]) list.push(bead(0.046, x, y, z), lathe([[0.001, 0], [0.056, 0], [0.056, 0.01], [0.034, 0.024], [0.026, 0.06], [0.026, y - top]], 28).translate(x, top, z), ringed(0.028, 0.006).rotateX(Math.PI / 2).translate(x, y - 0.06, z));
  for (const z of T.z) {
    list.push(rod(0.017, [x + 0.02, y, z], [T.x - 0.02, y, z]), ringed(0.036, 0.004).translate(x, y, z - 0.03), ringed(0.036, 0.004).translate(x, y, z + 0.03));
    list.push(bead(0.023, T.x - 0.02, y, z), swept([[T.x - 0.02, y, z, 0.013], [T.x - 0.002, y - 0.012, z, 0.013], [T.x, y - 0.045, z, 0.011], [T.x, T.y, z, 0.0095]], 18, 14), rod(0.008, [T.x - 0.02, y, z], [T.x - 0.02, y + 0.04, z]));
    hole.push(upright(0.0075, 0.002, T.x, T.y, z));
  }
  merge(list, brass, scene); merge(hole, dark, scene);
  // The handles turn about one axle, so they are one mesh. Each has the colour of its beer.
  const rows = T.z.flatMap((z, i) => [[COLORS[i], lathe([[0.001, 0.035], [0.009, 0.035], [0.011, 0.06], [0.017, 0.12], [0.0165, 0.15], [0.011, 0.17], [0.001, 0.176]], 20).translate(0, 0, z)],
    ['#e9d9a8', ringed(0.0118, 0.003).rotateX(Math.PI / 2).translate(0, 0.056, z), bead(0.0085, 0, 0.18, z), block(0.0145, 0.019, 0.1, 0.142, z - 0.011, z + 0.011, 0.002)]]);
  const pull = painted(K, rows, { roughness: 0.16 }); pull.position.set(T.x - 0.02, y, 0); scene.add(pull);
  return (open) => { pull.rotation.z = -0.95 * open; };
}

export function addBackbar(scene, K, { wood, oak, brass, beam }) {
  const { x: [a, b], z: [c, d], top } = BACKBAR, S = SHELVES, list = [], pale = [], knobs = [], f = b - 0.03, n = 7, w = (d - c) / n;
  pale.push(beam(a, b, top - 0.04, top, c, d, 1.1)); list.push(beam(a, f - 0.02, 0.1, top - 0.04, c, d), beam(a, f - 0.06, 0, 0.1, c, d));
  for (let i = 0; i < n; i++) {
    const p = c + i * w + 0.004, q = p + w - 0.008, k = i % 2 ? p + 0.05 : q - 0.05;
    for (const [y0, y1] of [[0.12, 0.68], [0.7, top - 0.05]]) list.push(beam(f - 0.02, f - 0.006, y0, y1, p, q), beam(f - 0.006, f + 0.004, y0, y0 + 0.05, p, q), beam(f - 0.006, f + 0.004, y1 - 0.05, y1, p, q), beam(f - 0.006, f + 0.004, y0 + 0.05, y1 - 0.05, p, p + 0.05), beam(f - 0.006, f + 0.004, y0 + 0.05, y1 - 0.05, q - 0.05, q));
    knobs.push(bead(0.013, f + 0.014, 0.6, k), bead(0.013, f + 0.014, 0.79, (p + q) / 2));
  }
  // boards behind the shelves, posts, and a strip of light under every shelf
  const [s0, s1] = S.x, [e0, e1] = S.z, glow = [];
  list.push(beam(s0, s0 + 0.012, top, S.y[2], e0, e1, 1));
  for (let i = 0; i <= 4; i++) { const z = e0 + ((e1 - e0 - 0.03) * i) / 4; list.push(beam(s0, s1 - 0.09, top, S.y[2] - S.t, z, z + 0.03)); }
  for (const y of S.y) { pale.push(beam(s0, s1, y - S.t, y, e0, e1, 1.1)); glow.push(block(s0 + 0.014, s0 + 0.024, y - S.t - 0.012, y - S.t - 0.002, e0 + 0.05, e1 - 0.05, 0.001)); }
  merge(list, wood, scene); merge(pale, oak, scene); merge(knobs, brass, scene);
  const strip = merge(glow, K.std({ color: 0xffd9a0, emissive: 0xffa448, emissiveIntensity: 3.2 }, { porous: 0 }), scene); strip.castShadow = false;
  // spirits on the top shelf, out of reach of any flood
  const rnd = random(3313), rows = [], glass = ['#6b2c08', '#20482a', '#c08a2c', '#e6e3d5', '#3a1420', '#24303c'];
  const kinds = [[[0.034, 0], [0.036, 0.17], [0.014, 0.2], [0.013, 0.27]], [[0.045, 0], [0.047, 0.12], [0.03, 0.16], [0.013, 0.18], [0.013, 0.23]], [[0.03, 0], [0.032, 0.21], [0.012, 0.25], [0.011, 0.31]], [[0.05, 0], [0.056, 0.07], [0.04, 0.13], [0.014, 0.16], [0.014, 0.21]]];
  for (let z = e0 + 0.12; z < 0.25; z += rnd(0.105, 0.15)) {
    const k = kinds[Math.floor(rnd(0, 3.99))], tall = k.at(-1)[1], x = -3.88 + rnd(-0.03, 0.03), at = (g) => g.translate(x, S.y[2], z);
    rows.push([glass[Math.floor(rnd(0, 5.99))], at(lathe([[0.001, 0.001], ...k, [0.001, tall]], 18))], [rnd() < 0.5 ? '#d3ab4d' : '#1c1a18', at(upright(0.0155, 0.032, 0, tall + 0.004, 0))]);
    rows.push([rnd() < 0.6 ? '#efe4c6' : '#a5301f', at(lathe([[k[0][0] + 0.0022, 0.03], [k[0][0] + 0.0028, 0.03 + tall * 0.24]], 18))]);
  }
  scene.add(painted(K, rows, { roughness: 0.12 }));
}

// A frame hung from the ceiling, with pints upside down in it.
export function addGantry(scene, K, { wood, brass, beam }, high) {
  const { x: [a, b], z: [c, d], y: [lo, hi] } = GANTRY, list = [], rods = [], cups = [];
  for (const x of [[a, a + 0.05], [b - 0.05, b]]) list.push(beam(...x, lo, hi, c, d));
  for (const z of [c, d - 0.05]) list.push(beam(a + 0.05, b - 0.05, lo, hi, z, z + 0.05));
  list.push(beam(a + 0.05, b - 0.05, hi - 0.018, hi, c + 0.05, d - 0.05));
  for (const z of [c + 0.15, (c + d) / 2, d - 0.15]) for (const x of [a + 0.025, b - 0.025]) rods.push(rod(0.008, [x, hi, z], [x, high, z]), upright(0.022, 0.012, x, hi + 0.005, z));
  const pint = lathe([[0.001, 0.006], [0.028, 0.006], [0.03, 0.001], [0.032, 0.001], [0.0375, 0.1], [0.0435, 0.112], [0.043, 0.148], [0.041, 0.148], [0.0405, 0.114], [0.035, 0.1], [0.029, 0.014], [0.001, 0.013]], 18).rotateX(Math.PI);
  const rows = 4, n = 28, wide = b - a - 0.17;
  for (let i = 0; i < n; i++) for (let k = 0; k < rows; k++) if ((i * 7 + k * 3) % 11) cups.push(pint.clone().translate(a + 0.085 + (k * wide) / (rows - 1), hi - 0.024, c + 0.13 + (i * (d - c - 0.26)) / (n - 1)));
  merge(list, wood, scene); merge(rods, brass, scene);
  const m = merge(cups, K.std({ color: 0xb9c4c0, roughness: 0.05, transparent: true, opacity: 0.1, depthWrite: false }, { porous: 0 }), scene); m.castShadow = false; m.renderOrder = 1;
}
