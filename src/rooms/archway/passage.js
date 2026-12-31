// What makes the passage real: letter boxes, a cabinet and cables, the gas pipe, a notice board, lamps,
// stencils and graffiti. The gate shares the weathered steel from here.
import * as THREE from 'three';
import { merge, tinted, random } from '../../shapes.js';
import { picture, write, along, upright, rod, bead } from '../../toys.js';
import { PASSAGE as A } from './layout.js';

const slab = (a, b, c, d, e, f) => new THREE.BoxGeometry(b - a, d - c, f - e).translate((a + b) / 2, (c + d) / 2, (e + f) / 2);
const flat = (k) => new THREE.Vector2(k, k);
export const paintOf = { gate: 0x4d6a55, post: 0x2c2f31, box: 0x6a747c, cab: 0x8d9296, gas: 0xd9a013, lamp: 0x26282a, board: 0x5a4332 };

// Faded paint worn to rust, vertex by vertex: blotches of chance, more of it near the wet foot.
const hash = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
const smooth = (t) => t * t * (3 - 2 * t);
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = smooth(x - i), v = smooth(y - j), w = smooth(z - k);
  const lerp = (a, b, t) => a + (b - a) * t, m = (a, b) => lerp(hash(i, j + a, k + b), hash(i + 1, j + a, k + b), u);
  return lerp(lerp(m(0, 0), m(1, 0), v), lerp(m(0, 1), m(1, 1), v), w);
}
export function dye(list, paint) {
  const c = new THREE.Color(), a = new THREE.Color(paint), rust = new THREE.Color(0x6e4328), o = new THREE.Color();
  for (const g of list) {
    const p = g.attributes.position, n = p.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const m = noise(x * 11 + 9, y * 11, z * 11), f = noise(x * 23, y * 23 + 3, z * 23), low = y < 0.5 ? (0.5 - y) * 0.9 : 0;
      if (m * 0.7 + f * 0.3 + low > 0.74) o.copy(rust).multiplyScalar(0.7 + 0.6 * f); else o.copy(a).multiplyScalar(0.84 + 0.3 * f);
      c.setRGB(o.r, o.g, o.b); c.toArray(col, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  return list;
}
// One steel for the room: the relief of the rust scan, the colour of every vertex, wet like iron.
export const iron = (K) => K.surf('rusty_metal_04', { map: null, vertexColors: true, metalness: 0.25, normalScale: flat(0.35) }, { porous: 0.15, grime: 0.15 });

export async function addPassageThings(scene, K) {
  const steel = await iron(K), zs = A.z, zn = -A.z, rnd = random(41), R = {};
  const L = (k) => (R[k] ??= []), D = [];
  const box = (k, x0, x1, y0, y1, z0, z1, l) => (l ?? L(k)).push(slab(x0, x1, y0, y1, z0, z1));
  const paper = (w, h, map, o = {}) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), K.std({ map, roughness: 0.85, ...o }, { porous: o.alphaTest ? 0.6 : 0.05 }));
  const onWall = (m, x, y, z, turn = 0) => { m.position.set(x, y, z); m.rotation.y = turn; m.receiveShadow = true; scene.add(m); return m; };

  // --- ten letter boxes in two rows on the south wall, two doors bent open
  const BX = 1.95, BY = 1.05, CW = 0.32, CH = 0.4;
  box('box', BX - 0.02, BX + 5 * CW + 0.02, BY - 0.02, BY + 2 * CH + 0.02, 1.85, zs);
  for (let i = 0; i < 10; i++) {
    const x0 = BX + (i % 5) * CW, y0 = BY + ((i / 5) | 0) * CH, x1 = x0 + CW - 0.01, y1 = y0 + CH - 0.01, open = i === 6 ? 0.8 : i === 3 ? 0.4 : 0;
    box('box', x0, x1, y0, y1, 1.815, 1.85);
    box('dark', x0 + 0.045, x1 - 0.045, y1 - 0.095, y1 - 0.07, 1.804, 1.808, D);      // the slot
    if (open) {
      box('dark', x0 + 0.01, x1 - 0.01, y0 + 0.01, y1 - 0.01, 1.812, 1.815, D);       // the dark inside
      L('box').push(slab(0, CW - 0.03, 0, CH - 0.03, 0, 0.01).rotateY(open).rotateZ(i === 6 ? -0.12 : 0.3).translate(x0 + 0.012, y0 + 0.012, 1.816));
    } else {
      box('box', x0 + 0.01, x1 - 0.01, y0 + 0.01, y1 - 0.01, 1.805, 1.815);
      L('box').push(bead(0.008, x0 + 0.06, y0 + CH / 2, 1.8, [1, 1, 1], 6));
    }
  }
  const nums = picture(1024, 512, (g) => {
    g.font = 'bold 30px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 10; i++) {                                                     // the plane faces -z, so the canvas runs the other way
      const u = (2.75 - (BX + (i % 5) * CW + 0.09) + 0.8) / 1.6 * 1024, v = (1.85 - (BY + ((i / 5) | 0) * CH + CH - 0.135)) / 0.8 * 512;
      g.fillStyle = '#e9e4d6'; g.fillRect(u - 26, v - 19, 52, 38); g.fillStyle = '#1c1c1c'; g.fillText(String(i + 1), u, v + 1);
    }
  });
  onWall(paper(1.6, 0.8, nums, { roughness: 0.5, transparent: true, alphaTest: 0.5 }), 2.75, 1.45, 1.8032, Math.PI);

  // --- the electrical cabinet, with cables up the wall and along below the vault to the lamps
  box('cab', 4.05, 4.8, 1.0, 2.05, 1.81, zs); box('cab', 4.07, 4.78, 1.02, 2.03, 1.798, 1.81);
  box('dark', 4.41, 4.425, 1.03, 2.02, 1.795, 1.8, D);                 // the seam between the two doors
  box('yellow', 4.09, 4.24, 1.84, 1.94, 1.792, 1.798);
  for (const y of [1.2, 1.85]) L('cab').push(upright(0.012, 0.08, 4.78, y, 1.804, 8));
  L('cab').push(along(0.01, 0.06, 4.11, 1.5, 1.79, 8));
  const cable = (pts) => D.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 40, 0.008, 6));
  for (const dx of [0, 0.03]) cable([[4.6 + dx, 2.05, 1.885], [4.6 + dx, 2.5, 1.885], [4.6 + dx, 2.95, 1.88], [3.1 + dx, 2.95, 1.88]]);
  cable([[3.1, 2.95, 1.88], ...[0.1, 0.5, 0.9, 1.25, 1.5].map((t) => [3.1, 3.04 + Math.sin(t) * 0.94, Math.cos(t) * 1.88]), [3.1, 3.96, 0.1]]);
  for (let x = 3.1; x < 5.8; x += 0.9) L('lamp').push(slab(x + 0.45 - 0.012, x + 0.45 + 0.012, 3.975, 3.995, -0.03, 0.03));
  cable([[3.1, 3.975, 0.08], [4.45, 3.978, 0.05], [5.8, 3.975, 0.08]]);

  // --- the gas pipe along the north wall at 2.9 m, rising into the vault
  L('gas').push(along(0.028, 3.5, 3.35, 2.9, zn + 0.06), bead(0.028, 5.1, 2.9, zn + 0.06, [1, 1, 1], 10), upright(0.028, 0.42, 5.1, 3.1, zn + 0.06, 12));
  for (let x = 1.8; x < 5.1; x += 0.82) box('gas', x - 0.015, x + 0.015, 2.86, 2.94, zn, zn + 0.09);

  // --- the notice board on the north wall, with torn paper
  box('board', 1.98, 3.52, 1.23, 2.17, zn, zn + 0.06);
  const notices = picture(1024, 640, (g) => {
    g.fillStyle = '#9a8462'; g.fillRect(0, 0, 1024, 640);
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(40,30,10,${0.04 + 0.05 * ((i * 0.618) % 1)})`; g.fillRect(rnd(0, 1024), rnd(0, 640), rnd(6, 60), rnd(3, 9)); }
    const sheet = (x, y, w, h, turn, color, lines) => {
      g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = color; g.beginPath(); g.moveTo(0, 0);
      for (let i = 0; i <= 10; i++) g.lineTo((w * i) / 10, rnd(-4, 4));                 // torn edges
      for (let i = 1; i <= 8; i++) g.lineTo(w + rnd(-4, 4), (h * i) / 8); g.lineTo(w * 0.7, h);
      for (let i = 1; i <= 4; i++) g.lineTo(w * (0.7 - (0.7 * i) / 4), h - rnd(0, 5)); g.lineTo(0, h); g.closePath(); g.fill();
      g.fillStyle = '#2b2620'; g.textAlign = 'left'; const n = lines.filter((l) => l).length;
      if (lines[0]) { g.font = 'bold 20px Georgia, serif'; g.fillText(lines[0], 12, 34); }
      g.font = '15px Georgia, serif'; for (let i = 1; i < lines.length; i++) if (lines[i]) g.fillText(lines[i], 12, 34 + i * 22);
      g.strokeStyle = 'rgba(60,60,60,.35)'; g.lineWidth = 1.5;
      for (let y = 40 + n * 22; y < h - 14; y += 14) { g.beginPath(); g.moveTo(12, y); g.lineTo(w - 12 - rnd(0, 50), y); g.stroke(); }
      g.restore();
    };
    sheet(60, 50, 180, 240, -0.04, '#f3eedd', ['WATER OFF', 'on Tuesday', '9 to 14', 'the office']);
    sheet(300, 40, 190, 150, 0.05, '#f7e9a0', ['LOST CAT', 'grey, green eyes', 'reward', 'ask at no. 12']);
    sheet(560, 70, 200, 230, -0.07, '#efe9d8', ['ROOM TO LET', 'quiet, sunny', 'furniture partly', 'apply in person']);
    sheet(820, 40, 160, 180, 0.03, '#dfe7ee', ['PIANO LESSONS', 'children and adults', 'mornings']);
    sheet(80, 330, 170, 230, 0.06, '#f3eedd', ['SELLING', 'FIREWOOD', 'dry birch', 'by the sack']);
    sheet(300, 300, 190, 220, -0.03, '#f3eedd', ['NOTICE', 'no ball games', 'in the yard', 'please']);
    sheet(540, 340, 200, 200, 0.04, '#f7e9a0', ['PLUMBER', 'cheap and quick', 'no job too small']);
    sheet(790, 340, 180, 200, -0.05, '#f3eedd', ['', '', '', '']);
    sheet(950, 430, 60, 100, 0.1, '#f3eedd', ['']);                                    // a torn rest
  });
  onWall(paper(1.46, 0.86, notices), 2.75, 1.7, zn + 0.062);

  // --- two caged bulkhead lamps on the crown of the vault
  const G = [];
  for (const x of [3.1, 5.8]) {
    box('lamp', x - 0.1, x + 0.1, 3.97, 3.995, -0.1, 0.1);
    L('lamp').push(upright(0.012, 0.1, x, 3.93, 0, 8), new THREE.CylinderGeometry(0.03, 0.13, 0.07, 14).translate(x, 3.9, 0));
    for (const [r, y] of [[0.13, 3.88], [0.085, 3.76]]) L('lamp').push(new THREE.TorusGeometry(r, 0.006, 6, 20).rotateX(Math.PI / 2).translate(x, y, 0));
    for (let i = 0; i < 6; i++) {                                                 // the bars of the cage
      const a = (i / 6) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      L('lamp').push(rod(0.004, [x + c * 0.13, 3.88, s * 0.13], [x + c * 0.085, 3.76, s * 0.085], 5));
    }
    G.push(bead(0.065, x, 3.825, 0, [1, 1.1, 1], 12));
  }

  // --- a faded stencil near the gate, graffiti, the number of the house
  const stencil = picture(512, 192, (g) => {
    g.fillStyle = 'rgba(235,232,222,.85)'; g.font = 'bold 92px Impact, Arial Narrow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('NO PARKING', 256, 96); g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(0,0,0,${rnd(0.3, 0.9)})`; g.fillRect(rnd(0, 512), rnd(0, 192), rnd(1, 5), rnd(1, 5)); }
  });
  // thin spray paint, half washed off
  const tags = picture(1024, 256, (g) => {
    g.lineCap = g.lineJoin = 'round'; g.lineWidth = 11; g.strokeStyle = 'rgba(28,38,66,.72)';
    const line = (...p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    line([60, 60], [50, 190]); line([150, 50], [56, 128], [165, 196]);
    line([200, 195], [215, 62], [290, 80], [280, 118], [212, 128], [300, 200]);
    g.beginPath(); g.ellipse(385, 126, 48, 66, 0.2, 0, 6.3); g.stroke();
    g.beginPath(); g.moveTo(40, 226); g.bezierCurveTo(200, 196, 330, 236, 520, 205); g.stroke();
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(0,0,0,${rnd(0.2, 0.7)})`; g.fillRect(rnd(0, 1024), rnd(0, 256), rnd(1, 6), rnd(1, 6)); }
  });
  onWall(paper(0.9, 0.34, stencil, { transparent: true, alphaTest: 0.1 }), 6.45, 2.0, zs - 0.004, Math.PI);
  onWall(paper(2.0, 0.5, tags, { transparent: true, alphaTest: 0.1 }), 2.9, 0.95, zn + 0.004);
  const plate = picture(256, 256, (g) => {
    g.fillStyle = '#ece7da'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#1f3a7a'; g.lineWidth = 10; g.strokeRect(12, 12, 232, 232);
    write(g, '12', 128, 140, 150, '#1f3a7a', 'Georgia, serif');
  });
  onWall(paper(0.26, 0.26, plate, { roughness: 0.4 }), 7.195, 3.62, 1.0, -Math.PI / 2);

  // --- all the painted steel in one mesh, each part with its own colour
  const parts = Object.keys(R).flatMap((k) => dye(R[k], paintOf[k]));
  merge([...parts, ...tinted([[0x101212, D]])], steel, scene);
  const glow = merge(G, K.std({ color: 0xfff1d6, emissive: 0xffb866, emissiveIntensity: 1.4, roughness: 0.4 }, { porous: 0 }), scene);
  glow.castShadow = false; glow.name = 'bulkhead glass';
}
