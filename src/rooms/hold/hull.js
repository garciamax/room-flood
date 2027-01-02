// The ship herself: planked sides with their ribs and knees, deck beams, both bulkheads, the mast and the hatch.
import * as THREE from 'three';
import { DOOR, ROOM, WINDOW } from '../../config.js';
import { merge } from '../../shapes.js';
import { cut } from '../../toys.js';
import { bead, block, ringed, rod, upright } from '../../lean.js';
import { BEAM, FRAMES, MAST, RIB, SEAM } from './layout.js';

const { x0, x1, z0, z1, h } = ROOM, D = DOOR, W = WINDOW, T = 0.24, GAP = 0.004;

export function addHull(scene, K, M, rnd) {
  const { beam } = M, skin = [], frame = [], deck = [], dark = [], iron = [];
  // what is seen through the gaps, and keeps the daylight out
  dark.push(block(x0 - T, x1 + T, -0.1, h + 0.1, z0 - T, z0 - 0.03, 0), block(x0 - T, x1 + T, -0.1, h + 0.1, z1 + 0.03, z1 + T, 0));
  dark.push(block(x0 - T, x0 - 0.03, -0.1, h + 0.1, z0, z1, 0));
  dark.push(block(x1 + 0.03, x1 + 0.12, 0, h, z0, D.z0, 0), block(x1 + 0.03, x1 + 0.12, 0, h, D.z1, z1, 0), block(x1 + 0.03, x1 + 0.12, D.y1, h, D.z0, D.z1, 0));

  // the sides: strakes along the ship, butted on the ribs, each with an edge of its own
  const high = 0.2, seam = Math.floor(SEAM.y / high);
  for (const s of [-1, 1]) for (let i = 0; i * high < h; i++) {
    const cuts = [x0, FRAMES[1 + ((i * 2) % 3)], FRAMES[3 + (i % 2)], x1].filter((v, k, a) => !k || v > a[k - 1]);
    const y = i * high, top = Math.min(h, y + high);
    for (let k = 0; k + 1 < cuts.length; k++) {
      const d = rnd(0, 0.004), zz = s < 0 ? [z0 - 0.04, z0 - d] : [z1 + d, z1 + 0.04];
      const gap = s < 0 && i === seam ? 0.007 : GAP;
      skin.push(beam(cuts[k] + 0.001, cuts[k + 1] - 0.001, y + GAP / 2, top - gap / 2, ...zz, 0.8));
    }
  }
  // upright boards across the ship, aft and forward
  for (let z = z0; z < z1 - 0.01; z += 0.25) {
    const a = z + GAP / 2, b = Math.min(z1, z + 0.25) - GAP / 2, d = rnd(0, 0.004);
    skin.push(beam(x0 - 0.04, x0 - d, 0, h, a, b, 0.8));
    for (const [p, q, lo] of [[a, Math.min(b, D.z0), 0], [Math.max(a, D.z1), b, 0], [Math.max(a, D.z0), Math.min(b, D.z1), D.y1]]) {
      if (q - p > 0.01) skin.push(beam(x1 + d, x1 + 0.04, lo, h, p, q, 0.8));
    }
  }

  // ribs that spread into a knee under the beam and into the floor timbers below
  const line = [[-0.02, -0.02], [RIB.foot + 0.06, -0.02], [RIB.foot, 0.16], [0.2, RIB.footTop], [RIB.deep + 0.01, 0.55], [RIB.deep, 0.9], [RIB.deep, 1.6],
    [0.16, 1.83], [0.22, 2.02], [0.34, 2.17], [0.5, 2.28], [0.66, BEAM.y + 0.01], [-0.02, BEAM.y + 0.01]];
  for (const x of FRAMES) {
    for (const s of [-1, 1]) {
      const g = cut(line, -RIB.half, RIB.half, 0.008), uv = g.attributes.uv, o = rnd(), q = rnd();
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.3 + o, uv.getY(i) * 1.3 + q);
      frame.push(g.rotateY(s < 0 ? -Math.PI / 2 : Math.PI / 2).translate(x, 0, s * z1));
      for (const [d, y] of [[0.185, 1.9], [0.42, 2.21], [RIB.deep, 1.1], [RIB.deep, 0.7]]) {   // iron bolts
        iron.push(bead(0.013, x, y, s * (z1 - d) - s * 0.002, [1, 1, 0.5], 10));
      }
    }
    frame.push(beam(x - BEAM.half, x + BEAM.half, BEAM.y, h, z0, z1));
  }
  // a heavy shelf along either side, notched over the ribs
  for (const s of [-1, 1]) for (let i = 0; i <= FRAMES.length; i++) {
    const a = i ? FRAMES[i - 1] + RIB.half : x0, b = i < FRAMES.length ? FRAMES[i] - RIB.half : x1;
    const z = s * z1; frame.push(beam(a, b, 2.1, 2.3, Math.min(z, z - s * 0.07), Math.max(z, z - s * 0.07)));
  }

  // the deck above, with a hole for the hatch
  for (let z = z0, i = 0; z < z1 - 0.01; z += 0.2, i++) {
    const a = z + GAP / 2, b = Math.min(z1, z + 0.2) - GAP / 2, y = h + rnd(0, 0.003);
    const rows = b > W.z0 - 0.05 && a < W.z1 + 0.05 ? [[x0, W.x0 - 0.05], [W.x1 + 0.05, x1]] : [[x0, FRAMES[1 + (i % 4)]], [FRAMES[1 + (i % 4)], x1]];
    for (const [p, q] of rows) deck.push(beam(p + 0.001, q - 0.001, y, h + 0.05, a, b, 0.8));
  }
  const q = 0.12, [a0, a1, c0, c1] = [W.x0 - q, W.x1 + q, W.z0 - q, W.z1 + q], up = W.top;
  frame.push(beam(W.x0 - q, W.x0, h - 0.12, up + 0.02, c0, c1), beam(W.x1, a1, h - 0.12, up + 0.02, c0, c1));
  frame.push(beam(W.x0, W.x1, h - 0.12, up + 0.02, c0, W.z0), beam(W.x0, W.x1, h - 0.12, up + 0.02, W.z1, c1));
  const far = D.end + 0.5;
  for (const [a, b, c, e] of [[x0 - 0.5, a0, z0 - 0.5, z1 + 0.5], [a1, far, z0 - 0.5, z1 + 0.5], [a0, a1, z0 - 0.5, c0], [a0, a1, c1, z1 + 0.5]]) {
    dark.push(block(a, b, h + 0.052, h + 0.16, c, e, 0));
  }
  // the grating: bars along z where the light is reckoned to fall, and thinner ones across
  const pitch = (W.x1 - W.x0) / W.bars, n = 6;
  for (let i = 0; i <= W.bars; i++) frame.push(beam(W.x0 + i * pitch - W.bar / 2, W.x0 + i * pitch + W.bar / 2, up - 0.05, up, W.z0, W.z1));
  for (let i = 1; i < n; i++) { const z = W.z0 + (i / n) * (W.z1 - W.z0); frame.push(beam(W.x0, W.x1, up - 0.045, up - 0.02, z - 0.012, z + 0.012)); }

  // the mast, hooped with iron, standing in its step
  const { x, z, r } = MAST;
  merge([upright(r, h + 0.05, x, h / 2, z, 36, r * 0.97)], M.mast, scene);
  for (const y of [0.42, 1.25, 2.08]) iron.push(upright(r + 0.008, 0.06, x, y, z, 36), block(x - 0.03, x + 0.03, y - 0.03, y + 0.03, z + r - 0.01, z + r + 0.03, 0.004));
  for (const s of [-1, 1]) frame.push(beam(x - 0.3, x + 0.3, 0, 0.1, z + s * 0.24 - 0.07, z + s * 0.24 + 0.07), beam(x + s * 0.24 - 0.06, x + s * 0.24 + 0.06, 0, 0.1, z - 0.17, z + 0.17));
  frame.push(beam(x - 0.3, x + 0.3, BEAM.y - 0.07, BEAM.y, z - 0.3, z - r + 0.03), beam(x - 0.3, x + 0.3, BEAM.y - 0.07, BEAM.y, z + r - 0.03, z + 0.3));

  // a small light in each side, thick glass in a wooden frame
  const panes = [];
  for (const [px, s] of [[-2.6, -1], [3, -1], [-1.2, 1], [1.6, 1]]) {
    const c = s * (z1 - 0.012), w = 0.17, t = 0.13, y = 1.78, lo = Math.min(s * z1, c - s * 0.02), hi = Math.max(s * z1, c - s * 0.02);
    for (const [a, b, e, f] of [[-w - 0.05, w + 0.05, t, t + 0.05], [-w - 0.05, w + 0.05, -t - 0.05, -t], [-w - 0.05, -w, -t, t], [w, w + 0.05, -t, t], [-0.012, 0.012, -t, t]]) {
      frame.push(beam(px + a, px + b, y + e, y + f, lo, hi));
    }
    const g = new THREE.PlaneGeometry(w * 2, t * 2); if (s > 0) g.rotateY(Math.PI); panes.push(g.translate(px, y, s * (z1 - 0.006)));
  }
  merge(panes, M.sky, scene).castShadow = false;

  // the cable tier behind the door
  dark.push(block(x1 + 0.12, D.end + T, 0, h, D.z0 - T, D.z0, 0), block(x1 + 0.12, D.end + T, 0, h, D.z1, D.z1 + T, 0), block(D.end, D.end + T, 0, h, D.z0, D.z1, 0), block(x1, D.end, D.y1, D.y1 + T, D.z0, D.z1, 0));
  frame.push(beam(x1 - 0.02, D.end, 0, D.y0, D.z0, D.z1));
  merge(skin, M.skin, scene); merge(frame, M.frame, scene); merge(deck, M.deck, scene); merge(dark, M.dark, scene); merge(iron, M.iron, scene);
}

// A low door of thick planks on strap hinges.
export function addDoor(scene, { beam, skin, frame, iron }) {
  const w = D.z1 - D.z0, t = D.y1 - D.y0, c = 0.1, n = 5, wood = [], metal = [];
  merge([beam(x1 - 0.035, x1 + 0.01, 0, D.y1 + c, D.z0 - c, D.z0), beam(x1 - 0.035, x1 + 0.01, 0, D.y1 + c, D.z1, D.z1 + c), beam(x1 - 0.035, x1 + 0.01, D.y1, D.y1 + c, D.z0, D.z1)], frame, scene);
  const door = new THREE.Group(); door.position.set(x1 - 0.005, D.y0, D.z1); scene.add(door);
  for (let i = 0; i < n; i++) wood.push(beam(0, 0.05, 0.006, t - 0.006, -w + 0.004 + (i * (w - 0.008)) / n + 0.002, -w + 0.004 + ((i + 1) * (w - 0.008)) / n - 0.002));
  for (const y of [0.3, t - 0.3]) {
    metal.push(block(-0.01, 0.002, y - 0.03, y + 0.03, -w + 0.12, -0.01, 0.002), rod(0.017, [-0.008, y - 0.06, -0.004], [-0.008, y + 0.06, -0.004], 14));
    for (let i = 0; i < n; i++) metal.push(bead(0.012, -0.011, y, -w + ((i + 0.5) * w) / n, [0.6, 1, 1], 10));
  }
  metal.push(ringed(0.055, 0.009).rotateY(Math.PI / 2).translate(-0.022, 0.86, -w + 0.11), block(-0.014, 0, 0.88, 0.95, -w + 0.08, -w + 0.14, 0.003));
  merge(wood, skin, door); merge(metal, iron, door); return door;
}
