// A 1970s-80s boxy four-door family sedan at real size, 4.05 m long.
// +x is front, y up from the ground (tyres at y = 0), z to the right.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { lathe, merge, plain, random, tinted } from '../shapes.js';
import { across, along, bead, block, rod, upright } from '../lean.js';
import { parts, picture } from '../toys.js';

const SIDES = [-1, 1];
const FX = 1.24, RX = -1.18, WR = 0.295, WW = 0.176, WZ = 0.665;
const ARCH_R = 0.348, ARCH_Y = 0.295;
const TOP = 1.42, EDGE = 0.78, NOSE = 1.96;
const MID = [0, 0.71, 0];

const span = (s, a, b) => (s > 0 ? [a, b] : [-b, -a]);
const box = (x0, x1, y0, y1, z0, z1) =>
  new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0)
    .translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);

export default {
  mass: 950, rel: 0.42, low: 0.55, long: 4.05, make,
  parts: parts(MID,
    [-2.01, 2.01, 0.23, 0.87, -0.76, 0.76],
    [-1.12, 0.64, 0.87, 1.41, -0.62, 0.62],
    [FX - 0.24, FX + 0.24, 0, 0.23, -0.75, -0.57],
    [FX - 0.24, FX + 0.24, 0, 0.23, 0.57, 0.75],
    [RX - 0.24, RX + 0.24, 0, 0.23, -0.75, -0.57],
    [RX - 0.24, RX + 0.24, 0, 0.23, 0.57, 0.75],
  ),
};

// --- lofted geometry helpers
const pushTri = (out, a, b, c) => out.push(...a, ...b, ...c);
const pushQuad = (out, a, b, c, d) => { pushTri(out, a, b, c); pushTri(out, a, c, d); };

function toGeo(pos, crease = 0.52) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return crease > 0 ? toCreasedNormals(g, crease) : (g.computeVertexNormals(), g);
}

// Loft a closed cross-section profile along a 3D path of frames [x, y, z, tx, tz] (tangent in xz).
function loftBar(path, profile, capEnds = true) {
  const pos = [], rings = [], M = profile.length;
  for (const [x, y, z, nx, nz] of path) {
    rings.push(profile.map(([d, dy]) => [x + nx * d, y + dy, z + nz * d]));
  }
  for (let i = 0; i < rings.length - 1; i++) {
    const a = rings[i], b = rings[i + 1];
    for (let k = 0; k < M; k++) {
      const kn = (k + 1) % M;
      pushQuad(pos, a[k], a[kn], b[kn], b[k]);
    }
  }
  if (capEnds) {
    const cap = (r, flip) => {
      const c = [0, 0, 0];
      for (const p of r) { c[0] += p[0] / M; c[1] += p[1] / M; c[2] += p[2] / M; }
      for (let k = 0; k < M; k++) {
        const kn = (k + 1) % M;
        if (flip) pushTri(pos, c, r[kn], r[k]);
        else pushTri(pos, c, r[k], r[kn]);
      }
    };
    cap(rings[0], true);
    cap(rings.at(-1), false);
  }
  return toGeo(pos, 0.65);
}

// Body cross-section helpers: side width z(x, y), bottom sill/arch y_bot(x), beltline y_top(x).
function archY(x) {
  for (const ax of [FX, RX]) {
    const dx = Math.abs(x - ax);
    if (dx < ARCH_R) return ARCH_Y + Math.sqrt(ARCH_R * ARCH_R - dx * dx);
    if (dx < ARCH_R + 0.025) {
      const t = (dx - ARCH_R) / 0.025;
      return ARCH_Y * (1 - t) + 0.22 * t;
    }
  }
  return null;
}

function bottomY(x) {
  const a = archY(x);
  if (a !== null) return a;
  if (x > FX + ARCH_R) return 0.22 + 0.055 * Math.min(1, (x - (FX + ARCH_R)) / 0.35);
  if (x < RX - ARCH_R) return 0.22 + 0.06 * Math.min(1, ((RX - ARCH_R) - x) / 0.4);
  return 0.22;
}

function beltY(x) {
  if (x >= 0.72) {
    let y = 0.875 - 0.052 * Math.pow((x - 0.72) / 1.22, 1.15);
    if (x > 1.88) y -= 0.014 * Math.pow((x - 1.88) / 0.06, 1.4);
    return y;
  }
  if (x <= -1.16) {
    let y = 0.88 - 0.04 * Math.pow((-1.16 - x) / 0.78, 1.1);
    if (x < -1.88) y -= 0.012 * Math.pow((-1.88 - x) / 0.06, 1.4);
    return y;
  }
  return 0.875 + 0.005 * ((0.72 - x) / 1.88);
}

function bodyZ(x, y) {
  let plan = 1;
  if (x > 1.35) plan -= 0.048 * Math.pow((x - 1.35) / 0.6, 1.8);
  else if (x < -1.3) plan -= 0.042 * Math.pow((-1.3 - x) / 0.64, 1.8);
  let z;
  if (y < 0.34) z = 0.72 + (0.768 - 0.72) * Math.max(0, (y - 0.22) / 0.12);
  else if (y < 0.56) z = 0.768 + (0.785 - 0.768) * ((y - 0.34) / 0.22);
  else if (y < 0.745) z = 0.785 - 0.005 * ((y - 0.56) / 0.185);
  else if (y < 0.775) z = 0.78 - 0.014 * ((y - 0.745) / 0.03);
  else z = 0.766 - 0.024 * Math.min(1, (y - 0.775) / 0.1);
  for (const ax of [FX, RX]) {
    const d = Math.hypot(x - ax, y - ARCH_Y);
    if (d > ARCH_R - 0.01 && d < ARCH_R + 0.07) {
      z += 0.012 * Math.sin(((d - (ARCH_R - 0.01)) / 0.08) * Math.PI);
    }
  }
  return z * plan;
}

function crownY(x, z, halfW) {
  const f = 1 - Math.min(1, (z / Math.max(0.1, halfW)) ** 2);
  if (x > 0.72) {
    const ridge = Math.exp(-((z / 0.28) ** 2)) * 0.008 * Math.sin(Math.min(1, (x - 0.72) / 1.15) * Math.PI);
    return 0.024 * f + ridge;
  }
  if (x < -1.16) return 0.02 * f;
  return 0.012 * f;
}

function bodyStations() {
  const set = [
    -1.94, -1.915, -1.87, -1.78, -1.62,
    -0.8, -0.62, -0.42, -0.22, 0.0, 0.22, 0.44, 0.66, 0.72, 0.86,
    1.62, 1.78, 1.87, 1.915, 1.94,
  ];
  for (const ax of [RX, FX]) {
    set.push(ax - ARCH_R - 0.025, ax + ARCH_R + 0.025);
    for (let i = 0; i <= 14; i++) {
      const a = Math.PI - (i / 14) * Math.PI;
      set.push(ax + Math.cos(a) * ARCH_R);
    }
  }
  set.sort((a, b) => a - b);
  const out = [];
  for (const x of set) if (!out.length || x - out.at(-1) > 0.004) out.push(x);
  return out;
}

// Watertight lower body shell + recessed dark wheel wells + dark floor pan.
function lowerBody(paint, dark, under) {
  const xs = bodyStations(), N = xs.length;
  const rows = Array.from({ length: 8 }, () => []);
  const topGrid = Array.from({ length: 7 }, () => []);
  const noseCurve = (x, z) => {
    const t = 1 - Math.min(1, (z / 0.74) ** 2);
    if (x > 1.87) return x + 0.026 * t * ((x - 1.87) / 0.07);
    if (x < -1.87) return x - 0.022 * t * ((-1.87 - x) / 0.07);
    return x;
  };

  for (let i = 0; i < N; i++) {
    const x = xs[i], yb = bottomY(x), yt = beltY(x);
    const ys = [
      yb,
      yb + (0.655 - yb) * 0.34,
      yb + (0.655 - yb) * 0.68,
      0.655, 0.745, 0.775, yt - 0.026, yt,
    ];
    for (let r = 0; r < 8; r++) {
      const y = ys[r], z = bodyZ(x, y) - (r === 7 ? 0.026 : 0);
      rows[r].push([noseCurve(x, z), y, z]);
    }
    const zTop = rows[7][i][2];
    for (let k = 0; k < 7; k++) {
      const f = 1 - (k / 3), z = zTop * f;
      topGrid[k].push([noseCurve(x, z), yt + crownY(x, z, zTop), z]);
    }
  }

  const pPos = [], wPos = [], uPos = [];
  for (let r = 0; r < 7; r++) {
    for (let i = 0; i < N - 1; i++) {
      const a = rows[r][i], b = rows[r][i + 1], c = rows[r + 1][i + 1], d = rows[r + 1][i];
      pushQuad(pPos, a, b, c, d);
      pushQuad(pPos, [a[0], a[1], -a[2]], [d[0], d[1], -d[2]], [c[0], c[1], -c[2]], [b[0], b[1], -b[2]]);
    }
  }
  for (let k = 0; k < 6; k++) {
    for (let i = 0; i < N - 1; i++) {
      pushQuad(pPos, topGrid[k][i], topGrid[k][i + 1], topGrid[k + 1][i + 1], topGrid[k + 1][i]);
    }
  }
  const capEnd = (idx, front) => {
    const x0 = xs[idx], grid = Array.from({ length: 8 }, () => []);
    for (let r = 0; r < 8; r++) {
      const zMax = rows[r][idx][2], yBase = rows[r][idx][1];
      for (let k = 0; k < 7; k++) {
        const f = 1 - (k / 3), z = zMax * f;
        const y = r === 7 ? topGrid[k][idx][1] : yBase + (r >= 5 ? 0.008 * (1 - f * f) : 0);
        grid[r].push([noseCurve(x0, z), y, z]);
      }
    }
    for (let r = 0; r < 7; r++) {
      for (let k = 0; k < 6; k++) {
        const a = grid[r][k], b = grid[r][k + 1], c = grid[r + 1][k + 1], d = grid[r + 1][k];
        if (front) pushQuad(pPos, a, b, c, d);
        else pushQuad(pPos, a, d, c, b);
      }
    }
  };
  capEnd(N - 1, true);
  capEnd(0, false);

  const INNER_Z = 0.50;
  for (let i = 0; i < N - 1; i++) {
    const a = rows[0][i], b = rows[0][i + 1];
    const xm = (xs[i] + xs[i + 1]) / 2, inArch = archY(xm) !== null;
    const lipA = [a[0], a[1], a[2] - 0.025], lipB = [b[0], b[1], b[2] - 0.025];
    const inA = [a[0], a[1], INNER_Z], inB = [b[0], b[1], INNER_Z];
    const flA = [a[0], Math.min(a[1], 0.24), INNER_Z], flB = [b[0], Math.min(b[1], 0.24), INNER_Z];
    const target = inArch ? wPos : uPos;
    pushQuad(pPos, a, lipA, lipB, b);
    pushQuad(pPos, [a[0], a[1], -a[2]], [b[0], b[1], -b[2]], [lipB[0], lipB[1], -lipB[2]], [lipA[0], lipA[1], -lipA[2]]);
    pushQuad(target, lipA, inA, inB, lipB);
    pushQuad(target, [lipA[0], lipA[1], -lipA[2]], [lipB[0], lipB[1], -lipB[2]], [inB[0], inB[1], -inB[2]], [inA[0], inA[1], -inA[2]]);
    if (inA[1] > flA[1] + 0.001 || inB[1] > flB[1] + 0.001) {
      pushQuad(wPos, flA, flB, inB, inA);
      pushQuad(wPos, [flA[0], flA[1], -flA[2]], [inA[0], inA[1], -inA[2]], [inB[0], inB[1], -inB[2]], [flB[0], flB[1], -flB[2]]);
    }
    pushQuad(uPos, [flA[0], flA[1], -INNER_Z], [flB[0], flB[1], -INNER_Z], flB, flA);
  }
  const stitchEndBottom = (idx, front) => {
    const x0 = xs[idx], y0 = rows[0][idx][1], zMax = rows[0][idx][2];
    const flY = Math.min(y0, 0.24);
    const pts = [];
    for (let k = 0; k < 7; k++) {
      const f = 1 - (k / 3), z = zMax * f;
      pts.push([noseCurve(x0, z), y0, z]);
    }
    for (let k = 0; k < 6; k++) {
      const a = pts[k], b = pts[k + 1];
      const c = [x0, flY, Math.max(-INNER_Z, Math.min(INNER_Z, b[2]))];
      const d = [x0, flY, Math.max(-INNER_Z, Math.min(INNER_Z, a[2]))];
      if (front) pushQuad(uPos, a, d, c, b);
      else pushQuad(uPos, a, b, c, d);
    }
  };
  stitchEndBottom(N - 1, true);
  stitchEndBottom(0, false);

  paint.push(toGeo(pPos, 0.52));
  dark.push(toGeo(wPos, 0.8));
  under.push(toGeo(uPos, 0.7));
}

// Cabin greenhouse: roof with crown, sculpted A/B/C pillars with tumblehome, drip rails, glass, gaskets, interior.
function cabin(paint, chrome, rubber, glass, interior, seats) {
  const cabZ = (y) => {
    const t = Math.max(0, Math.min(1, (y - 0.87) / 0.505));
    return 0.725 - 0.14 * Math.pow(t, 1.08);
  };
  const bowX = (xBase, z, sign) => xBase + sign * 0.026 * (1 - Math.min(1, (z / 0.68) ** 2));

  // 1. Crowned roof shell (closed top + underside headliner).
  const rPos = [], rx = [-0.86, -0.82, -0.64, -0.35, -0.05, 0.24, 0.34, 0.37];
  const rGrid = [], rBot = [];
  for (let i = 0; i < rx.length; i++) {
    const x = rx[i], rowT = [], rowB = [];
    const endDrop = i === 0 || i === rx.length - 1 ? 0.014 : i === 1 || i === rx.length - 2 ? 0.004 : 0;
    const wRoof = 0.585 - (i === 0 || i === rx.length - 1 ? 0.012 : 0);
    for (let k = 0; k <= 8; k++) {
      const f = 1 - (k / 4), z = wRoof * f;
      const arch = 1 - f * f;
      const yTop = 1.368 + 0.052 * Math.pow(arch, 0.72) - endDrop;
      const xCur = i < 2 ? bowX(x, z, -1) : i > rx.length - 3 ? bowX(x, z, 1) : x;
      rowT.push([xCur, yTop, z]);
      rowB.push([xCur, Math.min(yTop - 0.028, 1.352), z * 0.96]);
    }
    rGrid.push(rowT); rBot.push(rowB);
  }
  for (let i = 0; i < rx.length - 1; i++) {
    for (let k = 0; k < 8; k++) {
      pushQuad(rPos, rGrid[i][k], rGrid[i + 1][k], rGrid[i + 1][k + 1], rGrid[i][k + 1]);
      pushQuad(rPos, rBot[i][k], rBot[i][k + 1], rBot[i + 1][k + 1], rBot[i + 1][k]);
    }
    pushQuad(rPos, rBot[i][0], rBot[i + 1][0], rGrid[i + 1][0], rGrid[i][0]);
    pushQuad(rPos, rGrid[i][8], rGrid[i + 1][8], rBot[i + 1][8], rBot[i][8]);
  }
  for (let k = 0; k < 8; k++) {
    const last = rx.length - 1;
    pushQuad(rPos, rBot[last][k], rBot[last][k + 1], rGrid[last][k + 1], rGrid[last][k]);
    pushQuad(rPos, rGrid[0][k], rGrid[0][k + 1], rBot[0][k + 1], rBot[0][k]);
  }
  paint.push(toGeo(rPos, 0.6));

  const pillar = (x0b, x1b, x0t, x1t, y0, y1, s, thick = 0.048, inset = 0) => {
    const p = [], steps = 3;
    const ring = (t) => {
      const y = y0 + (y1 - y0) * t, x0 = x0b + (x0t - x0b) * t, x1 = x1b + (x1t - x1b) * t;
      const zo = s * (cabZ(y) - inset), zi = s * (cabZ(y) - inset - thick);
      return s > 0
        ? [[x0, y, zo], [x1, y, zo], [x1, y, zi], [x0, y, zi]]
        : [[x1, y, zo], [x0, y, zo], [x0, y, zi], [x1, y, zi]];
    };
    const rings = Array.from({ length: steps + 1 }, (_, i) => ring(i / steps));
    for (let i = 0; i < steps; i++) {
      const a = rings[i], b = rings[i + 1];
      for (let k = 0; k < 4; k++) {
        const kn = (k + 1) % 4;
        pushQuad(p, a[k], a[kn], b[kn], b[k]);
      }
    }
    pushQuad(p, rings[0][0], rings[0][3], rings[0][2], rings[0][1]);
    pushQuad(p, rings[steps][0], rings[steps][1], rings[steps][2], rings[steps][3]);
    return toGeo(p, 0.65);
  };

  // 2. A, B, C pillars, door window upper frames, quarter-window dividers, drip rails & flush C-pillar vents.
  for (const s of SIDES) {
    paint.push(
      pillar(0.675, 0.745, 0.30, 0.37, 0.86, 1.372, s, 0.052),
      pillar(-0.255, -0.185, -0.255, -0.185, 0.86, 1.375, s, 0.052),
      pillar(-1.19, -0.94, -0.865, -0.665, 0.865, 1.372, s, 0.056),
    );
    // Raised chrome roof rain gutter / drip rail running continuously A-pillar -> roof -> C-pillar
    chrome.push(
      rod(0.0075, [0.35, 1.368, s * 0.594], [-0.84, 1.368, s * 0.594], 7),
      rod(0.0065, [0.73, 0.89, s * 0.728], [0.35, 1.368, s * 0.594], 7),
      rod(0.0065, [-0.84, 1.368, s * 0.594], [-1.14, 0.92, s * 0.722], 7),
      rod(0.0065, [0.71, 0.882, s * 0.733], [-1.15, 0.886, s * 0.733], 7),
      // Classic vertical front triangular quarter-vent bar & rear fixed quarter-glass bar
      pillar(0.285, 0.302, 0.285, 0.302, 0.88, 1.355, s, 0.018, 0.006),
      pillar(-0.662, -0.645, -0.662, -0.645, 0.88, 1.355, s, 0.018, 0.006),
    );
    // Rubber window seals
    rubber.push(
      pillar(0.655, 0.678, 0.28, 0.305, 0.875, 1.36, s, 0.02, 0.007),
      pillar(-0.272, -0.252, -0.272, -0.252, 0.875, 1.36, s, 0.02, 0.007),
      pillar(-0.188, -0.168, -0.188, -0.168, 0.875, 1.36, s, 0.02, 0.007),
      pillar(-0.96, -0.935, -0.685, -0.66, 0.875, 1.36, s, 0.02, 0.007),
    );
    // Flush C-pillar chrome air-extractor vent following exact tumblehome slope
    const tilt = s * -0.27;
    const vx = -0.965, vy = 1.07, vz = s * (cabZ(vy) + 0.003);
    chrome.push(new THREE.BoxGeometry(0.068, 0.12, 0.012).rotateX(tilt).translate(vx, vy, vz));
    for (let k = -2; k <= 2; k++) {
      rubber.push(new THREE.BoxGeometry(0.052, 0.008, 0.008)
        .translate(0, k * 0.02, s * 0.005).rotateX(tilt).translate(vx, vy, vz));
    }
  }

  // 3. Curved Windscreen & Rear Window + rubber gaskets + chrome lock-strip.
  const screen = (xBot, xTop, sign) => {
    const gPos = [], M = 8;
    const pt = (u, v, off = 0) => {
      const y = 0.878 + (1.362 - 0.878) * v;
      const w = (cabZ(y) - 0.028) * (1 - 2 * u);
      const x = bowX(xBot + (xTop - xBot) * v, w, sign) + sign * off;
      return [x, y, w];
    };
    for (let j = 0; j < 3; j++) {
      const v0 = j / 3, v1 = (j + 1) / 3;
      for (let i = 0; i < M; i++) {
        const u0 = i / M, u1 = (i + 1) / M;
        const a = pt(u0, v0), b = pt(u1, v0), c = pt(u1, v1), d = pt(u0, v1);
        if (sign > 0) pushQuad(gPos, a, b, c, d);
        else pushQuad(gPos, a, d, c, b);
      }
    }
    glass.push(toGeo(gPos, 0));
    for (let i = 0; i < M; i++) {
      const u0 = i / M, u1 = (i + 1) / M;
      for (const v of [0, 1]) {
        rubber.push(rod(0.014, pt(u0, v, 0.003), pt(u1, v, 0.003), 5));
        chrome.push(rod(0.005, pt(u0, v, 0.012), pt(u1, v, 0.012), 5));
      }
    }
    for (const u of [0, 1]) {
      rubber.push(rod(0.014, pt(u, 0, 0.003), pt(u, 1, 0.003), 5));
      chrome.push(rod(0.005, pt(u, 0, 0.012), pt(u, 1, 0.012), 5));
    }
  };
  screen(0.72, 0.34, 1);
  screen(-1.17, -0.84, -1);

  // 4. Side window glass panes following exact tumblehome.
  const sideGlass = (x0b, x1b, x0t, x1t, s) => {
    const p = [], y0 = 0.878, y1 = 1.36, z0 = s * (cabZ(y0) - 0.012), z1 = s * (cabZ(y1) - 0.012);
    const a = [x0b, y0, z0], b = [x1b, y0, z0], c = [x1t, y1, z1], d = [x0t, y1, z1];
    if (s > 0) pushQuad(p, a, b, c, d);
    else pushQuad(p, a, d, c, b);
    glass.push(toGeo(p, 0));
  };
  for (const s of SIDES) {
    sideGlass(-0.20, 0.69, -0.20, 0.32, s);
    sideGlass(-0.97, -0.24, -0.68, -0.24, s);
  }

  // 5. Simple closed interior visible dimly through tinted glass.
  interior.push(
    box(-1.12, 0.68, 0.42, 0.56, -0.66, 0.66),
    block(0.42, 0.71, 0.66, 0.90, -0.66, 0.66, 0.025),
    block(0.40, 0.64, 0.88, 0.96, -0.52, -0.15, 0.02),
    box(-1.15, -0.86, 0.82, 0.88, -0.65, 0.65),
    box(-1.12, -1.04, 0.54, 0.86, -0.64, 0.64),
    rod(0.022, [0.54, 0.82, -0.34], [0.28, 0.93, -0.34], 8),
    new THREE.TorusGeometry(0.165, 0.013, 7, 20).rotateY(Math.PI / 2).rotateZ(-0.42).translate(0.27, 0.935, -0.34),
    rod(0.01, [0.27, 0.935, -0.50], [0.27, 0.935, -0.18], 5),
    rod(0.011, [0.26, 0.56, 0], [0.18, 0.80, -0.02], 5),
    bead(0.022, 0.18, 0.81, -0.02, [1, 1, 1], 8),
    box(0.36, 0.40, 1.25, 1.30, -0.09, 0.09),
    rod(0.007, [0.38, 1.30, 0], [0.35, 1.36, 0], 5),
  );
  // Front bucket seats with properly centered reclined backrests + headrests, and rear bench.
  for (const s of SIDES) {
    const zc = s * 0.34;
    seats.push(
      block(-0.14, 0.24, 0.54, 0.68, zc - 0.22, zc + 0.22, 0.035),
      block(-0.065, 0.065, -0.21, 0.21, -0.21, 0.21, 0.035).rotateZ(0.20).translate(-0.12, 0.87, zc),
      block(-0.045, 0.045, -0.065, 0.065, -0.105, 0.105, 0.022).rotateZ(0.12).translate(-0.16, 1.13, zc),
    );
  }
  seats.push(
    block(-0.88, -0.46, 0.54, 0.69, -0.60, 0.60, 0.035),
    block(-0.09, 0.09, -0.21, 0.21, -0.59, 0.59, 0.04).rotateZ(0.16).translate(-0.92, 0.86, 0),
  );
}

// Smooth continuous wrap-around chrome bumper + black rubber strip + overriders.
function buildBumper(chrome, rubber, dark, endX, wrapX, sign) {
  const yc = 0.422, zW = 0.778, rCorner = 0.095;
  const cx = endX - sign * (rCorner + 0.028), cz = zW - rCorner;
  const path = [];
  // Build ordered wrap-around spine from -z side around front/rear nose to +z side.
  const addPt = (x, z, nx, nz) => path.push([x, yc, z, nx, nz]);
  addPt(wrapX, -zW, 0, -1);
  addPt(cx, -zW, 0, -1);
  for (let i = 1; i <= 5; i++) {
    const a = (i / 6) * (Math.PI / 2);
    const nx = sign * Math.sin(a), nz = -Math.cos(a);
    addPt(cx + nx * rCorner, -cz + nz * rCorner, nx, nz);
  }
  for (let i = 0; i <= 8; i++) {
    const f = -1 + (2 * i) / 8, z = f * cz;
    const x = endX - sign * 0.028 * (f * f);
    const dxdf = -sign * 0.056 * f / cz;
    const len = Math.hypot(1, dxdf);
    addPt(x, z, sign / len, -dxdf * sign / len);
  }
  for (let i = 1; i <= 5; i++) {
    const a = (i / 6) * (Math.PI / 2);
    const nx = sign * Math.cos(a), nz = Math.sin(a);
    addPt(cx + nx * rCorner, cz + nz * rCorner, nx, nz);
  }
  addPt(cx, zW, 0, 1);
  addPt(wrapX, zW, 0, 1);

  // Reverse spine on rear bumper so lofted normals always face outward.
  if (sign < 0) path.reverse();

  // Beveled C-channel chrome blade profile [outward offset d, dy].
  const bladeProf = [
    [-0.044, -0.044], [-0.012, -0.048], [0.0, -0.036], [0.004, 0.0],
    [0.0, 0.036], [-0.012, 0.048], [-0.044, 0.044], [-0.038, 0.0],
  ];
  const rubProf = [
    [-0.002, -0.016], [0.014, -0.013], [0.016, 0.0], [0.014, 0.013], [-0.002, 0.016],
  ];
  chrome.push(loftBar(path, bladeProf));
  rubber.push(loftBar(path.slice(1, -1), rubProf));

  // Rubber end-caps, classic chrome overriders with rubber pads, and mounting brackets.
  for (const s of SIDES) {
    rubber.push(block(wrapX - 0.016, wrapX + 0.016, yc - 0.049, yc + 0.049, ...span(s, zW - 0.046, zW + 0.012), 0.007));
    const ox = endX - sign * 0.012, oz = s * 0.43;
    chrome.push(block(ox - 0.022, ox + 0.022, yc - 0.075, yc + 0.098, oz - 0.024, oz + 0.024, 0.009));
    rubber.push(block(ox + sign * 0.012, ox + sign * 0.029, yc - 0.065, yc + 0.088, oz - 0.016, oz + 0.016, 0.005));
    const bx0 = Math.min(endX - sign * 0.14, endX - sign * 0.04);
    const bx1 = Math.max(endX - sign * 0.14, endX - sign * 0.04);
    dark.push(box(bx0, bx1, yc - 0.018, yc + 0.014, oz - 0.02, oz + 0.02));
  }
}

// Front grille, round headlights, bumpers, tail lights, mirrors, handles, wipers, panel gaps.
function exteriorDetails(chrome, rubber, dark, redLens, amberLens, whiteLens, clearGlass, plate) {
  buildBumper(chrome, rubber, dark, 2.008, 1.69, 1);
  buildBumper(chrome, rubber, dark, -2.008, -1.67, -1);

  // 2. Front Radiator Grille (recessed dark core, crisp horizontal slats, bright chrome surround).
  dark.push(box(1.90, 1.958, 0.555, 0.762, -0.68, 0.68));
  chrome.push(
    block(1.946, 1.970, 0.750, 0.770, -0.692, 0.692, 0.005),
    block(1.946, 1.970, 0.545, 0.565, -0.692, 0.692, 0.005),
    block(1.946, 1.970, 0.545, 0.770, -0.696, -0.676, 0.005),
    block(1.946, 1.970, 0.545, 0.770, 0.676, 0.696, 0.005),
    box(1.950, 1.968, 0.56, 0.756, -0.007, 0.007),
  );
  for (let i = 0; i < 7; i++) {
    const y = 0.576 + i * 0.027;
    chrome.push(box(1.952, 1.967, y, y + 0.006, -0.435, 0.435));
  }
  for (let k = -3; k <= 3; k++) {
    if (k === 0) continue;
    dark.push(box(1.948, 1.962, 0.56, 0.755, k * 0.11 - 0.005, k * 0.11 + 0.005));
  }

  // 3. Large Round Headlights (deep chrome bezel, inner shadow ring, parabolic reflector, bulb, glass dome).
  for (const s of SIDES) {
    const hz = s * 0.555, hy = 0.658, hx = 1.948;
    chrome.push(new THREE.TorusGeometry(0.092, 0.014, 9, 24).rotateY(Math.PI / 2).translate(hx + 0.015, hy, hz));
    dark.push(new THREE.TorusGeometry(0.082, 0.006, 6, 20).rotateY(Math.PI / 2).translate(hx + 0.006, hy, hz));
    const dish = lathe([[0.084, 0.044], [0.062, 0.020], [0.032, 0.005], [0.005, 0.0]], 18)
      .rotateZ(-Math.PI / 2).translate(hx - 0.026, hy, hz);
    chrome.push(dish, along(0.016, 0.028, hx - 0.008, hy, hz, 10));
    const lens = new THREE.SphereGeometry(0.087, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.42)
      .scale(1, 0.34, 1).rotateZ(-Math.PI / 2).translate(hx + 0.015, hy, hz);
    clearGlass.push(lens);
    // Front rectangular turn-signal & parking lamp pod below headlight
    chrome.push(block(1.944, 1.965, 0.494, 0.532, ...span(s, 0.46, 0.64), 0.005));
    whiteLens.push(box(1.96, 1.974, 0.50, 0.526, ...span(s, 0.468, 0.534)));
    amberLens.push(box(1.96, 1.974, 0.50, 0.526, ...span(s, 0.538, 0.632)));
  }

  // 4. Rear Multi-Chamber Rectangular Tail Lights + recessed rear plate area + reflectors.
  for (const s of SIDES) {
    chrome.push(
      block(-1.972, -1.942, 0.565, 0.685, ...span(s, 0.41, 0.695), 0.007),
      box(-1.978, -1.955, 0.568, 0.682, ...span(s, 0.59, 0.598)),
      box(-1.978, -1.955, 0.568, 0.682, ...span(s, 0.478, 0.486)),
    );
    amberLens.push(box(-1.978, -1.958, 0.574, 0.676, ...span(s, 0.598, 0.686)));
    redLens.push(box(-1.978, -1.958, 0.574, 0.676, ...span(s, 0.486, 0.59)));
    whiteLens.push(box(-1.978, -1.958, 0.574, 0.676, ...span(s, 0.42, 0.478)));
    redLens.push(box(-1.964, -1.948, 0.495, 0.523, ...span(s, 0.52, 0.64)));
  }
  chrome.push(
    along(0.015, 0.025, -1.96, 0.72, 0, 10),
    block(-1.968, -1.95, 0.695, 0.708, -0.39, 0.39, 0.003),
  );

  // 5. Blank Front & Rear Licence Plates (off-white stamped metal + dark frame).
  dark.push(
    box(1.946, 1.962, 0.278, 0.382, -0.255, 0.255),
    box(-1.962, -1.945, 0.545, 0.655, -0.255, 0.255),
  );
  plate.push(
    box(1.960, 1.969, 0.284, 0.376, -0.246, 0.246),
    box(-1.969, -1.960, 0.552, 0.648, -0.246, 0.246),
  );
  for (const s of SIDES) chrome.push(block(-1.982, -1.95, 0.655, 0.672, s * 0.14 - 0.026, s * 0.14 + 0.026, 0.004));

  // 6. Side Chrome Trim (following body taper!), Door Handles with gaskets, Side Mirrors, Mudflaps, Seams.
  for (const s of SIDES) {
    // Segmented side beltline chrome moulding with thin dark rubber inlay following exact plan taper.
    const mxPts = [-1.88, -1.55, -1.25, 1.25, 1.55, 1.88];
    for (let i = 0; i < mxPts.length - 1; i++) {
      const x0 = mxPts[i], x1 = mxPts[i + 1];
      const z0 = bodyZ(x0, 0.755) + 0.004, z1 = bodyZ(x1, 0.755) + 0.004;
      chrome.push(rod(0.0085, [x0, 0.756, s * z0], [x1, 0.756, s * z1], 5));
      rubber.push(rod(0.0038, [x0, 0.756, s * (z0 + 0.006)], [x1, 0.756, s * (z1 + 0.006)], 4));
    }
    // Lower chrome rocker trim between arches
    chrome.push(box(-0.79, 0.85, 0.244, 0.262, ...span(s, 0.728, 0.745)));

    // Front fender amber side repeater indicator
    chrome.push(box(1.62, 1.71, 0.706, 0.734, ...span(s, 0.752, 0.772)));
    amberLens.push(box(1.628, 1.702, 0.711, 0.729, ...span(s, 0.768, 0.78)));

    // Four classic 1970s chrome pull-button door handles with dark base gaskets
    for (const hx of [-0.10, -0.82]) {
      const hz = bodyZ(hx, 0.715);
      rubber.push(box(hx - 0.078, hx + 0.078, 0.698, 0.732, ...span(s, hz - 0.004, hz + 0.005)));
      chrome.push(
        block(hx - 0.070, hx + 0.070, 0.704, 0.726, ...span(s, hz + 0.004, hz + 0.015), 0.004),
        block(hx - 0.058, hx + 0.048, 0.707, 0.723, ...span(s, hz + 0.014, hz + 0.032), 0.004),
        across(0.008, 0.022, hx - 0.052, 0.715, s * (hz + 0.024), 8),
      );
    }
    // Round fuel filler flap seam on right rear quarter
    if (s > 0) {
      dark.push(new THREE.TorusGeometry(0.052, 0.004, 5, 16).translate(-1.54, 0.70, bodyZ(-1.54, 0.70) + 0.002));
    }

    // Period chrome rectangular side mirrors with black rubber glass bezel
    const mx = 0.48, my = 0.875, mz = 0.735;
    chrome.push(
      block(mx - 0.022, mx + 0.022, my - 0.008, my + 0.012, ...span(s, mz - 0.02, mz + 0.012), 0.004),
      rod(0.009, [mx, my + 0.005, s * mz], [mx - 0.022, my + 0.068, s * (mz + 0.05)], 7),
      block(mx - 0.055, mx - 0.008, my + 0.040, my + 0.122, ...span(s, mz + 0.018, mz + 0.08), 0.008),
    );
    rubber.push(box(mx - 0.059, mx - 0.050, my + 0.044, my + 0.118, ...span(s, mz + 0.022, mz + 0.076)));

    // Crisp 3D dark panel gap lines for front/rear doors, bonnet & boot lid
    const seamY = (x, y0, y1) => {
      for (let i = 0; i < 5; i++) {
        const a = y0 + ((y1 - y0) * i) / 5, b = y0 + ((y1 - y0) * (i + 1)) / 5;
        const za = bodyZ(x, a) + 0.002, zb = bodyZ(x, b) + 0.002;
        dark.push(rod(0.0044, [x, a, s * za], [x, b, s * zb], 4));
      }
    };
    seamY(0.66, 0.27, 0.875);
    seamY(-0.22, 0.27, 0.875);
    seamY(-1.02, 0.635, 0.878);
    // Rear door lower curve seamlessly bridging (-1.02, 0.635) down to (-0.80, 0.275)
    const rPts = [[-1.02, 0.635], [-0.94, 0.57], [-0.87, 0.48], [-0.825, 0.38], [-0.80, 0.275]];
    for (let i = 0; i < rPts.length - 1; i++) {
      const [x0, y0] = rPts[i], [x1, y1] = rPts[i + 1];
      dark.push(rod(0.0044, [x0, y0, s * (bodyZ(x0, y0) + 0.002)], [x1, y1, s * (bodyZ(x1, y1) + 0.002)], 4));
    }
    dark.push(rod(0.0044, [-0.80, 0.275, s * (bodyZ(-0.8, 0.275) + 0.002)],
      [0.66, 0.275, s * (bodyZ(0.66, 0.275) + 0.002)], 4));

    for (let i = 0; i < 6; i++) {
      const x0 = 0.74 + (i / 6) * 1.13, x1 = 0.74 + ((i + 1) / 6) * 1.13;
      const y0 = beltY(x0) + crownY(x0, 0.60, bodyZ(x0, beltY(x0))) + 0.002;
      const y1 = beltY(x1) + crownY(x1, 0.60, bodyZ(x1, beltY(x1))) + 0.002;
      dark.push(rod(0.0042, [x0, y0, s * 0.60], [x1, y1, s * 0.60], 4));
    }
    for (let i = 0; i < 4; i++) {
      const x0 = -1.18 - (i / 4) * 0.71, x1 = -1.18 - ((i + 1) / 4) * 0.71;
      const y0 = beltY(x0) + crownY(x0, 0.58, bodyZ(x0, beltY(x0))) + 0.002;
      const y1 = beltY(x1) + crownY(x1, 0.58, bodyZ(x1, beltY(x1))) + 0.002;
      dark.push(rod(0.0042, [x0, y0, s * 0.58], [x1, y1, s * 0.58], 4));
    }

    // Black rubber mudflaps behind rear and front wheels
    rubber.push(
      box(RX - ARCH_R - 0.02, RX - ARCH_R - 0.008, 0.145, 0.30, ...span(s, 0.55, 0.74)),
      box(FX - ARCH_R - 0.02, FX - ARCH_R - 0.008, 0.165, 0.28, ...span(s, 0.56, 0.73)),
    );
  }
  dark.push(
    rod(0.0042, [1.87, 0.834, -0.60], [1.87, 0.834, 0.60], 4),
    rod(0.0042, [-1.89, 0.852, -0.58], [-1.89, 0.852, 0.58], 4),
  );

  // 7. Cowl Air Intake Grille, washer nozzles & two windscreen wipers resting flush on the glass.
  for (let i = 0; i < 8; i++) {
    const z = -0.36 + i * 0.103;
    dark.push(box(0.77, 0.87, 0.888, 0.896, z - 0.028, z + 0.028));
  }
  for (const z of [-0.20, 0.20]) chrome.push(upright(0.007, 0.014, 0.80, 0.896, z, 6));
  for (const wz of [-0.30, 0.14]) {
    chrome.push(
      upright(0.011, 0.020, 0.74, 0.89, wz, 7),
      rod(0.005, [0.74, 0.90, wz], [0.66, 1.00, wz + 0.24], 5),
    );
    rubber.push(rod(0.0065, [0.685, 0.965, wz + 0.07], [0.625, 1.045, wz + 0.42], 5));
  }
}

// Four smooth radial tyres (exact outer radius 0.295 -> y = 0.000), dished steel wheels, domed chrome hubcaps.
function wheels(rubber, rim, chrome, dark) {
  const R = WR, e = WW / 2, k = 0.170;
  // Realistic rounded 165/80R13 tyre profile with subtle circumferential rain grooves (max radius = exact R).
  const prof = [
    [k, -e * 0.82], [0.222, -e], [0.270, -e * 0.97], [0.290, -e * 0.80],
    [R, -e * 0.62], [R, -e * 0.36], [R - 0.004, -e * 0.31], [R, -e * 0.26],
    [R, -e * 0.05], [R - 0.004, 0], [R, e * 0.05],
    [R, e * 0.26], [R - 0.004, e * 0.31], [R, e * 0.36], [R, e * 0.62],
    [0.290, e * 0.80], [0.270, e * 0.97], [0.222, e], [k, e * 0.82],
  ];
  for (const ax of [FX, RX]) {
    for (const s of SIDES) {
      const zc = s * WZ;
      rubber.push(lathe(prof, 30).rotateX(Math.PI / 2).translate(ax, R, zc));
      // Stamped dished steel wheel rim + outer lip + 10 radial cooling slots (outward-facing normals!)
      const dish = lathe([
        [0.002, -0.056], [k + 0.004, -0.056], [k + 0.004, 0.056], [k, 0.056],
        [k - 0.006, 0.044], [0.152, 0.032], [0.122, 0.016], [0.082, 0.024], [0.002, 0.024],
      ], 24).rotateX(s > 0 ? Math.PI / 2 : -Math.PI / 2).translate(ax, R, zc + s * 0.012);
      rim.push(dish);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        dark.push(across(0.012, 0.014, ax + Math.cos(a) * 0.132, R + Math.sin(a) * 0.132, zc + s * 0.036, 7));
      }
      // Classic domed chrome baby-moon hubcap (r = 0.098 m, outward-facing normals!)
      const cap = lathe([
        [0.098, -0.010], [0.098, 0.0], [0.078, 0.020], [0.042, 0.032], [0.002, 0.035],
      ], 22).rotateX(s > 0 ? Math.PI / 2 : -Math.PI / 2).translate(ax, R, zc + s * 0.038);
      chrome.push(cap);
      // Dark inner brake drum / backing plate closing the inner wheel
      dark.push(across(0.148, 0.07, ax, R, zc - s * 0.045, 16));
    }
  }
}

// Detailed underbody visible from below underwater: rails, tunnel, sump, rear axle/diff, fuel tank, exhaust.
function underbody(under, rust, exhaustTip, dark) {
  for (const s of SIDES) {
    under.push(
      box(-1.78, 1.76, 0.195, 0.245, ...span(s, 0.36, 0.44)),
      rod(0.022, [FX, 0.23, s * 0.24], [FX, 0.26, s * 0.58], 7),
      rod(0.02, [RX + 0.44, 0.22, s * 0.38], [RX, 0.26, s * 0.48], 7),
    );
  }
  for (const x of [-1.4, -0.7, 0.0, 0.7, 1.24]) under.push(box(x - 0.04, x + 0.04, 0.20, 0.24, -0.44, 0.44));
  under.push(
    block(1.02, 1.54, 0.17, 0.26, -0.18, 0.18, 0.02),
    along(0.042, 1.8, 0.0, 0.24, 0, 9),
    across(0.036, 1.24, RX, WR, 0, 10),
    bead(0.105, RX, 0.275, 0, [1.05, 0.95, 1.0], 12),
    block(-1.82, -1.42, 0.19, 0.28, -0.42, 0.36, 0.02),
  );
  rust.push(
    rod(0.022, [1.18, 0.20, -0.20], [0.25, 0.195, -0.22], 7),
    along(0.052, 0.42, -0.02, 0.195, -0.23, 10),
    rod(0.022, [-0.22, 0.195, -0.23], [-1.32, 0.20, -0.38], 7),
    block(-1.74, -1.32, 0.175, 0.245, -0.48, -0.32, 0.02),
    rod(0.022, [-1.72, 0.205, -0.43], [-1.95, 0.21, -0.45], 8),
  );
  exhaustTip.push(along(0.025, 0.10, -1.94, 0.21, -0.45, 10));
  dark.push(along(0.019, 0.012, -1.992, 0.21, -0.45, 10));
}

// --- paint UV projection and procedural aged canvas texture (created only inside make(K))
const SHEET = [6.6, 4.4];
const toUV = (u, v) => [u / SHEET[0] + 0.5, v / SHEET[1] + 0.5];

function unfoldPaint(shape) {
  const g = plain(shape), p = g.attributes.position, uv = new Float32Array(p.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    n.copy(b).sub(a).cross(c.clone().sub(a)).normalize();
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    for (let k = 0; k < 3; k++) {
      const v = [a, b, c][k];
      let u, w;
      if (ay >= ax && ay >= az) { u = v.x; w = v.z; }
      else if (az >= ax) { u = v.x; w = Math.sign(n.z) * (EDGE + TOP - v.y); }
      else { u = Math.sign(n.x) * (NOSE + TOP - v.y); w = v.z; }
      uv.set(toUV(u, w), (i + k) * 2);
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

// Rich faded 1970s Soviet ochre-beige with organic road-film sills, tight arch rust, and soft panel shadows.
function paintTexture(lite) {
  const W = lite ? 512 : 1024, H = lite ? 512 : 1024;
  const sx = W / SHEET[0], sy = H / SHEET[1];
  const px = (u) => (u + SHEET[0] / 2) * sx;
  const py = (v) => (0.5 - v / SHEET[1]) * H;
  const rnd = random(1976);

  return picture(W, H, (c) => {
    // 1. Richer dull period ochre-beige base so it holds warmth in direct sun
    c.fillStyle = '#5f8496';
    c.fillRect(0, 0, W, H);

    // 2. Gentle sun-faded chalkiness on roof, bonnet, and boot top
    const sunGrad = c.createLinearGradient(0, py(0.82), 0, py(-0.82));
    sunGrad.addColorStop(0, 'rgba(150,182,194,0)');
    sunGrad.addColorStop(0.25, 'rgba(150,182,194,0.20)');
    sunGrad.addColorStop(0.5, 'rgba(160,190,200,0.28)');
    sunGrad.addColorStop(0.75, 'rgba(150,182,194,0.20)');
    sunGrad.addColorStop(1, 'rgba(150,182,194,0)');
    c.fillStyle = sunGrad;
    c.fillRect(px(-2.05), py(0.82), 4.1 * sx, 1.64 * sy);

    const dab = (u, v, rx, ry, col, a) => {
      c.globalAlpha = a; c.fillStyle = col; c.beginPath();
      c.ellipse(px(u), py(v), rx * sx, ry * sy, rnd(0, 3.14), 0, Math.PI * 2); c.fill();
    };
    // 3. Soft organic paint oxidation blotches
    for (let i = 0; i < 600; i++) {
      dab(rnd(-3.2, 3.2), rnd(-2.1, 2.1), rnd(0.06, 0.30), rnd(0.05, 0.22),
        i % 2 ? '#86a7b4' : '#46677a', rnd(0.025, 0.06));
    }

    for (const s of SIDES) {
      // 4. Layered smooth road-film grime along lower sills (no polka-dots!)
      const yHi = py(s * (EDGE + TOP - 0.50)), yLo = py(s * (EDGE + TOP - 0.18));
      const g = c.createLinearGradient(0, yHi, 0, yLo);
      g.addColorStop(0, 'rgba(54,45,35,0)');
      g.addColorStop(0.45, 'rgba(54,45,35,0.20)');
      g.addColorStop(0.78, 'rgba(44,36,28,0.46)');
      g.addColorStop(1, 'rgba(34,28,22,0.72)');
      c.globalAlpha = 1; c.fillStyle = g;
      c.fillRect(px(-2.0), Math.min(yHi, yLo), 4.0 * sx, Math.abs(yLo - yHi));

      // Swept horizontal road-spray smudges along lower body & behind wheels
      for (let i = 0; i < 320; i++) {
        const x = rnd(-1.95, 1.95), y = 0.21 + (rnd() ** 2.2) * 0.24;
        dab(x, s * (EDGE + TOP - y), rnd(0.04, 0.16), rnd(0.008, 0.025),
          i % 2 ? '#42372a' : '#5e4f3c', rnd(0.05, 0.14));
      }
      // Fine micro-grit spray right at rocker lip & behind rear tyres
      for (let i = 0; i < 700; i++) {
        const behind = i % 3 === 0, x = behind ? rnd(-1.94, -1.50) : rnd(-1.92, 1.92);
        const y = 0.21 + (rnd() ** 2.5) * (behind ? 0.26 : 0.15);
        dab(x, s * (EDGE + TOP - y), rnd(0.003, 0.011), rnd(0.003, 0.009),
          i % 3 ? '#3b3126' : '#594b3a', rnd(0.10, 0.26));
      }

      // 5. Tight, multi-layered rust blistering hugging the wheel arch lips (heavier at rear/lower edges)
      for (const ax of [FX, RX]) {
        const count = ax < 0 ? 120 : 85;
        for (let i = 0; i < count; i++) {
          const bias = rnd() < 0.55 ? rnd(Math.PI * 0.65, Math.PI + 0.08) : rnd(-0.06, Math.PI * 0.7);
          const dist = rnd(-0.01, 0.036) * (rnd() ** 1.4);
          const rr = ARCH_R + dist;
          const x = ax + Math.cos(bias) * rr, y = ARCH_Y + Math.sin(bias) * rr;
          if (y < 0.20) continue;
          const r = rnd(0.005, 0.024);
          const col = dist < 0.012 ? '#3d1c0c' : i % 2 ? '#6e3113' : '#8a441c';
          dab(x, s * (EDGE + TOP - y), r, r * rnd(0.55, 1.1), col, rnd(0.26, 0.68));
        }
      }
      // Subtle rust spots at lower door corners and sill ends
      for (const dx of [-0.82, -0.22, 0.66, -1.66]) {
        for (let i = 0; i < 24; i++) {
          const x = dx + rnd(-0.065, 0.065), y = 0.225 + (rnd() ** 1.5) * 0.065;
          dab(x, s * (EDGE + TOP - y), rnd(0.006, 0.022), rnd(0.005, 0.015),
            i % 2 ? '#682e12' : '#431d0b', rnd(0.22, 0.55));
        }
      }

      // 6. Soft dark AO shading along door gaps & rain streaks under handles/mirrors
      c.globalAlpha = 0.28; c.strokeStyle = '#2c241b'; c.lineWidth = 2.2;
      for (const dx of [0.66, -0.22]) {
        c.beginPath();
        c.moveTo(px(dx), py(s * (EDGE + TOP - 0.87)));
        c.lineTo(px(dx), py(s * (EDGE + TOP - 0.275)));
        c.stroke();
      }
      for (const [ux, uy] of [[-0.10, 0.71], [-0.82, 0.71], [0.48, 0.87], [-0.96, 1.01]]) {
        const y0 = py(s * (EDGE + TOP - uy)), len = rnd(0.14, 0.26) * sy;
        const sg = c.createLinearGradient(0, y0, 0, y0 - s * len);
        sg.addColorStop(0, 'rgba(42,34,24,0.32)');
        sg.addColorStop(1, 'rgba(42,34,24,0)');
        c.globalAlpha = 1; c.fillStyle = sg;
        c.fillRect(px(ux - 0.012), Math.min(y0, y0 - s * len), 0.024 * sx, len);
      }
    }

    // Soft AO along bonnet and boot shut lines on top deck
    c.globalAlpha = 0.24; c.strokeStyle = '#2c241b'; c.lineWidth = 2.0;
    for (const s of SIDES) {
      c.beginPath(); c.moveTo(px(0.74), py(s * 0.60)); c.lineTo(px(1.87), py(s * 0.60)); c.stroke();
      c.beginPath(); c.moveTo(px(-1.18), py(s * 0.58)); c.lineTo(px(-1.89), py(s * 0.58)); c.stroke();
    }
    c.beginPath(); c.moveTo(px(1.87), py(-0.60)); c.lineTo(px(1.87), py(0.60)); c.stroke();
    c.beginPath(); c.moveTo(px(-1.89), py(-0.58)); c.lineTo(px(-1.89), py(0.58)); c.stroke();

    // Dirty lower front and rear valances
    for (const s of SIDES) {
      const xHi = px(s * (NOSE + TOP - 0.44)), xLo = px(s * (NOSE + TOP - 0.22));
      const g = c.createLinearGradient(xHi, 0, xLo, 0);
      g.addColorStop(0, 'rgba(50,42,32,0)');
      g.addColorStop(1, 'rgba(38,31,24,0.62)');
      c.globalAlpha = 1; c.fillStyle = g;
      c.fillRect(Math.min(xHi, xLo), py(0.8), Math.abs(xLo - xHi), 1.6 * sy);
    }
    c.globalAlpha = 1;
  });
}

function make(K) {
  const paint = [], chrome = [], rim = [], exhaustTip = [];
  const rubber = [], dark = [], under = [], rust = [], interior = [], seats = [];
  const glass = [], clearGlass = [];
  const redLens = [], amberLens = [], whiteLens = [], plate = [];

  lowerBody(paint, dark, under);
  cabin(paint, chrome, rubber, glass, interior, seats);
  exteriorDetails(chrome, rubber, dark, redLens, amberLens, whiteLens, clearGlass, plate);
  wheels(rubber, rim, chrome, dark);
  underbody(under, rust, exhaustTip, dark);

  const g = new THREE.Group();

  // 1. Faded weathered painted steel body
  const paintMat = K.std({ map: paintTexture(K.LITE), roughness: 0.44, metalness: 0.14 }, { porous: 0.05 });
  merge(paint.map(unfoldPaint), paintMat, g);

  // 2. Chrome brightwork, stamped steel rims, tarnished exhaust tip
  const metalMat = K.std({ vertexColors: true, roughness: 0.16, metalness: 0.92 }, { porous: 0 });
  merge(tinted([
    ['#d8dde2', chrome], ['#949aa0', rim], ['#8c867d', exhaustTip],
  ]), metalMat, g);

  // 3. Matte dark rubber, tyres, wheel wells, underbody, rusty exhaust, interior & seats
  const darkMat = K.std({ vertexColors: true, roughness: 0.80, metalness: 0.08 }, { porous: 0.12 });
  merge(tinted([
    ['#191a1c', rubber], ['#111214', dark], ['#24221f', under],
    ['#5d3b26', rust], ['#222224', interior], ['#423228', seats],
  ]), darkMat, g);

  // 4. Glossy coloured light lenses & blank licence plates
  const lensMat = K.std({ vertexColors: true, roughness: 0.12, metalness: 0.10 }, { porous: 0 });
  merge(tinted([
    ['#b81c18', redLens], ['#d97c14', amberLens], ['#dde4e6', whiteLens], ['#e2e0d8', plate],
  ]), lensMat, g);

  // 5. Dark glossy semi-transparent cabin window glass
  const glassMat = K.std({
    color: 0x0e1a20, roughness: 0.04, metalness: 0.22, transparent: true, opacity: 0.72, depthWrite: false,
  }, { porous: 0 });
  const gm = merge(glass, glassMat, g);
  gm.castShadow = false;

  // 6. Clear convex headlight glass lenses over chrome reflectors
  const headMat = K.std({
    color: 0xe2eef2, roughness: 0.04, metalness: 0.12, transparent: true, opacity: 0.42, depthWrite: false,
  }, { porous: 0 });
  const hm = merge(clearGlass, headMat, g);
  hm.castShadow = false;

  return g;
}
