// A robot a child made from cardboard boxes, 44 cm tall, sitting with its legs out. It looks along +z.
import * as THREE from 'three';
import { merge, painted, plain, tinted } from '../shapes.js';
import { bead, block, rod, swept, upright } from '../lean.js';
import { parts, picture } from '../toys.js';

const W = 0.1, D = 0.075, LOW = 0.05, TOP = 0.25; // the body: half its width and depth, and its height
const T = 0.004;                                   // how thick the board is
const HEAD = { x: 0.086, y0: 0.27, y1: 0.378, z: 0.066 };
const MID = [0, 0.2195, 0.075];
const ARM = [[0.085, 0.188], [0.108, 0.189], [0.13, 0.18], [0.155, 0.151], [0.2, 0.09]];
const LEAN = 0.22;                                 // how far the arms reach forward

export default {
  mass: 0.7, rel: 0.08, low: 0.5, make,
  parts: parts(MID,
    [-W, W, LOW, TOP, -D, D], [-HEAD.x, HEAD.x, TOP, HEAD.y1, -HEAD.z, HEAD.z],
    [-0.022, 0.022, HEAD.y1, 0.439, -0.022, 0.022], [-W * 0.75, W * 0.75, 0, LOW, -0.055, 0.055],
    ...[-1, 1].flatMap((s) => [
      span(s * 0.052, 0.024, 0, 0.11, 0.177, 0.225), span(s * 0.045, 0.016, 0.014, 0.048, 0.055, 0.177),
      span(s * 0.135, 0.035, 0.12, 0.2, -0.005, 0.05), span(s * 0.215, 0.045, 0.008, 0.12, 0.022, 0.07),
    ])),
};
function span(x, r, ...rest) { return [x - r, x + r, ...rest]; }

// A flat shape cut from board, with soft edges. It lies in x and y, its middle at z = 0.
const board = (shape, thick, soft, steps = 1, curve = 10) => new THREE.ExtrudeGeometry(shape, {
  depth: thick - 2 * soft, curveSegments: curve, bevelSize: soft, bevelOffset: -soft, bevelThickness: soft, bevelSegments: steps,
}).translate(0, 0, soft - thick / 2);
const outline = (points) => new THREE.Shape(points.map((p) => new THREE.Vector2(...p)));
const sheet = (x, y0, y1) => outline([[-x, y0], [x, y0], [x, y1], [-x, y1]]);
const oval = (x, y, a, b) => new THREE.Path().absellipse(x, y, a, b, 0, Math.PI * 2);
const round = (x, y0, y1, r) => {
  const s = new THREE.Shape(), q = Math.PI / 2;
  s.absarc(x - r, y0 + r, r, -q, 0); s.absarc(x - r, y1 - r, r, 0, q);
  s.absarc(r - x, y1 - r, r, q, 2 * q); s.absarc(r - x, y0 + r, r, 2 * q, 3 * q); return s;
};

function body(card, inside, black) {
  const front = sheet(W, LOW, TOP), hole = [0, 0.137, 0.0108];
  front.holes.push(oval(hole[0], hole[1], hole[2], hole[2]));
  card.push(board(front, T, 0.001).translate(0, 0, D - T / 2), board(sheet(W, LOW, TOP), T, 0.001).translate(0, 0, T / 2 - D));
  card.push(block(-W + T, W - T, LOW, LOW + T, -D + T, D - T, 0));
  // darker within, where little light comes, and black behind the holes
  const a = W - T, b = D - T, i = 0.002, y = [LOW + T, TOP - 0.003];
  inside.push(block(-a, a, ...y, b - i, b, 0), block(-a, a, ...y, -b, i - b, 0), block(-a, a, y[0], y[0] + i, -b, b, 0));
  black.push(new THREE.CircleGeometry(0.014, 24).translate(hole[0], hole[1], b + 0.0004));
  for (const s of [-1, 1]) {
    const side = sheet(D - T, LOW, TOP), turn = (g) => g.rotateY((s * Math.PI) / 2);
    side.holes.push(oval(0, 0.203, 0.02, 0.032));
    card.push(turn(board(side, T, 0.001)).translate(s * (W - T / 2), 0, 0));
    inside.push(block(...(s > 0 ? [a - i, a] : [-a, i - a]), ...y, -b, b, 0));
    black.push(turn(new THREE.CircleGeometry(0.036, 28).scale(0.7, 1, 1)).translate(s * (a + 0.0004), 0.203, 0));
  }
  card.push(block(-W * 0.75, W * 0.75, 0, LOW + 0.001, -0.055, 0.055, 0.002));
}

function head(card, eyes, shine) {
  // the soft edge widens the hole by as much as it narrows the front: keep the two apart
  const { x, y0, y1, z } = HEAD, soft = 0.008, deep = 0.008, m = (y0 + y1) / 2;
  const face = round(x, y0, y1, 0.016), hole = new THREE.Path(), w = 0.066, t = m + 0.034, b = m - 0.035;
  hole.moveTo(-w, t); hole.lineTo(w, t);           // flat on top, round below, like a big smile
  hole.bezierCurveTo(w * 0.98, m - 0.01, w * 0.62, b, 0, b); hole.bezierCurveTo(-w * 0.62, b, -w * 0.98, m - 0.01, -w, t);
  face.holes.push(new THREE.Path(hole.getPoints(12)));   // finer than the corners of the head
  const steps = 2, plate = 0.028, back = 2 * z - deep;
  card.push(board(face, plate, soft, steps, 4).translate(0, 0, z - plate / 2));
  card.push(board(round(x, y0, y1, 0.016), back, soft, steps, 4).translate(0, 0, -deep / 2));
  for (const s of [-1, 1]) {
    const at = [s * 0.033, m + 0.006, z - deep], spot = (r, u, v) => bead(r, at[0] + u, at[1] + v, at[2] + 0.0046, [1, 1.15, 0.3], 6);
    eyes.push(bead(0.0212, ...at, [1, 1.18, 0.28], 18)); shine.push(spot(0.0042, -0.0072, 0.009), spot(0.0038, 0.0085, -0.0095));
  }
}

function arm(s, card, blue) {
  const line = new THREE.CatmullRomCurve3(ARM.map(([x, y]) => new THREE.Vector3(s * x, y, 0)), false, 'centripetal');
  const r = 0.0165, z = new THREE.Vector3(0, 0, 1), forward = (g) => g.rotateY(-s * LEAN);
  card.push(forward(swept(ARM.map(([x, y]) => [s * x, y, 0, r]), 18, 12)));
  for (const u of [0.2, 0.26, 0.32, 0.38]) {       // folds where the tube bends
    const q = new THREE.Quaternion().setFromUnitVectors(z, line.getTangentAt(u)), p = line.getPointAt(u);
    card.push(forward(new THREE.TorusGeometry(r - 0.0006, 0.002, 3, 12).applyQuaternion(q).translate(p.x, p.y, 0)));
  }
  const end = line.getPointAt(1), d = line.getTangentAt(1), on = (k) => [end.x + d.x * k, end.y + d.y * k, 0];
  blue.push(forward(rod(0.0205, on(-0.012), on(0.026), 18)));
  // a hand like a spanner: a ring with a gap
  const claw = new THREE.Shape(), gap = 0.8, turn = Math.PI * 2;
  claw.absarc(0, 0, 0.035, gap, turn - gap); claw.absarc(0.01, 0, 0.0185, turn - gap - 0.12, gap + 0.12, true);
  const c = on(0.052); blue.push(forward(board(claw, 0.02, 0.0045, 2, 7).rotateZ(Math.atan2(d.y, d.x)).translate(c[0], c[1], 0)));
}

function leg(s, card, red) {
  const hip = [s * 0.04, 0.03, 0.052], heel = [s * 0.052, 0.032, 0.185], z0 = 0.177, z1 = 0.225;
  card.push(rod(0.0145, hip, heel, 14)); red.push(rod(0.0185, hip, [s * 0.0414, 0.03, 0.068], 26));
  // the foot stands on its heel with the sole to the front: [z, y], cut from the side
  const side = (points, w, soft) => board(outline(points), w, soft).rotateY(-Math.PI / 2).translate(s * 0.052, 0, 0);
  const slope = (y) => z0 + Math.max(0, y - 0.066) * 0.78, o = 0.0007;
  card.push(side([[z0, 0], [z1, 0], [z1, 0.11], [slope(0.11), 0.11], [z0, 0.066]], 0.047, 0.0012));
  red.push(side([[z0 - o, 0.046], [z1 + o, 0.046], [z1 + o, 0.08], [slope(0.08) - o, 0.08], [z0 - o, 0.066]], 0.047 + 2 * o, 0.0004));
}

// Brown board: fibres, and the flutes that show through a little. One picture is 10 cm of it.
const paper = (K) => {
  const map = picture(K.LITE ? 128 : 256, K.LITE ? 128 : 256, (g, w) => {
    g.scale(w / 256, w / 256); g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(70,40,10,.045)'; g.fillRect(i * 16, 0, 7, 256); }
    for (let i = 0; i < 700; i++) {
      g.fillStyle = i % 3 ? 'rgba(80,45,15,.13)' : 'rgba(255,255,255,.3)';
      g.fillRect((i * 97.3) % 256, (i * 57.7) % 256, 1 + (i % 7), 1);
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping; return map;
};
// Texture coordinates in metres, from whichever side a face looks to.
const wrapped = (list) => list.map(plain).map((g) => {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const [a, b, c] = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs);
    const u = a > b && a > c ? p.getZ(i) : p.getX(i), v = b > a && b > c ? p.getZ(i) : p.getY(i); uv.setXY(i, u * 10, v * 10);
  }
  return g;
});

function make(K) {
  const card = [], inside = [], black = [], eyes = [], shine = [], blue = [], red = [], purple = [], green = [];
  body(card, inside, black); head(card, eyes, shine);
  for (const s of [-1, 1]) {
    arm(s, card, blue); leg(s, card, red);
    for (const [y, z] of [[0.032, 0.028], [0.034, -0.012]]) green.push(block(s * W * 0.75 - 0.0008, s * W * 0.75 + 0.0008, y - 0.0075, y + 0.0075, z - 0.006, z + 0.006, 0));
  }
  purple.push(upright(0.029, 0.217, 0, 0.1635, 0, 20));  // the neck, down to the bottom of the box
  purple.push(upright(0.0125, 0.045, 0, 0.397, 0, 24), bead(0.028, 0, 0.4215, 0, [1, 0.625, 1], 22));
  const g = painted(K, [
    ['#4a1fc4', purple], ['#0f3fae', blue], ['#c81f33', red], ['#1f9a4c', green], ['#34190f', eyes], ['#a98274', shine],
  ], { roughness: 0.38 }, { porous: 0.05 });
  const look = { map: paper(K), vertexColors: true, roughness: 0.86 };
  merge(tinted([['#bb9569', wrapped(card)], ['#6a4527', wrapped(inside)], ['#050404', black]]), K.std(look, { porous: 0.45 }), g);
  return g;
}
