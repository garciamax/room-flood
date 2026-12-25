import * as THREE from 'three';
import { DOOR, ROOM, TRAIN, WINDOW } from '../../config.js';
import { makeKit } from '../../kit.js';
import { merge, painted, random, terry } from '../../shapes.js';
import { block, rod } from '../../lean.js';
import { cut, picture } from '../../toys.js';
import { addTrack } from '../../track.js';
import { INK, addBin, addCounter, addShelves, addTables, sign } from './fittings.js';
import { addLeak, addPond } from './pond.js';
import { AWNING, RAIL, TABLE } from './layout.js';

const flat = (k) => new THREE.Vector2(k, k);
const FRIEZE = 2.62;                               // teal above this height, cream below

export async function build(scene, renderer) {
  const K = await makeKit(scene, renderer), { std, surf, box, put, prop } = K, { conc } = K.mats;
  const [cream, teal, ceil, birch, felt, grass] = await Promise.all([
    surf('painted_plaster_wall', { color: new THREE.Color(1.75, 1.72, 1.6), normalScale: flat(0.3) }, { porous: 0.5 }),
    surf('painted_plaster_wall', { color: 0x3c8a8c, normalScale: flat(0.35) }, { porous: 0.5 }),
    surf('painted_plaster_wall', { color: 0xffffff, normalScale: flat(0.25) }),
    surf('plywood', { color: new THREE.Color(1.75, 1.72, 1.62), roughness: 0.6 }, { porous: 0.3 }),
    terry(K, 0xb23327), terry(K, 0x6fa24e),
  ]);
  const floor = std({ map: tiles(K.LITE ? 512 : 1024), roughness: 0.32 }, { porous: 0.08 });

  // --- shell
  const { x0, x1, z0, z1, h } = ROOM, T = 0.24, w = WINDOW, d = DOOR;
  box(x0 - T, d.end + T, -T, 0, z0 - T, z1 + T, floor, 1 / 2.4);
  box(x0 - T, x1 + T, h, h + T, z0 - T, z1 + T, ceil, 0.5);
  const wall = (a, b, c, e, lo = 0, hi = h) => {
    if (lo < FRIEZE) box(a, b, lo, Math.min(FRIEZE, hi), c, e, cream, 0.5);
    if (hi > FRIEZE) box(a, b, Math.max(FRIEZE, lo), hi, c, e, teal, 0.5);
  };
  wall(x0 - T, x0, z0 - T, z1 + T); wall(x0, x1 + T, z1, z1 + T);
  wall(x0, w.x0, z0 - T, z0); wall(w.x1, x1 + T, z0 - T, z0); wall(w.x0, w.x1, z0 - T, z0, 0, w.y0); wall(w.x0, w.x1, z0 - T, z0, w.y1);
  wall(x1, x1 + 0.12, z0, d.z0); wall(x1, x1 + 0.12, d.z1, z1); wall(x1, x1 + 0.12, d.z0, d.z1, d.y1);
  // the passage behind the door
  const px = x1 + 0.12;
  box(px, d.end + T, 0, h, d.z0 - T, d.z0, conc); box(px, d.end + T, 0, h, d.z1, d.z1 + T, conc);
  box(d.end, d.end + T, 0, h, d.z0, d.z1, conc); box(px, d.end, d.y1, d.y1 + T, d.z0, d.z1, conc);

  // a red rail where the colours meet, and skirting boards
  const red = [], pale = [], run = (axis, a, b, at, s, y0, y1, t, list) => {
    const p = Math.min(at, at + s * t), q = Math.max(at, at + s * t);
    list.push(axis === 'x' ? block(a, b, y0, y1, p, q, 0.004) : block(p, q, y0, y1, a, b, 0.004));
  };
  for (const [y0, y1, t, list] of [[FRIEZE - 0.03, FRIEZE + 0.03, 0.022, red], [h - 0.07, h, 0.05, pale]]) {
    run('x', x0, x1, z1, -1, y0, y1, t, list); run('z', z0, z1, x0, 1, y0, y1, t, list); run('z', z0, z1, x1, -1, y0, y1, t, list);
    if (list === pale) run('x', x0, x1, z0, 1, y0, y1, t, list); else for (const [a, b] of [[x0, w.x0 - 0.07], [w.x1 + 0.07, x1]]) run('x', a, b, z0, 1, y0, y1, t, list);
  }
  run('x', x0, x1, z0, 1, 0, 0.1, 0.018, red); run('x', x0, x1, z1, -1, 0, 0.1, 0.018, red); run('z', z0, z1, x0, 1, 0, 0.1, 0.018, red);
  run('z', z0, d.z0 - 0.09, x1, -1, 0, 0.1, 0.018, red); run('z', d.z1 + 0.09, z1, x1, -1, 0, 0.1, 0.018, red);
  scene.add(painted(K, [[INK.red, red], ['#fbf6ea', pale]], { roughness: 0.4 }, { porous: 0.15 }));

  addShelves(scene, K, { birch }); addTables(scene, K, { birch, felt, grass }); addTrack(scene, K, TRAIN, RAIL, TABLE[4]);
  addCounter(scene, K, { birch }, h); addBin(scene, K); addPond(scene, K);
  const wheel = addLeak(scene, K, h), door = addShopDoor(scene, K);

  // --- signs
  const hang = (m, x, y, z, turn) => { m.position.set(x, y, z); m.rotation.y = turn; scene.add(m); };
  hang(sign(K, 'PAY HERE', 0.9, 0.24, { paper: INK.red, ink: [INK.cream], edge: INK.cream }), AWNING.x[0] - 0.02, 2.95, (AWNING.z[0] + AWNING.z[1]) / 2, -Math.PI / 2);
  hang(sign(K, 'PLEASE TRY THE TOYS', 1.25, 0.2, { paper: INK.teal, ink: [INK.cream], edge: INK.yellow }), x1 - 0.012, 1.95, 0.4, -Math.PI / 2);

  // --- shop window, light
  K.addWindow(); lettering(scene); const grate = K.addDrain(), { sun, sky } = K.addDaylight();
  const lamps = [[-2.6, 1.3], [0.4, 0.9], [2.9, 0.6], [-2.4, -1.4]], bulbs = lamps.map(([x, z]) => K.addBulb(0xffdcae, 8, x, 2.62, z));
  addLamps(scene, K, lamps, h);
  await Promise.all([K.outside, K.load(['wall_clock'])]);
  put('wall_clock', 1.98, 2.1, z1 - 0.002, Math.PI);
  flying(scene, K, h);
  join(scene, [cream, teal, birch, conc]);
  const turn = (id, open) => { if (id === 'leak') wheel.rotation.z = open * 5; };
  return { sun, sky, bulb: bulbs[0], door, grate, prop, turn };
}

// Boards and walls of one material become one mesh: the graphics card draws them in one go.
function join(scene, mats) {
  for (const mat of mats) {
    const all = scene.children.filter((o) => o.isMesh && o.material === mat); if (all.length < 2) continue;
    const baked = all.map((o) => { o.updateMatrix(); return o.geometry.applyMatrix4(o.matrix); });
    all.forEach((o) => scene.remove(o)); merge(baked, mat, scene);
  }
}

// Vinyl tiles, 30 cm wide, in two colours with a marbled grain. The picture is 2.4 m wide.
const tiles = (N) => {
  const rnd = random(31), t = picture(N, N, (g) => {
    const n = 8, s = N / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const dark = (i + j) % 2, k = rnd(-7, 7); g.save(); g.beginPath(); g.rect(i * s, j * s, s, s); g.clip();
      g.fillStyle = dark ? `rgb(${92 + k},${140 + k},${136 + k})` : `rgb(${208 + k},${198 + k},${174 + k})`; g.fillRect(i * s, j * s, s, s);
      for (let q = 0; q < 26; q++) {
        g.strokeStyle = dark ? `rgba(225,238,232,${rnd(0.05, 0.22)})` : `rgba(150,132,100,${rnd(0.04, 0.16)})`; g.lineWidth = rnd(0.5, s * 0.03);
        const x = (i + rnd(-0.1, 1.1)) * s, y = (j + rnd(-0.1, 1.1)) * s, a = rnd(0.5, 1); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + rnd(-0.2, 0.2) * s, y + rnd(-0.2, 0.2) * s, x + Math.cos(a) * s * 0.4, y + Math.sin(a) * s * 0.4); g.stroke();
      }
      g.restore(); g.strokeStyle = 'rgba(60,60,50,.35)'; g.lineWidth = N / 900; g.strokeRect(i * s, j * s, s, s);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};

// The door to the street: red wood, frosted panes, a brass bar to push, and a card that says the shop is open.
function addShopDoor(scene, K) {
  const { box, std } = K, { brass } = K.mats, d = DOOR, x1 = ROOM.x1, c = 0.09, wide = d.z1 - d.z0, high = d.y1 - d.y0;
  const wood = std({ color: 0xb23327, roughness: 0.35 }, { porous: 0.12 }), edge = std({ color: 0xf4ecd8, roughness: 0.4 }, { porous: 0.15 });
  box(x1 - 0.025, x1, 0, d.y1 + c, d.z0 - c, d.z0, edge); box(x1 - 0.025, x1, 0, d.y1 + c, d.z1, d.z1 + c, edge); box(x1 - 0.025, x1, d.y1, d.y1 + c, d.z0, d.z1, edge);
  const door = new THREE.Group(); door.position.set(x1 - 0.005, d.y0, d.z1); scene.add(door);
  const P = 0.12, a = -wide + 0.004, b = -0.004;   // the frame of the door, then what fills it
  for (const [y0, y1, p, q] of [[0.004, high - 0.004, a, a + P], [0.004, high - 0.004, b - P, b], [0.004, 0.3, a + P, b - P], [0.84, 0.94, a + P, b - P], [high - 0.13, high - 0.004, a + P, b - P]]) box(0, 0.045, y0, y1, p, q, wood, 1, door);
  box(0.014, 0.034, 0.3, 0.84, a + P, b - P, wood, 1, door);
  const frost = std({ color: 0x9fb4b2, roughness: 0.5 }, { porous: 0 }); box(0.018, 0.028, 0.94, high - 0.13, a + P, b - P, frost, 1, door);
  const mid = (a + b) / 2; box(0.004, 0.04, 0.94, high - 0.13, mid - 0.014, mid + 0.014, wood, 1, door); box(0.004, 0.04, 1.5, 1.528, a + P, b - P, wood, 1, door);
  const bar = [rod(0.013, [-0.06, 0.89, a + 0.07], [-0.06, 0.89, b - 0.07], 16)]; for (const z of [a + 0.1, b - 0.1]) bar.push(rod(0.01, [-0.06, 0.89, z], [0.002, 0.89, z], 12));
  for (const g of bar) { const m = new THREE.Mesh(g, brass); m.castShadow = m.receiveShadow = true; door.add(m); }
  const card = sign(K, 'OPEN', 0.36, 0.17, { paper: INK.yellow, ink: [INK.red], edge: INK.red }); card.scale.z = 0.4; card.rotation.y = -Math.PI / 2; card.position.set(-0.003, 1.72, mid); door.add(card);
  return door;
}

// TOY STORE on the glass, painted to be read from the street: from in here it runs backwards.
function lettering(scene) {
  const w = WINDOW, wide = 1.58, high = 0.229, map = picture(1450, 210, (g, W, H) => {
    g.translate(W, 0); g.scale(-1, 1); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 168px Arial Rounded MT Bold, Arial, sans-serif'; g.lineJoin = 'round';
    g.lineWidth = 22; g.strokeStyle = INK.red; g.strokeText('TOY STORE', W / 2, H * 0.53); g.fillStyle = '#ffe9b0'; g.fillText('TOY STORE', W / 2, H * 0.53);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), new THREE.MeshStandardMaterial({ map, roughness: 0.6, alphaTest: 0.5, side: THREE.DoubleSide }));
  m.position.set((w.x0 + w.x1) / 2, w.y1 - 0.26, w.z - 0.112); m.castShadow = true; scene.add(m);
}

// Enamel shades on long cords.
function addLamps(scene, K, lamps, h) {
  const shade = [], dark = [], y = 2.62;
  const dome = new THREE.LatheGeometry([[0.03, 0.2], [0.05, 0.195], [0.09, 0.17], [0.17, 0.1], [0.215, 0.03], [0.222, 0.02], [0.216, 0.022], [0.166, 0.092], [0.088, 0.16], [0.05, 0.18]].map(([r, v]) => new THREE.Vector2(r, v)), 48);
  const glow = K.std({ color: 0xfff3dc, roughness: 0.4, emissive: 0xffd49a, emissiveIntensity: 2.2 }, { porous: 0 });
  lamps.forEach(([x, z], i) => {
    shade.push([[INK.red, '#e2a625', '#2b6cab', INK.green][i % 4], dome.clone().translate(x, y - 0.02, z)]);
    dark.push(rod(0.0035, [x, y + 0.2, z], [x, h, z], 8), rod(0.03, [x, y + 0.17, z], [x, y + 0.22, z], 20), rod(0.045, [x, h - 0.025, z], [x, h, z], 24));
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.052, 24, 18), glow); b.position.set(x, y + 0.06, z); scene.add(b);
  });
  const g = painted(K, [...shade, ['#22282b', dark]], { roughness: 0.3, side: THREE.DoubleSide }); g.children[0].castShadow = false; scene.add(g);
}

// Two biplanes and a kite on threads under the ceiling.
function flying(scene, K, h) {
  const thread = [], fly = (x, y, z, yaw, bank) => {
    const m = K.put('biplane', x, y, z); m.rotation.set(bank, yaw, 0.12, 'YXZ'); m.scale.setScalar(1.7); thread.push(rod(0.0012, [x, y + 0.2, z], [x, h, z], 4));
  };
  fly(-1.1, 2.75, 0.1, 2.5, 0.25); fly(1.75, 2.85, -1.7, 0.6, -0.22);
  const x = 1.5, y = 2.9, z = 1.9, sail = [[[0, 0.42], [-0.3, 0.1], [0, 0.1]], [[0, 0.42], [0, 0.1], [0.3, 0.1]], [[-0.3, 0.1], [0, -0.42], [0, 0.1]], [[0.3, 0.1], [0, 0.1], [0, -0.42]]];
  const rows = sail.map((p, i) => [[INK.red, INK.yellow, INK.blue, INK.green][i], cut(p, -0.002, 0.002, 0)]), wood = [rod(0.004, [0, -0.42, 0.005], [0, 0.42, 0.005]), rod(0.004, [-0.3, 0.1, 0.005], [0.3, 0.1, 0.005])], bows = [];
  for (let i = 0; i < 6; i++) { const a = -0.5 - i * 0.075, b = Math.sin(i * 1.1) * 0.05; wood.push(rod(0.0015, [Math.sin((i - 1) * 1.1) * 0.05 * (i ? 1 : 0), a + 0.075, 0], [b, a, 0], 4)); for (const s of [-1, 1]) bows.push(new THREE.ConeGeometry(0.018, 0.045, 10).rotateZ(s * Math.PI / 2).translate(b + s * 0.022, a, 0)); }
  const g = painted(K, [...rows, ['#c79a5c', wood], [INK.red, bows]], { roughness: 0.6, side: THREE.DoubleSide }, { porous: 0.3 });
  g.position.set(x, y, z); g.rotation.set(1.15, -0.8, 0, 'YXZ'); scene.add(g); thread.push(rod(0.0012, [x, y, z], [x, h, z], 4));
  const t = painted(K, [['#e8e4d8', thread]]); t.children[0].castShadow = false; scene.add(t);
}
