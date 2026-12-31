// The brass tap that can be put anywhere, and the see-through one that shows where it would go.
// Measured from a photograph. Numbers are millimetres: z along the barrel, y up to the handle.
// The frame: origin where the collar meets the wall, +Z out of it. The mouth is at y -30, z 97.
import * as THREE from 'three';
import { merge, lathe, plain, random, stretch, tinted } from './shapes.js';
import { floodify } from './shared.js';
import { AXIS } from './spigot-params.js';

const MM = 0.001, TURN = Math.PI * 2;
const STEM = 51, MOUTH = -30, BORE = 8.5;
const RISE = 0.0008;                       // the stem climbs this much in one turn
const TILE = 10;                           // the grain repeats after this many mm

// --- the cast body: barrel, belly and spout are one skin round a bent line, the bonnet's seat another.
// Both lie on the same rounded-together shape, so no seam shows where they meet.
// Rows of the line: [z, y, radius].
const LINE = [
  [4.6, 0, 14.9], [7, -0.1, 14.1], [11.5, 0, 13.2], [20, 0.1, 12.7], [33, 0.1, 12.7],
  [43, 0, 13.1], [50, -0.2, 13.7], [57, -0.1, 13.4], [63.5, 0.7, 12.3], [70, 0.7, 11.1],
  [77, -0.2, 10.3], [83, -2.2, 10.1], [89.2, -5.2, 10], [94, -11.2, 9.9], [96.5, -18.3, 10],
  [97, -25, 10], [97, MOUTH, 10.1],
];
const SEAT = { z: 51.3, r: 15.05, foot: 3.4, blend: 7.6 };

const curve = new THREE.CatmullRomCurve3(LINE.map(([z, y, r]) => new THREE.Vector3(r, y, z)));
const STEPS = 70;
let line = null;                           // the bent line in short pieces, made at the first tap

// How far a point is outside the body; negative inside.
function outside(x, y, z) {
  let a = 1e9;
  for (let i = 0; i < STEPS; i++) {
    const p = line[i], q = line[i + 1];
    const dy = q.y - p.y, dz = q.z - p.z;
    let t = ((y - p.y) * dy + (z - p.z) * dz) / (dy * dy + dz * dz);
    t = Math.min(1, Math.max(0, t));
    const r = p.x + (q.x - p.x) * t;
    a = Math.min(a, Math.hypot(x, y - p.y - dy * t, z - p.z - dz * t) - r);
  }
  const b = Math.hypot(x, Math.min(0, y - SEAT.foot), z - SEAT.z) - SEAT.r;
  const h = Math.max(SEAT.blend - Math.abs(a - b), 0) / SEAT.blend;
  return Math.min(a, b) - (h * h * SEAT.blend) / 4;
}
// From o along d to the skin, or to the limit when that is still inside.
function reach(o, d, limit) {
  const at = (s) => outside(o.x + d.x * s, o.y + d.y * s, o.z + d.z * s);
  let lo = 2, hi = limit;
  for (let s = 4; s < limit; s += 1) { if (at(s) > 0) { hi = s; break; } lo = s; }
  if (hi === limit && at(limit) <= 0) return limit;
  for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (at(m) > 0) hi = m; else lo = m; }
  return (lo + hi) / 2;
}
// Rings of points joined to a skin. rays: per ring (angle) -> { o, d, limit }, and v: its place in the grain.
function skin(rings, seg, around) {
  const pos = [], nor = [], uv = [], index = [], p = new THREE.Vector3(), n = new THREE.Vector3(), e = 0.05;
  for (const { ray, v } of rings) for (let j = 0; j <= seg; j++) {
    const { o, d, limit } = ray((j % seg) / seg * TURN);
    p.copy(o).addScaledVector(d, reach(o, d, limit)); pos.push(p.x, p.y, p.z);
    const { x, y, z } = p;
    n.set(
      outside(x + e, y, z) - outside(x - e, y, z),
      outside(x, y + e, z) - outside(x, y - e, z),
      outside(x, y, z + e) - outside(x, y, z - e),
    ).normalize();
    nor.push(n.x, n.y, n.z); uv.push(j / seg * around, v / TILE);
  }
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * (seg + 1) + j, b = a + seg + 1;
    index.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry(); g.setIndex(index);
  for (const [k, list, size] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]])
    g.setAttribute(k, new THREE.Float32BufferAttribute(list, size));
  return g;
}
function barrel(lite) {
  const n = lite ? 14 : 24, rings = [], c = new THREE.Vector3(), t = new THREE.Vector3();
  let v = 0, last = null;
  for (let i = 0; i <= n; i++) {
    curve.getPoint(i / n, c); curve.getTangent(i / n, t);
    const o = new THREE.Vector3(0, c.y, c.z), r = c.x;
    const [ty, tz] = i === n ? [-1, 0] : i ? [t.y, t.z] : [0, 1];
    const l = Math.hypot(ty, tz);
    if (last) v += o.distanceTo(last); last = o;
    rings.push({ v, ray: (a) => ({
      o, limit: r + 4.5,
      d: new THREE.Vector3(-Math.sin(a), (Math.cos(a) * tz) / l, (-Math.cos(a) * ty) / l),
    }) });
  }
  return skin(rings, lite ? 12 : 18, 8);
}
function seat(lite) {
  const from = 20.5, rows = lite ? [24.5, 19, 16, 13, 8] : [24.5, 19.5, 17, 15, 12.5, 9, 4];
  const rings = rows.map((y, i) => {
    const o = new THREE.Vector3(0, i ? from : y, STEM), fall = (y - o.y) / SEAT.r, l = Math.hypot(1, fall);
    return { v: 24.5 - y, ray: (a) => ({
      o, limit: 21 * l, d: new THREE.Vector3(Math.sin(a) / l, fall / l, Math.cos(a) / l),
    }) };
  });
  return skin(rings.reverse(), lite ? 14 : 22, 10);
}

// --- turned and milled parts
// Turned on the lathe, from rows of [radius, height]. Every row of rows is smooth; between them is an edge.
const turned = (seg, ...rows) => rows.map((row) => {
  const length = row.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - row[i][0], p[1] - row[i][1]), 0);
  return whole(stretch(lathe(row, seg), Math.round(TURN * Math.max(row[0][0], 4) / TILE), length / TILE));
});
// Without the triangles that have no size, at the middle of a disc.
function whole(shape) {
  const g = plain(shape), p = g.attributes.position, keep = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    if (b.sub(a).cross(c.sub(a)).length() > 1e-6) keep.push(i, i + 1, i + 2);
  }
  const out = new THREE.BufferGeometry();
  for (const [k, q] of Object.entries(g.attributes)) {
    const list = keep.flatMap((i) => Array.from({ length: q.itemSize }, (_, j) => q.getComponent(i, j)));
    out.setAttribute(k, new THREE.Float32BufferAttribute(list, q.itemSize));
  }
  return out;
}
const along = (list) => list.map((g) => g.rotateX(Math.PI / 2));
const pour = (list) => list.map((g) => g.translate(0, 0, 97));
const upon = (list) => list.map((g) => g.translate(0, 0, STEM));
// A six-sided nut from y0 to y1 with its upper corners turned off. a: which way a corner points.
function nut(r, y0, y1, a) {
  const c = r * 0.09, up = (g, y) => g.translate(0, y, 0);
  const side = (top, h) => stretch(new THREE.CylinderGeometry(top, r, h, 6, 1, true, a), r * 6 / TILE, h / TILE);
  const lid = (R, at) => stretch(new THREE.CircleGeometry(R, 6, at), R * 2 / TILE);
  return [
    up(side(r, y1 - y0 - c), (y0 + y1 - c) / 2), up(side(r * 0.88, c), y1 - c / 2),
    up(lid(r * 0.88, a - Math.PI / 2).rotateX(-Math.PI / 2), y1),
    up(lid(r, Math.PI / 2 - a).rotateX(Math.PI / 2), y0),
  ].map((g) => { const f = plain(g); f.computeVertexNormals(); return f; });
}

// --- the tap in its three pieces, as rows of [tint, shapes]
const DARK = '#17120b';
function cast(lite) {
  const n = lite ? 12 : 18, m = lite ? 14 : 20;
  return [
    ['#d2c6b4', barrel(lite), seat(lite)],
    ['#e6dcc9', ...upon(turned(m,
      [[15, 24], [16.7, 24], [17.6, 25.1], [17.3, 26.8], [15.8, 28.5], [12.5, 28.9]]))],
    ['#cfc3ae', ...upon(nut(13.55, 28.8, 36.2, 0.31))],
    ['#d8ccb8', ...upon(turned(m, [[9.85, 36], [9.85, 48.9]], [[9.85, 48.9], [9.4, 49.5]], [[9.4, 49.5], [6, 49.5]]))],
    ['#f2e6d0', ...pour(turned(n, [[BORE + 0.4, MOUTH], [10.1, MOUTH]]))],
    [DARK, ...pour(turned(n, [[0, -17], [BORE, -17]], [[BORE, -17], [BORE, MOUTH + 0.4], [BORE + 0.4, MOUTH]]))],
  ];
}
function machined(lite) {
  const n = lite ? 10 : 12, m = lite ? 14 : 22, crests = lite ? 4 : 6, pitch = 15.4 / crests;
  const thread = [[[7.9, -18], [11.6, -18]]];
  for (let i = 0; i < crests; i++) {
    const z = -18 + i * pitch;
    thread.push([[11.6, z], [12.9, z + pitch / 2]], [[12.9, z + pitch / 2], [11.6, z + pitch]]);
  }
  thread.push([[11.6, -2.6], [12.2, 0]]);
  return [
    ['#ffe4cc', ...along(turned(n, ...thread))],
    [DARK, ...along(turned(n, [[0, -10], [7.9, -10]], [[7.9, -10], [7.9, -18]]))],
    ['#ffffff', ...along(turned(m, [[12, 0], [15, 0]], [[15, 0], [15.4, 0.5], [15.4, 4.7]], [[15.4, 4.7], [13, 5.1]]))],
    ['#ffe9c8', ...upon(turned(n, [[7.9, 49.4], [7.3, 50.2], [7.3, 52.3]]))],
    ['#cfc3ac', ...upon(nut(9.15, 52, 55.6, 0.24))],
  ];
}
// The T: one arm from the hub to its beaded end, then the other. Rows of [radius, distance from the middle].
const ARM = [[5.9, 7.1], [5.2, 8.4], [3.9, 11.4], [3.45, 14.6], [4.1, 18.5], [5.8, 21.4]];
const BEAD = [[5.8, 21.4], [6.8, 22.4], [6.9, 24], [6.2, 25.6], [4.6, 26.4], [0, 26.5]];
const HUB = 73.8;
function handle(lite) {
  const n = lite ? 10 : 14, thin = (row) => (lite ? row.filter((_, i) => i % 2 === 0 || i === row.length - 1) : row);
  const arm = [thin(ARM), thin(BEAD)];
  const other = arm.map((row) => row.map(([r, z]) => [r, -z]).reverse());
  const hub = [[[5.9, -7.2], [6.9, -7.2]], [[6.9, -7.2], [7.2, -6.8]], [[7.2, -6.8], [7.2, 6.8]],
    [[7.2, 6.8], [6.9, 7.2]], [[6.9, 7.2], [5.9, 7.2]]];
  return [
    ['#ffffff', ...along(turned(n, ...other, ...arm)).map((g) => g.translate(0, HUB, 0))],
    ['#fff3de', ...along(turned(n, ...hub)).map((g) => g.translate(0, HUB, 0))],
    ['#ddd0b8', ...turned(n, [[4.7, 50], [4.7, 68.5]])],
  ];
}

// --- the pipe it sits on where there is no wall: a bend behind the collar, the pipe, and a plate it stands on.
// The bend and the pipe are made hanging down from the tap; the plate lies flat, its middle at 0.
const TUBE = 13.4, BACK = AXIS / MM, BEND = 24;
function elbow(lite) {
  const n = lite ? 12 : 18, face = [[TUBE, 0], [16.6, 0]], side = [[16.6, 0], [17.6, 1], [17.6, 9], [16.6, 10]];
  const ring = () => turned(n, face, side, [[16.6, 10], [14, 10]]);
  const arc = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => {
    const a = i / 8 * Math.PI / 2;
    return new THREE.Vector3(0, -BEND + Math.sin(a) * BEND, -BACK + BEND - Math.cos(a) * BEND);
  }));
  return [
    ['#d2c6b4', stretch(new THREE.TubeGeometry(arc, lite ? 8 : 14, 14.6, n), 4, 9)],
    ['#e0d4bf', ...ring().map((g) => g.translate(0, -BEND - 9, -BACK))],
    ['#e0d4bf', ...along(ring()).map((g) => g.translate(0, 0, -10.2))],
  ];
}
function plate(lite) {
  const n = lite ? 16 : 28, bolts = [0, 1, 2, 3].flatMap((k) => nut(4.6, 3.5, 8, 0.3)
    .map((g) => g.translate(27, 0, 0).rotateY(k * TURN / 4 + TURN / 8)));
  return [
    ['#cfc3ae', ...turned(n, [[36, 0], [36, 3.5]], [[36, 3.5], [35, 4.6]], [[35, 4.6], [20, 4.6]],
      [[20, 4.6], [17.5, 7], [17, 13]], [[17, 13], [TUBE, 13.6]])],
    ['#ffffff', ...bolts],
  ];
}
// One metre of it, to be stretched.
const tube = (lite) => [['#ffffff', new THREE.CylinderGeometry(TUBE, TUBE, 1000, lite ? 12 : 20, 1, true).translate(0, -500, 0)]];

// --- grain of sand-cast brass: a tile of bumps and one of light and dark specks, the same every time
function grain() {
  const N = 128, rnd = random(4711), at = (x, y) => ((y + N) % N) * N + ((x + N) % N);
  let h = Float32Array.from({ length: N * N }, () => rnd());
  const soft = (a) => a.map((_, i) => {
    const x = i % N, y = (i - x) / N; let s = 0;
    for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) s += a[at(x + u, y + v)];
    return s / 9;
  });
  const fine = soft(h), wide = soft(soft(soft(soft(fine))));
  h = fine.map((f, i) => (f - 0.5) + (wide[i] - 0.5) * 1.5);
  const bumps = new Uint8Array(N * N * 4), specks = new Uint8Array(N * N * 4), n = new THREE.Vector3();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = at(x, y);
    n.set(h[at(x - 1, y)] - h[at(x + 1, y)], h[at(x, y - 1)] - h[at(x, y + 1)], 1).normalize();
    for (let k = 0; k < 3; k++) bumps[i * 4 + k] = Math.round((n.getComponent(k) * 0.5 + 0.5) * 255);
    const c = Math.min(255, Math.max(0, Math.round(212 + h[i] * 170)));
    specks.set([c, c, c, 255], i * 4); bumps[i * 4 + 3] = 255;
  }
  const tile = (data, space) => {
    const t = new THREE.DataTexture(data, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = space; t.needsUpdate = true; return t;
  };
  return { map: tile(specks, THREE.SRGBColorSpace), normalMap: tile(bumps, THREE.NoColorSpace) };
}

// --- made at the first tap and shared by all of them
const shapes = {}, taps = {};
let looks = null;
const materials = () => (looks ??= [
  { color: 0xc3a873, metalness: 0.9, roughness: 0.5, normalScale: new THREE.Vector2(0.6, 0.6), ...grain() },
  { color: 0xdcbb7c, metalness: 1, roughness: 0.27 },
  { color: 0xe8c074, metalness: 1, roughness: 0.15 },
  { color: 0xc77b50, metalness: 1, roughness: 0.32 },
].map((o) => floodify(new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), { porous: 0 })));
// The three geometries in metres: cast, machined, handle. The handle turns about its own upright axis.
function pieces(lite) {
  line ??= Array.from({ length: STEPS + 1 }, (_, i) => curve.getPoint(i / STEPS));
  return (shapes[lite] ??= [cast, machined, handle].map((make) =>
    merge(tinted(make(lite)), undefined, new THREE.Group()).geometry.scale(MM, MM, MM)));
}

const TILT = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), stands = {};
// Puts the bend, plate and pipe into a group. It returns what fits them to a pipe of spigots.js, or hides them.
function addStand(group, lite, mats, order = 0) {
  const list = (stands[lite] ??= [elbow, plate, tube].map((make) =>
    merge(tinted(make(lite)), undefined, new THREE.Group()).geometry.scale(MM, MM, MM)));
  const all = new THREE.Group(), [, foot, pipe] = list.map((geometry, i) => {
    const m = new THREE.Mesh(geometry, mats[i]); m.castShadow = m.receiveShadow = true; m.renderOrder = order;
    all.add(m); return m;
  });
  all.visible = false; group.add(all);
  return (p, scale) => {
    all.visible = !!p; if (!p) return;
    const long = p.length / scale, side = p.hang ? -1 : 1;
    all.rotation.z = p.hang ? Math.PI : 0;        // from a ceiling the same thing upside down
    TILT.set(p.foot.x * side, p.foot.y * side, p.foot.z);
    // On a slope the pipe goes on until all of its end is in the ground.
    const deep = TUBE * MM * Math.hypot(TILT.x, TILT.z) / TILT.y;
    foot.position.set(0, -long, -AXIS); foot.quaternion.setFromUnitVectors(UP, TILT);
    pipe.position.set(0, -BEND * MM, -AXIS); pipe.scale.y = long - BEND * MM + deep;
  };
}

export function makeSpigot(lite = false) {
  lite = !!lite;
  if (!taps[lite]) {
    const g = taps[lite] = new THREE.Group(), mats = materials();
    pieces(lite).forEach((geometry, i) => {
      const m = new THREE.Mesh(geometry, mats[i]); m.castShadow = m.receiveShadow = true; g.add(m);
    });
    g.children[2].position.z = STEM * MM;
  }
  const group = taps[lite].clone(), top = group.children[2];
  // open: 0 to 1. turns: of the handle from shut to fully open.
  const set = (open, turns = 1.5) => {
    top.rotation.y = open * turns * TURN; top.position.y = open * turns * RISE;
  };
  const cast = looks[0];
  return { group, set, stand: addStand(group, lite, [cast, cast, looks[3]]) };
}

// The ghost fills in its depth first, so only its nearest side shows and not the parts behind.
export function makeGhost(lite = false) {
  const group = new THREE.Group(), list = pieces(!!lite);
  const hide = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true });
  const look = new THREE.MeshStandardMaterial({
    transparent: true, opacity: 0.6, roughness: 0.45, metalness: 0, depthWrite: false,
  });
  const stands = [[1, hide], [2, look]].map(([order, mat]) => addStand(group, !!lite, [mat, mat, mat], order));
  for (const [order, mat] of [[1, hide], [2, look]]) list.forEach((geometry, i) => {
    const m = new THREE.Mesh(geometry, mat); m.renderOrder = order;
    if (i === 2) m.position.z = STEM * MM; group.add(m);
  });
  const set = (ok) => {
    look.color.set(ok ? 0x22b463 : 0xd22a1e); look.emissive.set(ok ? 0x0a3a1e : 0x4a0c08);
  };
  const stand = (pipe, scale) => { for (const fit of stands) fit(pipe, scale); };
  set(true); return { group, set, stand };
}
