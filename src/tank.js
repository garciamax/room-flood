// The Panzer VIII Maus: the toy in src/props/maus.js and the real one in the hangar are made from this.
// Everything is in metres of the real tank: x runs to the muzzle, y up from the ground, z to its right.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { assemble, lathe, merge, painted, plain, random } from './shapes.js';
import { across, along, bead, cut, picture, rod, upright } from './toys.js';

const SIDES = [-1, 1];
const DECK = 2.37, ROOF = 3.63;                    // the tops of the hull and the turret
const EDGE = 1.7, WIDE = 1.855;                    // half the hull: at the top, and below the sloping edge
export const GUN = { x: -0.15, y: 3.045, z: -0.1, end: 5.57 };
const SMALL = 0.44;                                // the 75 mm gun sits to the right of the big one

const coat = () => [
  ...hull().map((g) => unfold(g, DECK, EDGE)),
  ...turret().map((g) => unfold(g, ROOF, 0.88)), ...guns(),
];

// A toy: smooth paint, everything dark in one piece, made smaller by scale.
export function toyMaus(K, scale) {
  const small = (g) => g.scale(1 / scale, 1 / scale, 1 / scale);
  const paint = K.std({ map: camouflage(K.LITE ? 0.5 : 1), roughness: 0.45 }, { porous: 0 });
  const dark = [['#3a3835', ...tracks(60)], ['#25282a', ...running()], ['#17191a', ...black()]];
  const g = painted(K, dark.map(([c, ...l]) => [c, ...l.map(small)]), { roughness: 0.5, metalness: 0.35 });
  merge(coat().map(small), paint, g); return g;
}

// The real one: worn paint on rough steel, and seams where the plates were welded.
export async function realMaus(K) {
  const rust = (o, f) => K.surf('rusty_metal_04', o, f), flat = (k) => new THREE.Vector2(k, k);
  const [paint, track, steel] = await Promise.all([
    rust({ map: camouflage(K.LITE ? 0.75 : 1.5, true), color: 0xb4b4b0, normalScale: flat(0.45) }, { porous: 0.12 }),
    rust({ color: 0x8d8a86, metalness: 0.45 }, { porous: 0.15 }),
    rust({ color: 0x6d7072, metalness: 0.35 }, { porous: 0.15 }),
  ]);
  for (const k of ['normalMap', 'roughnessMap']) {   // the grain of the steel, true to size, under the paint
    paint[k] = paint[k].clone(); paint[k].channel = 1;
  }
  const skin = [...coat(), ...seams().map((g) => unfold(g, DECK, EDGE))].map(grain);
  return assemble([paint, ...skin], [track, ...tracks(84)], [steel, ...running()], [K.mats.dark, ...black()]);
}

// Texture coordinates in metres, seen from whichever side a face looks to.
function grain(shape) {
  const g = plain(shape), p = g.attributes.position, uv = new Float32Array(p.count * 2);
  const [a, b, c, n] = [0, 0, 0, 0].map(() => new THREE.Vector3());
  for (let i = 0; i < p.count; i += 3) {
    [a, b, c].forEach((v, k) => v.fromBufferAttribute(p, i + k));
    n.copy(b).sub(a).cross(c.clone().sub(a)); const [x, y, z] = n.toArray().map(Math.abs);
    [a, b, c].forEach((v, k) => {
      uv.set(y > x && y > z ? [v.x, v.z] : x > z ? [v.z, v.y] : [v.x, v.y], (i + k) * 2);
    });
  }
  g.setAttribute('uv1', new THREE.BufferAttribute(uv, 2)); return g;
}

// Beads of weld along the edges of the plates, and steps on the turret to climb it by.
function seams() {
  const list = [], line = (r, ...p) => p.slice(1).forEach((q, i) => list.push(rod(r, p[i], q, 7)));
  for (const s of SIDES) {
    line(0.014, [-4.5, 1.41, s * EDGE], [-3.85, DECK, s * EDGE], [2.95, DECK, s * EDGE], [4.51, 1.425, s * EDGE]);
    line(0.012, [-4.42, 1.36, s * WIDE], [-3.88, 2.2, s * WIDE], [2.87, 2.2, s * WIDE], [4.33, 1.31, s * WIDE]);
    line(0.014, [4.505, 1.41, s * 0.62], [4.42, 0.97, s * 0.62]);
    line(0.014, [-3.98, 2.6, s * 1.52], [-3.42, ROOF, s * 0.88], [-0.15, ROOF, s * 0.88]);
    for (const x of [-2.9, -2.45]) {               // rungs up the slope of the turret
      const at = (y, out) => [x, y, s * (0.88 + ((ROOF - y) / 1.03) * 0.64 + out)];
      for (const y of [2.85, 3.2]) {
        const [a, b] = [at(y, 0.09), [x + 0.32, ...at(y, 0.09).slice(1)]];
        line(0.013, [a[0], a[1] - 0.02, a[2] - s * 0.11], a, b, [b[0], b[1] - 0.02, b[2] - s * 0.11]);
      }
    }
  }
  for (const [x, y] of [[4.515, 1.42], [2.95, DECK], [-3.85, DECK], [-4.515, 1.4]]) {
    line(0.014, [x, y, -EDGE], [x, y, EDGE]);
  }
  return list;
}

// --- plates
// The solid that wraps tightly round these corners. Edges sharper than half a radian stay crisp.
const solid = (points) => toCreasedNormals(
  new ConvexGeometry(points.map((p) => new THREE.Vector3(...p))), 0.5,
);
// The same outline [x, y] on both sides, z out from the middle.
const both = (z, ...outline) => outline.flatMap(([x, y]) => [[x, y, z], [x, y, -z]]);
const box = (x0, x1, y0, y1, z0, z1) =>
  new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0)
    .translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
const span = (s, a, b) => (s > 0 ? [a, b] : [-b, -a]);

function hull() {
  const list = [
    solid([
      ...both(EDGE, [-3.85, DECK], [2.95, DECK], [4.515, 1.42], [-4.515, 1.4]),
      ...both(WIDE, [-3.88, 2.2], [2.87, 2.2], [4.33, 1.31], [-4.42, 1.36]),
      ...both(WIDE, [4.1, 0.98], [-4.28, 0.98]),
    ]),
    // the belly between the tracks
    cut([[-3.7, 0.5], [3.65, 0.5], [4.1, 0.99], [-4.28, 0.99]], -0.64, 0.64, 0.01),
    // the low collar the turret turns on
    solid([
      ...both(1.25, [-2.6, DECK - 0.05], [0.55, DECK - 0.05]), ...both(0.6, [1.4, DECK - 0.05]),
      ...both(1.15, [-2.5, 2.52], [0.5, 2.52]), ...both(0.55, [1.2, 2.52]),
    ]),
  ];
  for (const s of SIDES) {
    // the nose in front of each track, so that the plate between them lies further back
    const nose = [
      [4.515, 1.42, 0.62], [4.515, 1.42, EDGE], [4.5, 1.31, WIDE], [4.0, 1.31, 0.62], [4.0, 1.31, WIDE],
      [4.42, 0.96, 0.62], [4.42, 0.96, WIDE], [4.0, 0.96, 0.62], [4.0, 0.96, WIDE],
    ];
    list.push(solid(nose.map(([x, y, z]) => [x, y, s * z])));
    // the skirt over the wheels
    const skirt = [[-4.22, 0.56], [3.5, 0.56], [4.42, 0.98], [-4.36, 1.1], [-4.34, 0.7]];
    list.push(cut(skirt, ...span(s, 1.77, WIDE), 0.008));
    // brackets to tow it by, in front and behind
    list.push(new THREE.TorusGeometry(0.12, 0.05, 10, 20).translate(4.19, 0.98, s * 0.3));
    list.push(cut([[-4.62, 0.72], [-4.0, 0.6], [-4.2, 1.25], [-4.5, 1.2]], ...span(s, 0.6, 0.68), 0.01));
    // pins and bolts on the front and the back
    for (const z of [0.78, 1.7]) list.push(along(0.032, 0.2, 4.5, 1.08, s * z, 10));
    for (const z of [0.35, 0.95, 1.4]) list.push(bead(0.045, -4.37, 1.6, s * z, [0.7, 1, 1], 12));
    for (const z of [0.85, 1.2, 1.55]) {
      list.push(cut([[-4.56, 1.12], [-4.3, 1.1], [-4.4, 1.45]], ...span(s, z - 0.02, z + 0.02), 0));
    }
    // on the deck in front of the turret: a hatch, a periscope and a rim round the air intake
    list.push(upright(0.27, 0.06, 2.1, DECK + 0.02, s * 0.42, 28), box(2.45, 2.62, DECK, 2.47, ...span(s, 0.32, 0.52)));
    for (const x of [1.62, 2.58]) list.push(box(x, x + 0.06, DECK - 0.02, DECK + 0.04, ...span(s, 0.86, 1.5)));
    for (const z of [0.86, 1.44]) list.push(box(1.62, 2.64, DECK - 0.02, DECK + 0.04, ...span(s, z, z + 0.06)));
  }
  list.push(across(0.13, 0.12, -4.42, 0.98, 0, 20), box(-4.12, -3.94, 2.12, 2.32, 0.12, 0.36));
  return list;
}

// Half an upright circle, from the roof forward and down to the floor of the turret.
const bend = (r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => {
  const a = from + ((to - from) * i) / n;
  return [GUN.x + Math.cos(a) * r, GUN.y + Math.sin(a) * r];
});

function turret() {
  const wide = (y) => 0.88 + ((ROOF - y) / (ROOF - 2.6)) * 0.64, front = bend(0.585, Math.PI / 2, -Math.PI / 2, 22);
  const list = [
    solid([
      ...both(0.88, [-3.42, ROOF]), ...both(1.52, [-3.98, 2.6]), ...both(1.44, [-3.9, 2.46]),
      ...front.flatMap(([x, y]) => both(Math.min(1.46, wide(y)), [x, y])),
    ]),
    // the shield round the guns
    solid([[0.655, -0.55, 0.72], [0.6, -0.64, 0.81]].flatMap(([r, a, b]) =>
      bend(r, 1.25, -1.2, 18).flatMap(([x, y]) => [[x, y, a], [x, y, b]]))),
    // on the roof: two hatches, a periscope for each, the fan and rings to lift it by
    upright(0.3, 0.07, -1.35, ROOF + 0.02, 0.45, 30), upright(0.27, 0.06, -1.5, ROOF + 0.015, -0.45, 30),
    upright(0.2, 0.08, -2.75, ROOF + 0.02, 0, 24, 0.16), box(-0.98, -0.78, ROOF, 3.7, 0.36, 0.54),
    box(-1.12, -0.92, ROOF, 3.69, -0.54, -0.36),
    // the port in the back
    along(0.1, 0.3, -3.78, 3.24, 0, 20, 0.17),
  ];
  for (const s of SIDES) {
    list.push(new THREE.TorusGeometry(0.065, 0.02, 8, 16).translate(-0.3, ROOF + 0.03, s * 0.62));
    list.push(new THREE.TorusGeometry(0.065, 0.02, 8, 16).translate(-3.25, ROOF + 0.03, s * 0.66));
  }
  for (const [y, z] of [[3.34, 0.18], [3.37, 0.5], [2.79, 0.16], [2.76, 0.44], [2.8, -0.4], [3.33, -0.4]]) {
    const a = Math.asin((y - GUN.y) / 0.655);
    const x = GUN.x + Math.cos(a) * 0.655, tip = [x + Math.cos(a) * 0.07, y + Math.sin(a) * 0.07, z];
    list.push(rod(0.06, [x - 0.05, y, z], tip, 14));
  }
  return list;
}

// Turned like on a lathe: [distance along the barrel, radius], from the bottom of the bore out and back.
function guns() {
  const tube = (y, z, r, n) => {
    const g = plain(lathe(r.map(([x, q]) => [q, x]).reverse(), n));
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, ...spot(p.getY(i), (uv.getX(i) - 0.5) * 1.2));
    return g.rotateZ(-Math.PI / 2).translate(0, y, z);
  };
  const { end } = GUN, k = SMALL + 0.72;
  return [
    tube(GUN.y, GUN.z, [
      [end - 0.6, 0], [end - 0.6, 0.066], [end - 0.02, 0.066], [end, 0.085], [end, 0.125], [end - 0.03, 0.14],
      [2.6, 0.165], [1.0, 0.185], [0.72, 0.2], [0.68, 0.25], [0.4, 0.31], [0.1, 0.33],
    ], 32),
    tube(GUN.y + 0.02, SMALL, [
      [k - 0.2, 0], [k - 0.2, 0.038], [k, 0.038], [k, 0.068], [0.72, 0.075], [0.7, 0.105], [0.35, 0.13],
    ], 20),
  ];
}

// --- what it drives on
const LOOP = [[3.72, 0.54, 0.34], [2.75, 0.415, 0.34], [-2.75, 0.415, 0.34], [-3.78, 0.54, 0.34]];

// Where every link lies: a belt pulled tight round the four circles of LOOP.
function belt(LINKS) {
  const line = [], out = [];
  for (let i = 0; i <= 720; i++) {
    const a = (i / 360) * Math.PI, c = Math.cos(a), s = Math.sin(a), reach = ([x, y, r]) => x * c + y * s + r;
    const [x, y, r] = LOOP.reduce((p, q) => (reach(q) > reach(p) ? q : p)); line.push([x + c * r, y + s * r]);
  }
  const far = [0]; for (let i = 1; i < line.length; i++) {
    far.push(far[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  }
  const step = far.at(-1) / LINKS;
  for (let k = 0, i = 1; k < LINKS; k++) {
    const d = (k + 0.5) * step; while (far[i] < d) i++;
    const t = (d - far[i - 1]) / (far[i] - far[i - 1]), [a, b] = [line[i - 1], line[i]];
    const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
    out.push([x, y, Math.atan2(b[1] - a[1], b[0] - a[0])]);
  }
  return { links: out, step };
}

function tracks(count) {
  const { links, step } = belt(count), list = [], h = step / 2;
  for (const s of SIDES) for (const [x, y, a] of links) {
    // before it is turned, a link lies along x with the ground above it at -y
    const link = [box(-h * 0.8, h * 0.8, -0.03, 0.03, -0.52, 0.52)], hidden = y > 0.8 && Math.abs(x) < 3.4;
    if (!hidden) {
      link.push(box(-h * 0.75, -h * 0.35, -0.075, -0.02, -0.52, 0.52), box(h * 0.3, h * 0.6, -0.06, -0.02, -0.5, 0.5));
      for (const z of [-0.4, -0.2, 0, 0.2, 0.4]) link.push(box(h * 0.6, h * 1.25, -0.035, 0.035, z - 0.06, z + 0.06));
      for (const z of [-0.09, 0.09]) link.push(box(-0.05, 0.05, 0.02, 0.13, z - 0.03, z + 0.03));
    }
    for (const g of link) list.push(g.rotateZ(a).translate(x, y, s * 1.23));
  }
  return list;
}

function running() {
  const list = [];
  for (const s of SIDES) {
    for (let i = 0; i < 8; i++) {
      const x = -2.7 + i * 0.765;
      list.push(across(0.29, 0.16, x, 0.41, s * 1.56, 24), across(0.12, 0.08, x, 0.41, s * 1.67, 14));
      list.push(across(0.29, 0.16, x + 0.3, 0.41, s * 0.92, 18));
    }
    for (const [x, y] of [LOOP[0], LOOP[3]]) {
      list.push(across(0.3, 0.14, x, y, s * 1.5, 28), across(0.3, 0.14, x, y, s * 0.96, 28));
      list.push(across(0.13, 0.9, x, y, s * 1.23, 16));
    }
  }
  return list;
}

// Holes and slats: thin dark plates that lie on the paint.
function black() {
  const list = [across(0.075, 0.13, -4.44, 0.98, 0, 14), along(0.055, 0.02, -3.94, 3.24, 0, 14)];
  list.push(along(0.065, 0.02, GUN.end - 0.06, GUN.y, GUN.z, 20));      // down the two barrels
  list.push(along(0.037, 0.02, SMALL + 0.68, GUN.y + 0.02, SMALL, 14));
  for (const s of SIDES) {
    list.push(across(0.1, 0.012, -4.12, 0.86, s * WIDE, 18));
    for (let i = 0; i < 7; i++) {
      const x = 1.72 + i * 0.125; list.push(box(x, x + 0.075, DECK - 0.01, DECK + 0.02, ...span(s, 0.92, 1.44)));
    }
    list.push(box(2.615, 2.63, 2.4, 2.45, ...span(s, 0.35, 0.49)));
  }
  list.push(box(-0.79, -0.77, 3.65, 3.685, 0.39, 0.51), box(-0.93, -0.91, 3.645, 3.68, -0.51, -0.39));
  return list;
}

// --- the paint
// The camouflage is one sheet, SHEET in metres, folded down over the edges of the roof.
const SHEET = [13.5, 8.4];
const spot = (u, v) => [u / SHEET[0] + 0.5, v / SHEET[1] + 0.5];

// Lay the sheet over a shape whose roof is at height top and ends at z = edge.
function unfold(shape, top, edge) {
  const g = plain(shape), p = g.attributes.position, uv = new Float32Array(p.count * 2);
  const [a, b, c, n] = [0, 0, 0, 0].map(() => new THREE.Vector3());
  for (let i = 0; i < p.count; i += 3) {
    [a, b, c].forEach((v, k) => v.fromBufferAttribute(p, i + k));
    n.copy(b).sub(a).cross(c.clone().sub(a)).normalize();
    const side = Math.abs(n.z) > 0.5, end = !side && Math.abs(n.x) > 0.02;
    [a, b, c].forEach((v, k) => {
      const down = top - v.y, x = end ? v.x + Math.sign(n.x) * down : v.x;
      uv.set(spot(x, side ? Math.sign(n.z) * (edge + down) : v.z), (i + k) * 2);
    });
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}

// Dark yellow, with bands of green and red-brown sprayed over it by hand.
function camouflage(size, worn = false) {
  const rnd = random(188), M = 96 * size;           // pixels to a metre
  return picture(SHEET[0] * M, SHEET[1] * M, (c, w, h) => {
    c.fillStyle = '#a3935b'; c.fillRect(0, 0, w, h); c.lineCap = c.lineJoin = 'round';
    const band = (color, x, y, long, wide) => {
      let a = Math.PI / 2 + rnd(-0.5, 0.5), turn = 0; const path = new Path2D(); path.moveTo(x * M, y * M);
      for (let i = 0; i < long / 0.12; i++) {
        turn = turn * 0.8 + rnd(-0.22, 0.22); a += turn + (Math.PI / 2 - a) * 0.08;
        x += Math.cos(a) * 0.12; y += Math.sin(a) * 0.12; path.lineTo(x * M, y * M);
      }
      c.strokeStyle = color; c.globalAlpha = 0.3;   // the spray fades out at the edges
      for (const k of [1.25, 1.12, 1, 0.9, 0.8, 0.7]) { c.lineWidth = wide * k * M; c.stroke(path); }
      c.globalAlpha = 1;
    };
    for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) {
      const x = (i + rnd(0.1, 0.9)) * (SHEET[0] / 32), y = (j + rnd(-0.4, 0.4)) * (SHEET[1] / 4);
      band(i % 2 ? '#3f4c2a' : '#4f2c22', x, y, rnd(1.2, 3), rnd(0.16, 0.36));
    }
    if (worn) wear(c, M, random(1944));
  });
}

// Years of use: blotches, streaks running down the sides, chipped edges, and mud thrown up from the tracks.
function wear(c, M, rnd) {
  const [W, D] = SHEET, spotAt = (u, v, r, color, alpha) => {
    c.globalAlpha = alpha; c.fillStyle = color; c.beginPath();
    c.ellipse((u + W / 2) * M, (v + D / 2) * M, r * M, r * M * rnd(0.4, 1), rnd(0, 3), 0, 7); c.fill();
  };
  for (let i = 0; i < 900; i++) {
    spotAt(rnd(-W / 2, W / 2), rnd(-D / 2, D / 2), rnd(0.05, 0.35), i % 3 ? '#2b2418' : '#d3c79c', rnd(0.015, 0.05));
  }
  for (let i = 0; i < 520; i++) {                  // down is away from the middle of the sheet
    const s = i % 2 ? 1 : -1, u = rnd(-5, 5), v = s * rnd(0.9, 3), l = rnd(0.15, 0.9), w = rnd(0.006, 0.03);
    const x = (u + W / 2) * M, y = (v + D / 2) * M, g = c.createLinearGradient(0, y, 0, y + s * l * M);
    g.addColorStop(0, i % 5 ? '#33271a' : '#6a3517'); g.addColorStop(1, 'rgba(60,40,20,0)');
    c.globalAlpha = rnd(0.12, 0.4); c.fillStyle = g; c.fillRect(x, Math.min(y, y + s * l * M), w * M, l * M);
  }
  for (let i = 0; i < 1500; i++) {                 // bare steel along the edges, and here and there
    const edge = i % 3, s = i % 2 ? 1 : -1, near = rnd(-1, 1) ** 3 * 0.12;
    const [u, v] = edge ? [rnd(-4.4, 4.4), s * ((edge > 1 ? EDGE : 0.88) + near)] : [rnd(-6, 6), rnd(-3.4, 3.4)];
    spotAt(u, v, rnd(0.004, 0.02), i % 4 ? '#3b332b' : '#6e4322', rnd(0.5, 0.95));
  }
  // mud: a film that thickens towards the ground, and splashes in it
  for (const k of [-1, 1]) {
    const at = (v) => (v * k + D / 2) * M, g = c.createLinearGradient(0, at(2.75), 0, at(3.65));
    g.addColorStop(0, 'rgba(92,76,54,0)'); g.addColorStop(0.55, 'rgba(92,76,54,.35)'); g.addColorStop(1, 'rgba(80,64,44,.8)');
    c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, Math.min(at(2.75), at(3.8)), W * M, 1.05 * M);
  }
  for (let i = 0; i < 9000; i++) {
    const low = rnd() ** 2, s = i % 2 ? 1 : -1, r = 0.004 + rnd() ** 4 * 0.05;
    spotAt(rnd(-6.5, 6.5), s * (3.75 - low * 1.2), r, i % 3 ? '#4c3d2a' : '#75644a', rnd(0.15, 0.5));
    if (i % 4 === 0) spotAt(s * (6.7 - low * 0.9), rnd(-2.2, 2.2), r, '#54442f', rnd(0.15, 0.5));
  }
  c.globalAlpha = 1;
}
