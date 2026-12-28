// A flat iron anchor, 1.3 m tall and eaten by rust. The stock, the arms and the eye all lie in one plane,
// across z. Its crown comes to a point, so on a floor it rests on one side of it, leaning over by 0.394.
import * as THREE from 'three';
import { merge, plain, random } from '../shapes.js';
import { cut, parts, picture } from '../toys.js';

const H = 1.298, T = 0.023;                       // its height, and half the iron's thickness

const both = (rows) => [-1, 1].flatMap((s) => rows.map(([a, b, ...more]) => [Math.min(s * a, s * b), Math.max(s * a, s * b), ...more]));
export default {
  mass: 118, rel: 7.4, low: 0.08, make,
  parts: parts([0, H / 2, 0],
    [-0.045, 0.045, 0.019, 0.24, -T, T], [-0.066, 0.066, 0.24, 1.07, -T, T], [-0.09, 0.09, 1.07, H, -0.018, 0.018],
    // the lower corners of these lie on the crown's slope, for it to rest on
    ...both([
      [0.066, 0.48, 0.878, 0.958, -0.018, 0.018], [0.045, 0.16, 0.0666, 0.22, -T, T], [0.16, 0.28, 0.1165, 0.225, -T, T],
      [0.28, 0.39, 0.21, 0.36, -T, T], [0.36, 0.52, 0.34, 0.46, -0.035, 0.035], [0.46, 0.56, 0.46, 0.58, -0.02, 0.02],
    ])),
};

// Right halves of the outline, from the crown up, and of one end of the stock.
const BODY = [
  [0, 0], [0.28, 0.1165], [0.312, 0.139], [0.342, 0.168], [0.37, 0.205], [0.394, 0.248], [0.411, 0.29], [0.44, 0.35],
  [0.385, 0.395], [0.35, 0.36], [0.337, 0.325], [0.317, 0.289], [0.288, 0.257], [0.25, 0.232], [0.2, 0.215], [0.15, 0.209],
  [0.118, 0.214], [0.096, 0.233], [0.084, 0.262], [0.08, 0.3], [0.062, 1.085],
];
const STOCK = [
  [0, 0.88], [0.25, 0.884], [0.33, 0.885], [0.375, 0.879], [0.41, 0.873], [0.48, 0.873],
  [0.48, 0.963], [0.41, 0.963], [0.375, 0.957], [0.33, 0.951], [0.25, 0.952], [0, 0.956],
];
const whole = (half) => [...half, ...half.toReversed().map(([x, y]) => [-x, y])]
  .filter(([x, y], i, all) => { const [u, v] = all[(i + 1) % all.length]; return Math.hypot(x - u, y - v) > 1e-6; });

const bend = (a, b, c, t) => a.map((v, i) => v * (1 - t) ** 2 + 2 * b[i] * t * (1 - t) + c[i] * t * t);
// A fluke: a spearhead that swells in the middle, hollow where the arm goes in.
function fluke() {
  const ROWS = 14, COLS = 12, tip = [0.55, 0.6], list = [];
  const at = (t, c, s) => {
    const a = bend([0.325, 0.416], [0.43, 0.483], tip, t), b = bend([0.497, 0.3], [0.603, 0.442], tip, t), k = (c + 1) / 2;
    const bow = 0.014 * (1 - c * c) * (1 - t);     // its lip hangs a little over the arm
    return [a[0] + (b[0] - a[0]) * k - bow * 0.6, a[1] + (b[1] - a[1]) * k - bow * 0.8, s * (0.002 + 0.04 * (1 - t) ** 0.8 * (1 - Math.abs(c) ** 1.7))];
  };
  const add = (pos, idx) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos.flat(), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length * 2), 2));
    g.setIndex(idx); g.computeVertexNormals(); list.push(g);
  };
  const turn = (s, a, b, c) => (s > 0 ? [a, b, c] : [a, c, b]);
  for (const s of [-1, 1]) {
    const pos = [], idx = [], m = COLS + 1;
    for (let i = 0; i <= ROWS; i++) for (let j = 0; j <= COLS; j++) pos.push(at(i / ROWS, (j / COLS) * 2 - 1, s));
    for (let i = 0; i < ROWS; i++) for (let j = 0; j < COLS; j++) {
      const a = i * m + j; idx.push(...turn(s, a, a + 1, a + m), ...turn(s, a + 1, a + m + 1, a + m));
    }
    add(pos, idx);
    // the hollow, and the thin edges on either side
    const lip = Array.from({ length: m }, (_, j) => at(0, (j / COLS) * 2 - 1, s)), fan = [];
    for (let j = 0; j < COLS; j++) fan.push(...turn(s, j + 1, j, m));
    add([...lip, [0.44, 0.39, 0]], fan);
  }
  for (const c of [-1, 1]) {
    const pos = [], idx = [];
    for (let i = 0; i <= ROWS; i++) pos.push(at(i / ROWS, c, -1), at(i / ROWS, c, 1));
    for (let i = 0; i < ROWS; i++) { const a = i * 2; idx.push(...turn(c, a, a + 2, a + 1), ...turn(c, a + 1, a + 2, a + 3)); }
    add(pos, idx);
  }
  return list.map(plain);
}

function eye() {
  const s = new THREE.Shape().absarc(0, 0, 0.122, 0, Math.PI * 2);
  s.holes.push(new THREE.Path().absarc(0, 0, 0.062, 0, Math.PI * 2, true));
  const b = 0.007, look = { depth: 0.026, bevelThickness: b, bevelSize: b, bevelOffset: -b / 2, bevelSegments: 3, curveSegments: 40 };
  return new THREE.ExtrudeGeometry(s, look).translate(0, 1.1725, -0.013);
}

// Rust runs over all of it without a seam. Edges are rubbed bare, and the inside of the flukes stays dark.
function weather(g) {
  g = plain(g); const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = Math.abs(n.getZ(i));
    uv.setXY(i, 0.5 + (x + z) * 0.72, 0.04 + (y + z) * 0.7);
    const k = f > 0.3 && f < 0.93 ? 1.4 : 1; a.set([k, k, k], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}

// Its skin: the scan of rust laid over itself until its white spots are gone, then stains of rust and bare iron.
const skin = (K, scan) => picture(...(K.LITE ? [512, 512] : [1024, 1024]), (g, W) => {
  const rnd = random(7219); g.scale(W / 1024, W / 1024);
  g.fillStyle = '#6d5f58'; g.fillRect(0, 0, 1024, 1024);
  for (const [size, alpha] of [[1024, 0.4], [512, 0.36], [342, 0.3]]) {
    g.globalAlpha = alpha;
    for (let x = 0; x < 1024; x += size) for (let y = 0; y < 1024; y += size) g.drawImage(scan, x, y, size, size);
  }
  g.globalAlpha = 1;
  const inks = ['118,128,140', '124,58,36', '150,138,128', '96,44,30', '60,54,54'];
  for (let i = 0; i < 420; i++) {
    const x = rnd(0, 1024), y = rnd(0, 1024), r = rnd(12, 70), ink = inks[i % inks.length];
    const spot = g.createRadialGradient(x, y, 0, x, y, r);
    spot.addColorStop(0, `rgba(${ink},${rnd(0.15, 0.42)})`); spot.addColorStop(1, `rgba(${ink},0)`);
    g.fillStyle = spot; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
});

async function make(K) {
  const look = { color: new THREE.Color(1.22, 1.2, 1.3), vertexColors: true, metalness: 0.5, roughness: 0.8 };
  const iron = await K.surf('rusty_metal_04', look, { porous: 0.1 }); iron.map = skin(K, iron.map.image);
  const body = cut(whole(BODY), -T, T, 0.007), p = body.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * (1 - 0.5 * Math.max(0, Math.abs(p.getX(i)) - 0.1)));
  body.computeVertexNormals();
  const right = fluke(), left = right.map((g) => g.clone().rotateY(Math.PI));
  const list = [body, cut(whole(STOCK), -0.018, 0.018, 0.006), eye(), ...right, ...left];
  const g = new THREE.Group(); merge(list.map(weather), iron, g); return g;
}
