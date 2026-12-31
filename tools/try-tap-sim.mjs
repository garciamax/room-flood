// One experiment with the tap a player can place, in the lab and without a browser.
// `npm run try-tap` starts one process for each.
//   node tools/try-tap-sim.mjs '{"scene":"wall","open":0.5,"set":{"speed":2.4},"liquid":"water","seconds":5,"seed":1}'
// Prints one line of JSON: { numbers, pace, warn, taps }.
import fs from 'node:fs';
import path from 'node:path';

const job = JSON.parse(process.argv[2]), { scene, open = 1, set = {}, liquid = 'water', seconds, seed } = job;
globalThis.location = { search: '?room=lab&prop=crate&lite=0', href: 'http://localhost/?room=lab' };
globalThis.matchMedia = () => ({ matches: true });
let s = seed * 7919; Math.random = () => {
  s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const { ROOT } = await import('./lib/util.mjs'), src = (f) => import(path.join(ROOT, 'src', f));
const THREE = await import('three'), { NX, DX, ROOM, LIQUIDS } = await src('config.js'), { WaterSim } = await src('water-sim.js');
const { Physics } = await src('physics.js'), { createGame } = await src('game.js');
const { SPIGOT, SpigotTweaks } = await src('spigot-params.js');
const SIZES = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/prop-sizes.json'), 'utf8'));

new SpigotTweaks().apply({ tap: set });
const DT = 1 / 60, F = 10, k = LIQUIDS.findIndex((l) => l.id === liquid), L = LIQUIDS[k];
const sim = new WaterSim(), phys = await Physics.create(sim), camera = new THREE.PerspectiveCamera();
const nozzle = new THREE.Object3D(); camera.add(nozzle);
const quiet = { start() {}, splash() {}, knock() {}, bell() {} };
const prop = (name) => ({ mesh: new THREE.Group(), half: new THREE.Vector3(...SIZES[name]) });
const room = { door: new THREE.Object3D(), valve: new THREE.Object3D(), prop };
const game = createGame({ sim, phys, room, camera, sound: quiet, nozzle }), { drops, spigots, player } = game;

// --- where the eye is, and a tap put where it looks
let eye = [0, 1.6, 0, 0, 0];
player.step = () => {
  camera.position.set(...eye.slice(0, 3)); camera.rotation.set(eye[4], eye[3], 0, 'YXZ'); camera.updateMatrixWorld();
};
function look(from, to) {
  const [x, y, z] = to.map((v, i) => v - from[i]), l = Math.hypot(x, y, z);
  eye = [...from, Math.atan2(-x, -z), Math.asin(y / l)]; player.step();
}
function put(from, to) {
  look(from, to); const n = spigots.made; game.press(); const t = spigots.list.at(-1);
  if (spigots.made === n) throw new Error(`no tap can be put at ${to.join(', ')}: ${spigots.aim?.why ?? 'nothing there'}`);
  spigots.set(t, open); return t;
}

// --- measuring
const inRoom = (fn) => { let v = 0; for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor) v += fn(c); return v * DX * DX; };
const falling = () => { let v = 0; for (let i = 0; i < drops.n; i++) v += drops.d[i * F + 8]; return v; };
const all = () => inRoom((c) => sim.h[c]) + falling() + spigots.list.reduce((v, t) => v + t.owed, 0);
const mean = (a) => a.reduce((p, q) => p + q, 0) / Math.max(1, a.length);
const usual = (a, q) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * q)] ?? 0;
const landed = [], times = { all: [], taps: [], drops: [] }; let most = 0, now = 0, rings = 0;
const timed = (o, name, key) => {
  const was = o[name].bind(o); o[name] = (...a) => { const t = performance.now(); was(...a); times[key].push(performance.now() - t); };
};
timed(spigots, 'step', 'taps'); timed(drops, 'step', 'drops');
{ const was = sim.addWater.bind(sim); sim.addWater = (x, z, vol, ...more) => { landed.push([x, z, vol, now]); was(x, z, vol, ...more); }; }
// What things push aside when they sink or rise, and what stands behind the door, did not come out of a tap.
let other = 0, own = 0; for (const name of ['applyDisplacement', 'fillCorridor']) {
  const was = sim[name].bind(sim); sim[name] = (...a) => {
    const t0 = performance.now(), v = inRoom((c) => sim.h[c]), t1 = performance.now(); was(...a);
    const t2 = performance.now(); other += inRoom((c) => sim.h[c]) - v; own += performance.now() - t2 + t1 - t0;
  };
}
const step = () => {
  own = 0; const t = performance.now(); game.tick(DT); times.all.push(performance.now() - t - own);
  now += DT; most = Math.max(most, drops.n); rings = Math.max(rings, drops.splats.length); drops.splats.length = phys.splats.length = 0;
};
const run = (t, each = () => {}) => { for (let i = Math.round(t / DT); i > 0; i--) { step(); each(); } };

// The stream as it is drawn, seen from in front, cut across every centimetre from the mouth to the water.
// Drops are drawn longer the faster they fall (dropV in src/pipeline.js), and drops that overlap look like one.
const cuts = { all: 0, full: 0, pieces: [], wide: [], hole: 0, gap: [] };
function stream(t) {
  const mouth = spigots.mouth(t.pos, t.quat, new THREE.Vector3()), list = [];
  // Down to the water. Where a strong stream lands, that stands some centimetres higher than around it.
  const c = sim.cell(mouth.x, mouth.z + (mouth.z - ROOM.z1) * 0.3), low = sim.b[c] + sim.h[c] + 0.05;
  for (let o = 0; o < drops.n * F; o += F) {
    const [x, y, , vx, vy, , r, , vol] = drops.d.subarray(o, o + F), z = drops.d[o + 2]; if (!vol) continue;
    if (y < low - 0.1 || Math.hypot(x - mouth.x, z - mouth.z) > 0.6) continue;
    list.push({ x, y, r, l: r * (1 + Math.min(5, Math.hypot(vx, vy) * 0.75)) });
  }
  list.sort((p, q) => q.y - p.y); let hole = 0;
  const path = list.filter((p) => p.y > low); if (path.length > 2) {
    cuts.gap.push((path[0].y - path.at(-1).y) / (path.length - 1) / mean(path.map((p) => p.r)));
  }
  for (let y = mouth.y - 0.01; y > low; y -= 0.01) {
    const at = list.filter((p) => Math.abs(p.y - y) < p.l).map((p) => {
      const w = p.r * Math.sqrt(1 - ((p.y - y) / p.l) ** 2); return [p.x - w, p.x + w];
    }).sort((p, q) => p[0] - q[0]);
    cuts.all++; if (!at.length) { hole++; cuts.hole = Math.max(cuts.hole, hole); continue; }
    hole = 0; cuts.full++; let n = 1, end = at[0][1], wide = 0, from = at[0][0];
    for (const [a, b] of at) { if (a > end) { wide += end - from; from = a; n++; } end = Math.max(end, b); }
    cuts.pieces.push(n); cuts.wide.push(wide + end - from);
  }
}

const out = {}, warn = [], crate = phys.bodies[0];
const level = (h) => { for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor && sim.b[c] < 1) sim.h[c] = h; };
const away = () => { crate.rb.setTranslation({ x: 3.4, y: 0.3, z: -2.4 }, true); phys.sync(crate); };
const { z1 } = ROOM, WALL = [[-1.5, 1.1, z1 - 1.5], [-1.5, 1.1, z1]];
// Is what the open taps should give what comes into the room? Counted once they are all the way open.
function pour(t, each) {
  const full = () => spigots.list.every((p) => p.open === p.target); let wait = 0;
  while (!full() && wait < 8) { step(); wait += DT; }
  run(0.7);                                       // until the first drops have landed
  const { flow, gamma, viscDrag } = SPIGOT, a = all() - other, n = Math.round(t / DT);
  const each1 = spigots.list.reduce((v, p) => v + p.open ** gamma, 0) * flow / (1 + L.visc * viscDrag);
  if (!full()) warn.push('a tap is not all the way open after 8 s'); 
  for (const l of Object.values(times)) l.length = 0;
  run(t, each); const got = (all() - other - a) / (n * DT); out['asked, l/s'] = each1 * 1000; out['came, %'] = (got / each1) * 100;
  if (Math.abs(got / each1 - 1) > 0.01) warn.push(`${(each1 * 1000).toFixed(2)} l/s were asked for, ${(got * 1000).toFixed(2)} l/s came`);
}
const puddle = () => {
  const wet = inRoom((c) => (sim.h[c] > 0.004 ? 1 : 0)), vol = inRoom((c) => (sim.h[c] > 0.004 ? sim.h[c] : 0));
  out['wet area, m2'] = wet; out['depth, cm'] = wet ? (vol / wet) * 100 : 0;
};

const SCENES = {
  // One tap 1.1 m up the far wall, over a dry floor.
  wall() {
    away(); run(0.5); const t = put(...WALL); let n = 0; pour(seconds, () => { if (n++ % 6 === 0) stream(t); });
    // Where it lands: the middle by volume, and how wide the ring is that takes nine drops of ten.
    const hits = landed.filter((h) => h[3] > now - seconds), sum = hits.reduce((v, h) => v + h[2], 0);
    const mid = (i) => hits.reduce((v, h) => v + h[i] * h[2], 0) / sum, x = mid(0), z = mid(1);
    out['lands from the wall, cm'] = (z1 - z) * 100;
    out['landing spot across, cm'] = usual(hits.map((h) => Math.hypot(h[0] - x, h[1] - z)), 0.9) * 200;
    out['stream unbroken, %'] = (cuts.full / cuts.all) * 100; out['longest hole, cm'] = cuts.hole;
    out['strands side by side'] = mean(cuts.pieces); const w = mean(cuts.wide); out['stream across, cm'] = w * 100;
    out['stream uneven, %'] = (Math.sqrt(mean(cuts.wide.map((v) => (v - w) ** 2))) / w) * 100;
    out['gap / drop size'] = mean(cuts.gap); puddle();
  },
  // Eight at once, on the far wall and the one on the left.
  eight() {
    away(); run(0.5);
    for (let i = 0; i < 4; i++) put([-3 + i * 1.8, 1.1, z1 - 1.5], [-3 + i * 1.8, 1.1, z1]);
    for (let i = 0; i < 4; i++) put([-2.5, 1.1, -2.6 + i * 0.7], [-4, 1.1, -2.6 + i * 0.7]);
    pour(seconds); puddle();
  },
  // Half a metre under the surface.
  under() {
    away(); level(0.9); run(1); rings = 0; put([-1.5, 0.4, z1 - 1.5], [-1.5, 0.4, z1]); pour(seconds);
    out['rings a step, at most'] = rings; out['fastest water, m/s'] = Math.max(...sim.u.map(Math.abs), ...sim.w.map(Math.abs));
  },
  // On top of a crate that floats: it should not drive itself about.
  crate() {
    level(0.6); crate.rb.setTranslation({ x: 0, y: 0.75, z: 0 }, true); run(2.5); const { x, y, z } = crate.pos;
    const t = put([x, y + 0.9, z + 0.7], [x, y + crate.half.y, z]); if (t.body !== crate) throw new Error('the tap is not on the crate');
    const a = crate.pos.clone(), up = new THREE.Vector3(), tilt = []; let far = 0;
    pour(seconds, () => {
      far = Math.max(far, Math.hypot(crate.pos.x - a.x, crate.pos.z - a.z));
      tilt.push(up.set(0, 1, 0).applyQuaternion(crate.quat).angleTo(new THREE.Vector3(0, 1, 0)) * 57.3);
    });
    out['crate drifts, m'] = Math.hypot(crate.pos.x - a.x, crate.pos.z - a.z); out['at most, m'] = far; out['crate tilt, deg'] = mean(tilt);
    if (!spigots.list.includes(t) || t.pos.distanceTo(crate.pos) > crate.rad + 0.05) warn.push('the tap did not stay on the crate');
  },
};
game.fill(k); game.pick(5); game.S.playing = true;
SCENES[scene](); out['drops in the air, at most'] = most;
if (![sim.h, sim.u, sim.w].every((a) => a.every(Number.isFinite))) warn.push('invalid numbers in the water');
const pace = Object.fromEntries(Object.entries(times).map(([n, l]) => [n, { usual: usual(l, 0.5), slow: usual(l, 0.95) }]));
console.log(JSON.stringify({ numbers: out, pace, warn, taps: spigots.list.length })); process.exit(0);
