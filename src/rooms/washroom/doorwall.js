// The wall with the door: navy with a brass line and marble over it, a white strip behind the toilet with a
// small window of frosted glass, a picture with a towel rail under it, and the paper.
import * as THREE from 'three';
import { DOOR, ROOM } from '../../config.js';
import { block, rod } from '../../lean.js';
import { lathe } from '../../shapes.js';
import { picture, sticker } from '../../toys.js';
import { PANE, PANEL, STRIP } from './layout.js';
import { sheet } from './parts.js';

const X = ROOM.x1, T = 0.012;                     // the wall, and how thick its panels are

export function addDoorWall(scene, K, G, M) {
  addPanels(G, M); addPane(G, M); addPicture(scene, K, G, M); addRail(G, M); addPaper(G, M);
}

function addPanels({ slab }, M) {
  const { z0, z1, h } = ROOM, d = DOOR, c = 0.07, S = STRIP, q = PANE, end = z1 - T;
  const navy = (a, b, low = 0) => slab(M.navy, X - T, X, low, PANEL, a, b);
  navy(z0, d.z0 - c); navy(d.z0 - c, d.z1 + c, d.y1 + c); navy(d.z1 + c, S.z0); navy(S.z1, end);
  for (const [a, b] of [[z0, S.z0], [S.z1, end]]) {
    slab(M.brass, X - T - 0.006, X, PANEL, PANEL + 0.03, a, b);
    slab(M.marbleWhite, X - T, X, PANEL + 0.03, h, a, b);
  }
  // the strip lies a little deeper than the navy, which ends in a thin brass edge
  const pale = (...at) => slab(M.pale, X - 0.005, X, ...at);
  pale(0, h, S.z0, q.z0); pale(0, h, q.z1, S.z1); pale(0, q.y0, q.z0, q.z1); pale(q.y1, h, q.z0, q.z1);
  for (const z of [S.z0, S.z1]) slab(M.brass, X - T - 0.003, X, 0, h, z - 0.004, z + 0.004);
}

function addPane({ keep, slab }, M) {
  const { z0, z1, y0, y1 } = PANE, deep = X + 0.19, x = X + 0.13, mid = (z0 + z1) / 2, e = 0.03;
  // the sides of the opening, and a sill that stands out
  slab(M.sash, X - 0.005, deep, y0, y1, z0 - e, z0); slab(M.sash, X - 0.005, deep, y0, y1, z1, z1 + e);
  slab(M.sash, X - 0.005, deep, y1, y1 + e, z0 - e, z1 + e); slab(M.sash, X, deep, y0 - e, y0, z0 - e, z1 + e);
  keep(M.sash, block(X - 0.045, X + 0.1, y0 - 0.022, y0 + 0.004, z0 - 0.03, z1 + 0.03, 0.004));
  slab(M.frost, x + 0.02, x + 0.03, y0, y1, z0, z1);
  const bar = (a, b, c, d, out, r = 0.004) => keep(M.sash, block(x - out, x + 0.04, a, b, c, d, r));
  const f = 0.035, s = 0.045;                     // the frame, then two sashes in it
  bar(y0, y0 + f, z0, z1, 0); bar(y1 - f, y1, z0, z1, 0); bar(y0, y1, z0, z0 + f, 0); bar(y0, y1, z1 - f, z1, 0);
  for (const [a, b] of [[z0 + f - 0.01, mid - 0.002], [mid + 0.002, z1 - f + 0.01]]) {
    const lo = y0 + f - 0.01, hi = y1 - f + 0.01;
    bar(lo, lo + s, a, b, 0.018); bar(hi - s, hi, a, b, 0.018); bar(lo, hi, a, a + s, 0.018); bar(lo, hi, b - s, b, 0.018);
  }
  const hx = x - 0.018, hy = (y0 + y1) / 2, hz = mid - 0.024;
  keep(M.steel, block(hx - 0.008, hx, hy - 0.035, hy + 0.035, hz - 0.012, hz + 0.012, 0.002));
  keep(M.steel, block(hx - 0.03, hx, hy - 0.008, hy + 0.008, hz - 0.008, hz + 0.008, 0.002));
  keep(M.steel, block(hx - 0.036, hx - 0.024, hy - 0.11, hy + 0.01, hz - 0.009, hz + 0.009, 0.003));
}

// A crown in one line over an orange sun.
const CROWN = [[0.345, 0.56], [0.335, 0.285], [0.43, 0.475], [0.5, 0.31], [0.535, 0.49], [0.635, 0.36], [0.625, 0.505], [0.745, 0.42], [0.625, 0.635]];
function draw(g, W, H) {
  g.fillStyle = '#efe9ea'; g.fillRect(0, 0, W, H);
  const at = ([x, y]) => [x * W, (y + 0.08) * W];
  g.fillStyle = '#eda673'; g.beginPath(); g.arc(...at([0.44, 0.31]), W * 0.185, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#39406c'; g.lineWidth = W * 0.012; g.lineJoin = g.lineCap = 'round';
  g.beginPath(); CROWN.forEach((p, i) => (i ? g.lineTo(...at(p)) : g.moveTo(...at(p)))); g.closePath(); g.stroke();
  for (const i of [1, 3, 5, 7]) {
    g.fillStyle = '#efe9ea'; g.beginPath(); g.arc(...at(CROWN[i]), W * 0.017, 0, Math.PI * 2); g.fill(); g.stroke();
  }
}

const MID = (STRIP.z1 + ROOM.z1) / 2;             // the middle of the navy on the right
function addPicture(scene, K, { keep }, M) {
  const w = 0.5, h = 0.72, y = 1.68, f = 0.014, x = X - T, N = K.LITE ? 256 : 512;
  const art = sticker(K, w, h, picture(N, Math.round(N * h / w), draw));
  art.position.set(x - 0.016, y, MID); art.rotation.y = -Math.PI / 2; scene.add(art);
  const side = (a, b, c, d) => keep(M.black, block(x - 0.026, x, y + a, y + b, MID + c, MID + d, 0.002));
  const p = w / 2, q = h / 2;
  side(q, q + f, -p - f, p + f); side(-q - f, -q, -p - f, p + f); side(-q, q, -p - f, -p); side(-q, q, p, p + f);
  keep(M.dark, block(x - 0.012, x, y - q, y + q, MID - p, MID + p, 0.001));
}

function addRail({ keep }, M) {
  const y = 1.02, half = 0.3, x = X - T, out = x - 0.07, r = 0.011;
  keep(M.brass, block(out - r, out + r, y - r * 1.6, y + r * 1.6, MID - half, MID + half, 0.002));
  for (const s of [-1, 1]) {
    const z = MID + s * (half - 0.012);
    keep(M.brass, block(out, x, y - r * 1.6, y + r * 1.6, z - 0.012, z + 0.012, 0.002));
  }
  // up behind the bar, over it, and down in front
  const wide = 0.2, top = y + r * 1.6 + 0.004, R = r + 0.006, arc = Math.PI * R / 2;
  keep(M.towelWhite, sheet(36, 64, (u, v) => {
    const s = u * 2 - 1, l = v * 1.02 - 0.46, k = Math.min(1, Math.max(-1, l / arc));
    const drop = Math.max(0, Math.abs(l) - arc), loose = Math.min(1, drop * 4);
    const wave = (Math.sin(u * 15 + 0.6) * 0.009 + Math.sin(u * 7) * 0.006) * loose;
    const px = out - Math.sin(k * Math.PI / 2) * R - (l > 0 ? wave + 0.006 * loose : wave * 0.4);
    return [px, top - R + Math.cos(k * Math.PI / 2) * R - drop, MID - 0.03 + s * wide * (1 - 0.03 * loose)];
  }, 0.6, 1));
}

function addPaper({ keep }, M) {
  const z = (DOOR.z1 + 0.07 + STRIP.z0) / 2, y = 0.75, x = X - T - 0.075, w = X - T, a = z - 0.072;
  keep(M.brass, rod(0.006, [x, y, a], [x, y, z + 0.07], 12), rod(0.006, [x, y, a], [w, y, a], 12));
  keep(M.brass, rod(0.02, [w - 0.006, y, a], [w, y, a], 20));
  const roll = [[0.02, 0], [0.052, 0], [0.053, 0.003], [0.053, 0.097], [0.052, 0.1], [0.02, 0.1], [0.02, 0]];
  keep(M.paper, lathe(roll, 40).rotateX(Math.PI / 2).translate(x, y - 0.014, z - 0.05));
  keep(M.paper, block(x - 0.053, x - 0.0515, y - 0.15, y - 0.01, z - 0.049, z + 0.049, 0.0005));
}
