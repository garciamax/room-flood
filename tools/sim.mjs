// Plays one room without a browser: the real game from src/game.js, only without its picture and sound.
// Used by check.mjs, one process per room, because a room's layout is fixed when its modules load.
//   node tools/sim.mjs <room>          everything, one after another
//   node tools/sim.mjs <room> <part>   one part of it (tools/lib/parts.mjs), so that they can run side by side
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, Findings, round } from './lib/util.mjs';
import { PARTS } from './lib/parts.mjs';

const room = process.argv[2], part = process.argv[3], F = new Findings(`sim ${room}`);
if (part && !PARTS.includes(part)) { console.error(`Unknown part: ${part}. Parts: ${PARTS.join(', ')}`); process.exit(2); }
const does = (name) => !part || part === name;
globalThis.location = { search: `?room=${room}&lite=0`, href: `http://localhost/?room=${room}` }; globalThis.matchMedia = () => ({ matches: true });
let s = 7; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const THREE = await import('three');
const { ROOM, DOOR, DRAIN, START, FLOOD, LAYOUT, TOSS, BASINS, FIXTURES, PIPE, PROBE, HUNG, CUPBOARDS, WELL, DX, NX, NZ, DOMAIN, CELL, HOOKS, SLINGS, ceilingAt } = await import('../src/config.js');
const { WaterSim } = await import('../src/water-sim.js'), { Physics } = await import('../src/physics.js'), { createGame } = await import('../src/game.js');
const { PROPS } = await import('../src/props.js'), { inset } = await import('../src/basins.js');
const SIZES = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/prop-sizes.json'), 'utf8'));

const DT = 1 / 30, sim = new WaterSim(), phys = await Physics.create(sim), at = (i, j) => [DOMAIN.x + (i + 0.5) * DX, DOMAIN.z + (j + 0.5) * DX];
const water = () => { let v = 0; for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor) v += sim.h[c]; return v * DX * DX; };
const place = (b) => `${b.name} at ${b.pos.toArray().map((v) => v.toFixed(2)).join(', ')}`;

// The floor under the water and the floor under your feet are built separately and have to agree.
phys.world.step(); const apart = [];
if (does('flood')) for (let j = 0; j < NZ; j++) for (let i = 0; i < sim.iDoor; i++) {
  const [x, z] = at(i, j), b = sim.b[i + j * NX]; if (b > 3 || BASINS.some((B) => inset(B, x, z) >= 0)) continue;
  if (ceilingAt(x, z) - b < 0.5) continue; const y = b + 0.35;   // nobody stands where the ceiling is that low
  const hit = phys.world.castRay(new phys.R.Ray({ x, y, z }, { x: 0, y: -1, z: 0 }), 8, true), top = hit ? y - hit.timeOfImpact : -9; if (Math.abs(top - b) > 0.05) apart.push(`x ${x.toFixed(2)} z ${z.toFixed(2)}: water stands on ${b.toFixed(2)}, feet on ${top.toFixed(2)}`);
}
if (does('flood')) F.check(!apart.length, `water and collisions disagree about the floor in ${apart.length} places, for example ${apart[0]}`);

// Water alone: whatever is poured in stays, to a tenth of a percent.
if (does('flood')) { for (let q = 0; q < 40; q++) sim.addWater(DRAIN.x, DRAIN.z, 0.02); const v = water(); for (let t = 0; t < 3; t += DT) sim.step(DT); F.check(Math.abs(water() - v) < v * 0.001, `water is not conserved: ${v.toFixed(3)} m3 became ${water().toFixed(3)} m3`); sim.reset(); }

// All of what lands somewhere arrives, also right at a wall, where the simulated area ends in most rooms.
if (does('flood')) {
  const w = new WaterSim(), all = () => w.h.reduce((a, v) => a + v, 0) * DX * DX, before = all(), each = 0.001; let n = 0;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < w.iDoor; i++) {
    const [x, z] = at(i, j), edge = Math.min(x - ROOM.x0, z - ROOM.z0, ROOM.z1 - z);
    if (edge > 0 && edge < DX * 1.5) { w.addWater(x, z, each); n++; }
  }
  const came = (all() - before) / (n * each);
  F.check(n > 0 && Math.abs(came - 1) < 0.001, `of what lands along the walls only ${(came * 100).toFixed(1)} % arrives`);
}

// The game, with plain boxes for looks. Everything starts turned off.
const missing = [...new Set([...LAYOUT.map(([k]) => k), ...TOSS])].filter((k) => !SIZES[k]);
if (!F.check(!missing.length, `the size of ${missing.join(', ')} is not known: npm run prop-sizes`)) { console.log(JSON.stringify(F)); process.exit(0); }
const half = new Map(Object.entries(SIZES).map(([k, s]) => [k, new THREE.Vector3(...s)]));
const camera = new THREE.PerspectiveCamera(), nozzle = new THREE.Object3D(), quiet = { start() {}, splash() {}, knock() {}, bell() {} }; camera.add(nozzle);
const room3d = { door: new THREE.Object3D(), valve: new THREE.Object3D(), prop: (name) => ({ mesh: new THREE.Group(), half: half.get(name) }) };
const game = createGame({ sim, phys, room: room3d, camera, sound: quiet, nozzle }), { S, now, player, drops } = game;
const off = () => { for (const k of ['pipe', 'door', 'drain', ...FIXTURES.map((f) => f.id)]) S[k] = false; if (game.train) S.train = false; now.valve = 0; };
const wedged = new Map(); let swam = false, frozen = '';
const spotOf = () => { const p = player.rb.translation(); return `${round(p.x)}, ${round(p.y)}, ${round(p.z)}`; };
// Someone who stops swimming must have room to stand: open stairs and shelves are not in the water's floor.
const footing = () => {
  if (!frozen && !player.rb.isEnabled()) frozen = spotOf();
  if (swam && !player.swim) {
    phys.world.forEachCollider((c) => {
      if (c.parent()) return; const d = player.col.contactCollider(c, 0)?.distance ?? 0;
      if (d < -0.05) wedged.set(spotOf(), Math.min(d, wedged.get(spotOf()) ?? 0));
    });
  }
  swam = player.swim;
};
const step = () => { game.tick(DT); footing(); drops.splats.length = phys.splats.length = 0; };
const run = (seconds, until = () => false) => { let t = 0; for (; t < seconds && !until(); t += DT) step(); return t; };
// How a room just opened begins, to compare a reset with later.
const dropVol = () => { let v = 0; for (let i = 0; i < drops.n; i++) v += drops.d[i * 10 + 8]; return v; };
const begin = () => { run(0.3); return { dropVol: dropVol(), volume: sim.volume, valve: now.valve, taps: game.taps.open.reduce((a, b) => a + b, 0) }; }, opened = begin();
game.reset(); off();

if (does('flood')) {   // one long story: at rest, walking, taps, flood, drain, reset. Each needs what came before.

// Does anything start out inside something else? Collision shapes are rough, so a few centimetres do not count.
phys.world.step(); const parts = [], fixed = [];
phys.world.forEachCollider((c) => { const rb = c.parent(), b = rb && phys.bodies.find((q) => q.rb.handle === rb.handle); if (b) { if (c.collisionGroups()) parts.push([b, c]); } else if (!rb) fixed.push(c); });
const deep = new Map(), note = (k, d) => deep.set(k, Math.min(deep.get(k) ?? 0, d));
parts.forEach(([a, c], i) => {
  for (const [b, e] of parts.slice(i + 1)) if (a !== b) { const d = c.contactCollider(e, 0)?.distance ?? 0; if (d < -0.06) note(`${place(a)} starts inside ${place(b)}`, d); }
  for (const e of fixed) { const d = c.contactCollider(e, 0)?.distance ?? 0; if (d < -0.06) note(`${place(a)} starts inside the room's own walls or furniture`, d); }
});
for (const [k, d] of deep) F.check(false, `${k}, ${Math.round(-d * 100)} cm deep`); F.check(true);

run(3); const loose = phys.bodies.filter((b) => sim.h[sim.cell(b.home.pos[0], b.home.pos[2])] < 0.02 && b.pos.distanceTo(new THREE.Vector3(...b.home.pos)) > 0.2);
F.check(!loose.length, `not at rest where the layout puts them: ${loose.map((b) => `${b.name} from ${b.home.pos} to ${b.pos.toArray().map((v) => round(v))}`).join('; ')}`);
{ const p = player.rb.translation(), d = Math.hypot(p.x - START.pos[0], p.y - START.pos[1], p.z - START.pos[2]); F.check(d < 0.08, `the player is pushed ${d.toFixed(2)} m away from START`); }

// Where can you walk from START, given how high the player can step, how wide they are and how tall?
{ const N = sim.b.length, reachR = Math.ceil(0.2 / DX), low = (x, z, y) => [...HUNG, ...CUPBOARDS].some(([a, b, y0, , c, d]) => x > a && x < b && z > c && z < d && y0 < y + 1.7);
  const free = (c) => { const i = c % NX, j = (c / NX) | 0, y = sim.b[c], [x, z] = at(i, j); if (y > 5 || i >= sim.iDoor || ceilingAt(x, z) - y < 1.72) return false;
    for (let q = -reachR; q <= reachR; q++) for (let p = -reachR; p <= reachR; p++) { if (Math.hypot(p, q) * DX > 0.2) continue; const m = c + p + q * NX, [u, w] = at(i + p, j + q); if (i + p < 0 || j + q < 0 || j + q >= NZ || (i + p < sim.iDoor && sim.b[m] > y + 0.6) || low(u, w, y)) return false; } return true; };
  const seen = new Uint8Array(N), start = sim.cell(START.pos[0], START.pos[2]), todo = [start], spots = []; seen[start] = 1;
  while (todo.length) { const c = todo.pop(); spots.push([...at(c % NX, (c / NX) | 0), sim.b[c]]); for (const m of [c - 1, c + 1, c - NX, c + NX]) if (m >= 0 && m < N && !seen[m] && Math.abs(sim.b[m] - sim.b[c]) <= 0.24 && free(m)) { seen[m] = 1; todo.push(m); } }
  // The game lets you use things up to 2.6 m from your eyes.
  const near = (x, y, z, far = 2.5) => spots.some(([a, c, b]) => Math.hypot(a - x, b + 1.58 - y, c - z) < far), no = 'cannot be reached on foot from START (steps at most 0.24 m, 0.4 m wide, 1.7 m high)';
  F.check(spots.some(([a, c]) => Math.hypot(a - DOOR.x, c - (DOOR.z0 + DOOR.z1) / 2) < 0.6), `the door ${no}`); F.check(near(DRAIN.x, 0, DRAIN.z), `the drain ${no}`);
  if (PIPE) F.check(near(...(PIPE.wheel ?? [PIPE.x + 0.1, PIPE.valve, PIPE.z])), `the valve ${no}`);
  for (const f of FIXTURES) F.check(f.spots.some(([x, y, z]) => near(x, y, z)), `the ${f.id} ${no}`);
  F.note('walkable m2', round(spots.length * DX * DX, 1)); }

// Every tap fills its vessel until it runs over.
const vessels = FIXTURES.filter((f) => BASINS.some((b) => b.id === f.id));
if (vessels.length) { for (const f of vessels) S[f.id] = true; const over = new Set(), t = run(30, () => { for (const u of sim.cups) if (u.spill > 0.004) over.add(u.B.id); return over.size >= vessels.length; }); for (const f of vessels) F.check(over.has(f.id), `the ${f.id} does not run over within 30 s`); F.note('taps run over s', round(t, 0)); for (const f of vessels) S[f.id] = false; }

S.door = true; let peak = 0; const flooded = run(75, () => { peak = Math.max(peak, sim.level); return sim.level >= FLOOD.door * 0.98; });
F.check(sim.level >= FLOOD.door * 0.98, `the door should flood the room to ${FLOOD.door} m, after 75 s it is at ${sim.level.toFixed(2)} m`); run(3); peak = Math.max(peak, sim.level);
F.check(peak <= FLOOD.max + 0.05, `the water rose to ${peak.toFixed(2)} m, above the maximum of ${FLOOD.max} m`); F.check([sim.h, sim.u, sim.w].every((a) => a.every(Number.isFinite)), 'the water has invalid numbers');
F.note('flooded s', round(flooded, 0));
const top = WELL?.h ?? Math.max(ROOM.h, 0), out = phys.bodies.filter((b) => b.pos.x < ROOM.x0 || b.pos.x > DOOR.end || b.pos.z < ROOM.z0 || b.pos.z > ROOM.z1 || b.pos.y < -0.05 || b.pos.y > top + 0.6);
F.check(!phys.escaped, `${phys.escaped} times something fell out of the world and was put back`);
F.check(!out.length, `left the room: ${out.map(place).join('; ')}`);
// How far the lowest corner of a thing is above the floor.
const turn = new THREE.Vector3(), above = (b) => { let low = 9; for (let k = 0; k < 8; k++) low = Math.min(low, turn.set(k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1).multiply(b.half).applyQuaternion(b.quat).y); return b.pos.y + low - sim.b[sim.cell(b.pos.x, b.pos.z)]; };
// Afloat, but held down by a shelf or the like: it touches a fixed part of the room that is above its middle.
const pinned = (b) => {
  let yes = false;
  for (let i = 0; i < b.rb.numColliders(); i++) {
    const own = b.rb.collider(i);
    phys.world.contactPairsWith(own, (o) => {
      const h = o.halfExtents?.(); if (o.parent() || !h || o.translation().y - h.y < b.pos.y) return;
      phys.world.contactPair(own, o, (m) => { if (m.numContacts() && Math.abs(m.normal().y) > 0.7) yes = true; });
    });
  }
  return yes;
};
const hung = new Set(game.hooks?.list.filter((h) => h.joint).map((h) => h.B));   // still on its hook, and neither floats nor lies
const odd = phys.bodies.filter((b) => { const { rel } = PROPS[b.name]; return !hung.has(b) && ((rel < 0.9 && b.wet > 0.98 && above(b) < 0.08 && !pinned(b)) || (rel > 1.1 && b.wet > 0.9 && b.pos.y > sim.level - 0.15)); });
F.check(!odd.length, `should float but lies on the floor, or the other way round: ${odd.map(place).join('; ')}`);

// Floating props under a deep hung shelf (>= 0.7 m deep) must fit their 3D diagonal in the clearance, or a flood wedges them floor-to-shelf.
{ const tight = [];
  for (const b of phys.bodies) {
    const p = PROPS[b.name]; if (!p || p.rel >= 0.9 || p.rail) continue;
    const [hx, hy, hz] = b.home.pos, diag = Math.hypot(b.half.x, b.half.y, b.half.z) * 2, floor = sim.b[sim.cell(hx, hz)];
    for (const [x0, x1, y0, , z0, z1] of HUNG) {
      if (Math.min(x1 - x0, z1 - z0) < 0.7) continue;
      if (hx > x0 - 0.1 && hx < x1 + 0.1 && hz > z0 - 0.1 && hz < z1 + 0.1 && hy < y0 && diag > y0 - floor + 0.05) tight.push(`${b.name} (${diag.toFixed(2)} m) under shelf at ${(y0 - floor).toFixed(2)} m`);
    }
  }
  F.check(!tight.length, `can wedge floor-to-shelf in a flood: ${[...new Set(tight)].join('; ')}`); }

S.door = false; S.drain = true; const drained = run(90, () => sim.volume < 0.15); F.check(sim.volume < 0.15, `after 90 s the drain has left ${sim.volume.toFixed(2)} m3`); F.note('drained s', round(drained, 0));

// Everything was moved, opened and wet. After a reset the room must go the way it went at first.
{ game.reset(); const stale = ['level', 'volume', 'meanDepth', 'drain', 'door'].filter((k) => sim[k] > 1e-6); F.check(!stale.length, `right after a reset the water still has ${stale.map((k) => `${k} ${sim[k].toFixed(3)}`).join(', ')}`);
  const lost = phys.bodies.filter((b) => b.spawned || b.pos.distanceTo(new THREE.Vector3(...b.home.pos)) > 1e-3); F.check(!lost.length, `reset does not put back ${lost.map(place).join('; ')}`);
  const b = begin(), far = Object.keys(opened).filter((k) => Math.abs(opened[k] - b[k]) > Math.abs(opened[k]) * 0.05 + 0.003);
  F.check(!far.length, `0.3 s after a reset ${far.map((k) => `${k} is ${b[k].toFixed(3)}, in a room just opened ${opened[k].toFixed(3)}`).join(', ')}`); }
}

// The pipe and the taps: start off, pour when opened, stop when turned off, and stop at their level. Water in the air counts too.
if (does('use')) { const all = () => { let v = water(); for (let i = 0; i < drops.n; i++) v += drops.d[i * 10 + 8]; return v; }, gain = (t, count = all) => { const v = count(); run(t); return count() - v; };
  // At the end only what is poured counts: things still rising through deep water push it aside, which looks like more water.
  let landed = 0; const add = sim.addWater, poured = () => { let v = landed; for (let i = 0; i < drops.n; i++) v += drops.d[i * 10 + 8]; return v; };
  sim.addWater = (x, z, v, ...more) => { landed += v; add.call(sim, x, z, v, ...more); };
  game.reset(); F.check(!S.pipe && FIXTURES.every((f) => !S[f.id]), 'the pipe or taps start turned on');
  const dry = gain(1, poured); F.check(dry < 0.002, `at start ${dry.toFixed(3)} m3 came in 1 s`);
  game.toggle('pipe'); run(2); const on = gain(4); F.check(on > 0.02, `with the pipe open only ${on.toFixed(3)} m3 came in 4 s`); F.note('pipe l/s', round(on * 250, 0));
  game.toggle('pipe'); run(2); const shut = gain(3); F.check(shut < on * 0.05, `with the pipe shut ${shut.toFixed(3)} m3 still came in 3 s`);
  if (FLOOD.pipe < FLOOD.max) { game.reset(); game.toggle('pipe'); for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor && sim.b[c] < 5) sim.h[c] = Math.max(sim.h[c], FLOOD.pipe + 0.06 - sim.b[c]); run(2); const more = gain(3, poured); F.check(more < 0.02, `the pipe should stop at ${FLOOD.pipe} m, but ${more.toFixed(3)} m3 more came in`); }
  sim.addWater = add; }

// The toy train: it drives round, stops when switched off, floats off its rails, and a reset puts it back.
if (does('moving') && game.train) { const { train } = game, on = () => train.cars.filter((c) => c.on).length, all = train.cars.length, gone = () => Math.max(...train.cars.map(({ b, back }) => { const p = train.path.on(train.s - back); return Math.hypot(p.x - b.pos.x, p.z - b.pos.z); }));
  game.reset(); off(); S.train = true; const lap = train.path.length / train.speed; run(lap * 1.1); F.check(train.s - train.lead > train.path.length, `the train does not get round its loop: ${(train.s - train.lead).toFixed(2)} m of ${train.path.length.toFixed(2)} m in ${lap.toFixed(0)} s`);
  F.check(on() === all && gone() < 0.03, `on dry rails ${all - on()} of ${all} cars came off, the worst is ${gone().toFixed(2)} m from its place`);
  S.train = false; run(2); const s = train.s; run(1); F.check(train.s === s, 'the train rolls on after it was switched off');
  S.train = true; for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor && sim.b[c] < 0.4) sim.h[c] = 0.4 - sim.b[c]; run(4); F.check(!on(), `in 40 cm of water ${on()} of ${all} cars are still on the rails`);
  game.reset(); F.check(on() === all && gone() < 1e-3, 'a reset does not put the train back on its rails'); F.note('train lap s', round(lap, 0)); }

// The bell: hangs still, one pull makes it strike, more pulls never turn it over, a thrown crate sounds it, and it stays on its axle.
if (does('moving') && game.bell) {
  const { bell } = game, { body, arm } = bell, [hx, hy, hz] = body.home.pos; let most = 0, slip = 0, rung = 0;
  const swing = (t) => run(t, () => {
    rung += bell.strikes.length; most = Math.max(most, Math.abs(bell.angle));
    const a = bell.angle; slip = Math.max(slip, Math.hypot(body.pos.x - hx - arm * Math.sin(a), body.pos.y - hy - arm * (1 - Math.cos(a)), body.pos.z - hz)); return false;
  });
  game.reset(); off(); swing(3); F.check(!rung && most < 0.02, `left alone, the bell swings ${most.toFixed(2)} rad and strikes ${rung} times`);
  game.toggle('bell'); swing(6); F.check(rung >= 3, `after one pull the bell strikes only ${rung} times in 6 s`); F.note('strikes a pull', rung);
  for (let i = 0; i < 12; i++) { game.toggle('bell'); swing(0.7); } F.check(most > 0.7 && most < 1.25, `pulled 12 times, the bell swings to ${most.toFixed(2)} rad, it should be about 1`);
  F.check(slip < 0.03, `the bell comes ${(slip * 100).toFixed(1)} cm off its axle`);
  game.reset(); off(); run(1); F.check(Math.abs(bell.angle) < 0.02, 'the bell still swings after a reset');
  const from = hx - 1.6 > ROOM.x0 ? -1 : 1;       // the side on which there is room to throw from
  rung = 0; phys.add(new THREE.Group(), { ...PROPS.crate, half: half.get('crate'), pos: [hx + from * 1.15, hy, hz], name: 'crate', spawned: true, vel: { x: from * -6, y: 0.5, z: 0 } }); swing(1); F.check(rung > 0, 'a crate thrown at the bell makes no sound');
  // Hand it about by its lip: it may swing, but it stays up there.
  game.reset(); off(); player.held = body; body.rb.setGravityScale(0, true); slip = 0; const own = player.step; player.step = () => { camera.position.set(hx + 1.3, hy, hz + 0.9); camera.rotation.set(0, 0.6, 0, 'YXZ'); }; swing(3); game.drop(); player.step = own; swing(3);
  F.check(slip < 0.12, `pulled by hand, the bell comes ${(slip * 100).toFixed(0)} cm off its axle`); game.reset();
}

// The ship's wheel: stands still, a pull spins it the way of the side pulled at, it slows down, and it stays on its axle.
if (does('moving') && game.helm) {
  const { helm } = game, { body, home } = helm, own = player.step; let slip = 0, way = 0;
  const spin = (t) => run(t, () => { way += helm.turn * DT; slip = Math.max(slip, body.pos.distanceTo(home)); return false; });
  const stand = (x) => { player.step = () => { camera.position.set(home.x + x, home.y, home.z + 1); camera.rotation.set(0, 0, 0, 'YXZ'); }; player.step(); camera.updateMatrixWorld(); };
  game.reset(); off(); spin(3); F.check(Math.abs(way) < 0.02, `left alone, the ship's wheel turns by ${way.toFixed(2)} rad`);
  for (const x of [-0.4, 0.4]) {
    game.reset(); off(); stand(x); way = 0; F.check(game.looked() === 'helm', `the ship's wheel cannot be used from in front, but ${game.looked()} can`);
    game.toggle('helm'); spin(3); F.check(way * -x > 0.4, `pulled at x ${x}, the ship's wheel turns by ${way.toFixed(2)} rad`);
  }
  for (let i = 0; i < 12; i++) { game.toggle('helm'); spin(0.3); } spin(25); F.check(Math.abs(helm.turn) < 0.1, `25 s after the last pull the ship's wheel still turns at ${helm.turn.toFixed(2)} rad/s`);
  game.reset(); off(); stand(0.4); S.tool = 0; game.use(true); game.use(false); F.check(!player.held, "the ship's wheel can be carried away"); spin(1);
  F.check(slip < 0.03, `the ship's wheel comes ${(slip * 100).toFixed(1)} cm off its axle`); player.step = own; S.tool = 1; game.reset();
  F.check(body.pos.distanceTo(home) < 1e-3 && !helm.turn, "a reset does not stop the ship's wheel");
}

// Things on hooks: they hang still, swing when hit and stay on, come off in the hand and when the water carries them.
if (does('moving') && game.hooks) {
  const { hooks } = game, { loopOf } = await import('../src/hooks.js'), { list } = hooks, on = () => list.filter((h) => h.joint).length;
  const slip = () => Math.max(...list.filter((h) => h.joint).map((h) => loopOf(h.B).distanceTo(h.at)));
  const moved = () => Math.max(...list.map((h) => h.B.pos.distanceTo(new THREE.Vector3(...h.B.home.pos))));
  game.reset(); off(); F.check(list.length === HOOKS.length, `only ${list.length} of ${HOOKS.length} hooks hold something`);
  run(3); F.check(on() === list.length && moved() < 0.02, `left alone, ${list.length - on()} things fall off their hooks, and one moves ${moved().toFixed(2)} m`);
  const { B } = list[0], push = 0.8 * B.mass; B.rb.applyImpulse({ x: push * 0.6, y: 0, z: push }, true); let far = 0, worst = 0;
  run(2, () => { far = Math.max(far, moved()); worst = Math.max(worst, slip()); return false; });
  F.check(far > 0.05 && on() === list.length, `a push moves what hangs there by ${far.toFixed(2)} m, and ${list.length - on()} things come off`);
  F.check(worst < 0.03, `a thing comes ${(worst * 100).toFixed(1)} cm off its hook while it still hangs there`);
  game.reset(); off(); const own = player.step, { x: hx, y: hy, z: hz } = B.pos.clone();
  player.step = () => { camera.position.set(hx, hy, hz - 1); camera.rotation.set(0, Math.PI, 0, 'YXZ'); }; player.step(); player.held = B; run(0.1);
  F.check(!list[0].joint, 'a thing taken in the hand stays on its hook'); game.drop(); player.step = own;
  game.reset(); F.check(on() === list.length && moved() < 1e-3, 'a reset does not hang everything back up');
  // Under water those that float are gone from their hooks, and the heavy ones still hang.
  const deep = Math.max(...HOOKS.map((p) => p[1])) + 0.1; for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor && sim.b[c] < 5) sim.h[c] = Math.max(0, deep - sim.b[c]);
  run(4); const wrong = list.filter((h) => (h.B.rel < 0.98 ? h.joint : h.B.rel > 1.02 && !h.joint)).map((h) => h.B.name);
  F.check(!wrong.length, `under water these stay on their hooks or leave them, against their density: ${[...new Set(wrong)].join(', ')}`);
  game.reset();
}

// Hammocks: they hang still, swing when pushed, their ropes never stretch, a person cannot carry them off, the water
// lifts them, and a reset hangs them back.
if (does('moving') && game.slings) {
  const { list } = game.slings, zero = new THREE.Vector3(); let stretch = 0, far = 0;
  const moved = () => Math.max(...list.map(({ B }) => B.pos.distanceTo(zero.set(...B.home.pos))));
  const watch = (t) => run(t, () => {
    for (const { ropes } of list) for (const r of ropes) stretch = Math.max(stretch, r.tie.distanceTo(r.hook) - r.long);
    far = Math.max(far, moved()); return false;
  });
  F.check(list.length === SLINGS.length, `only ${list.length} of ${SLINGS.length} pairs of hooks hold something`);
  game.reset(); off(); watch(6); F.check(far < 0.06, `left alone, a hammock moves ${far.toFixed(2)} m`);
  const { B } = list[0]; far = 0; B.rb.applyImpulse({ x: 0, y: 0, z: B.mass * 0.8 }, true); watch(3);
  F.check(far > 0.08, `a push moves a hammock only ${far.toFixed(2)} m`);
  F.check(stretch < 0.03, `the rope of a hammock stretches by ${(stretch * 100).toFixed(1)} cm`);
  // dragged away by hand, and let go
  game.reset(); off(); const own = player.step, { x: hx, y: hy, z: hz } = B.pos.clone(), to = hz > 0 ? -1 : 1;
  player.step = () => { camera.position.set(hx, hy + 0.3, hz + to * 2); camera.rotation.set(0, to > 0 ? 0 : Math.PI, 0, 'YXZ'); };
  player.step(); player.held = B; B.rb.setGravityScale(0, true); stretch = 0; watch(3);
  F.check(stretch < 0.12, `pulled by hand, the rope of a hammock stretches by ${(stretch * 100).toFixed(0)} cm`);
  game.drop(); player.step = own; game.reset(); F.check(moved() < 1e-3, 'a reset does not hang the hammocks back');
  // the water carries them, but no further than the ropes let it
  const top = FLOOD.max; for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor && sim.b[c] < 5) sim.h[c] = Math.max(0, top - sim.b[c]);
  stretch = 0; watch(5); const sunk = list.filter((s) => s.B.pos.y < s.B.home.pos[1] + 0.1);
  F.check(!sunk.length && stretch < 0.06, `in ${top} m of water ${sunk.length} of ${list.length} hammocks are not lifted, and a rope stretches by ${(stretch * 100).toFixed(1)} cm`);
  game.reset();
}

// The barred door: stays shut, opens, shuts, stops against people, holds things back and lets water through.
if (does('moving') && game.cell) {
  const { cell } = game, { inside: [a, b, c, d], hinge, leaf, swing } = CELL, away = -Math.sign(Math.sin(swing) * leaf);   // the side it does not open to
  const own = player.step, mid = hinge[1] + leaf / 2, inIt = (p) => p.x > a && p.x < b && p.z > c && p.z < d, side = Math.sign(hinge[0] - (a + b) / 2) || 1;
  game.reset(); off(); run(1); F.check(cell.locked && cell.angle === 0, 'left alone, the cell door does not stay shut');
  game.toggle('cell'); const t = run(6, () => Math.abs(cell.angle - swing) < 0.05); F.check(Math.abs(cell.angle - swing) < 0.05, `the cell door opens to ${cell.angle.toFixed(2)}, not to ${swing}`); F.note('cell opens s', round(t, 1));
  game.toggle('cell'); run(6, () => cell.locked); F.check(cell.locked, `the cell door does not fall shut, it stops at ${cell.angle.toFixed(2)}`);
  // someone stands where it swings
  game.reset(); off(); player.step = () => {}; const spot = { x: hinge[0] - away * 0.45, y: START.pos[1], z: mid }; player.rb.setTranslation(spot, true); game.toggle('cell'); run(4);
  F.check(Math.abs(cell.angle) < Math.abs(swing) - 0.2, 'the cell door swings right through a person'); player.rb.setTranslation({ x: START.pos[0], y: START.pos[1], z: START.pos[2] }, true); player.step = own;
  run(4); F.check(Math.abs(cell.angle - swing) < 0.05, 'the cell door does not open on once the person has left');
  // a crate thrown at it from either side
  for (const s of [-1, 1]) {
    game.reset(); off(); run(0.2); const box = phys.add(new THREE.Group(), { ...PROPS.crate, half: half.get('crate'), pos: [hinge[0] + s * 0.7, 1.1, mid], name: 'crate', spawned: true, vel: { x: -s * 7, y: 0.5, z: 0 } }), was = inIt(box.pos); run(3);
    F.check(inIt(box.pos) === was, `a crate thrown at the shut cell door goes through it: ${place(box)}`);
  }
  // flooded with the door shut: the water is as high on both sides, and nothing that is too wide has changed sides.
  // Where a stairwell climbs over part of the cell (WELL), the space above the treads is outside the cell.
  const stairY = (x, z) => {
    if (!WELL || z < WELL.z0) return 99;
    let low = 99;
    for (const [x0, x1, y0, , z0, z1] of HUNG) if (x >= x0 - 0.05 && x <= x1 + 0.05 && z >= z0 - 0.05 && z <= z1 + 0.05) low = Math.min(low, y0);
    return low;
  };
  const inCell = (p) => inIt(p) && p.y < stairY(p.x, p.z);
  game.reset(); off(); const home = phys.bodies.filter((q) => Math.min(q.half.x, q.half.y, q.half.z) > 0.07).map((q) => [q, inCell(q.pos)]); S.door = true; run(35);
  const lv = (x) => { const o = {}; return sim.sample(x, mid, o).eta; }, gap = Math.abs(lv(hinge[0] - side * 0.8) - lv(hinge[0] + side * 0.8)); F.check(gap < 0.15, `the bars hold back water: ${gap.toFixed(2)} m between both sides`);
  const out = home.filter(([q, was]) => inCell(q.pos) !== was); F.check(!out.length, `went through the bars: ${out.map(([q]) => place(q)).join('; ')}`); game.reset();
}

// Throw things right beside whatever nearly reaches the ceiling, and one of each kind into the open.
if (does('use')) { const spots = [], bad = [], throwOne = (x, y, z, yaw) => {
    game.reset(); off(); S.tool = 3; S.playing = S.lmb = true; player.step = () => { camera.position.set(x, y, z); camera.rotation.set(0, yaw, 0, 'YXZ'); }; player.step(); step(); S.lmb = false;
    const b = phys.bodies.find((c) => c.spawned), roof = b && ceilingAt(b.pos.x, b.pos.z); if (!b) bad.push(`nothing is thrown from ${[x, y, z].map((v) => v.toFixed(1))}`); else if (b.pos.y > roof || b.pos.y < 0) bad.push(`${place(b)}, thrown from ${[x, y, z].map((v) => v.toFixed(1))}, is above the ceiling or under the floor`); };
  for (let x = ROOM.x0 + 0.4; x < ROOM.x1 - 0.3; x += 0.3) for (let z = ROOM.z0 + 0.4; z < ROOM.z1 - 0.3; z += 0.3) {
    const y = sim.b[sim.cell(x, z)]; if (y > 0.9) continue;
    for (let a = 0; a < 8; a++) { const yaw = (a * Math.PI) / 4, p = x - Math.sin(yaw) * 0.8, q = z - Math.cos(yaw) * 0.8; if (p > ROOM.x0 + 0.5 && p < ROOM.x1 - 0.5 && q > ROOM.z0 + 0.5 && q < ROOM.z1 - 0.5 && sim.b[sim.cell(p, q)] > ceilingAt(p, q) - 0.75) spots.push([x, y + 1.6, z, yaw]); }
  }
  const own = player.step, every = Math.ceil(spots.length / 40); for (const p of spots.filter((_, i) => i % every === 0)) throwOne(...p); throwOne(START.pos[0], START.pos[1] + 0.72, START.pos[2], START.yaw); player.step = own;
  F.check(!bad.length, `throwing: ${bad.slice(0, 3).join('; ')}`); }

// The bucket: pours endlessly while held, adds water, stops when released, and resets upright.
if (does('use')) { let landed = 0; const add = sim.addWater;
  const poured = () => { let v = landed; for (let i = 0; i < drops.n; i++) v += drops.d[i * 10 + 8]; return v; };
  sim.addWater = (x, z, v, ...more) => { landed += v; add.call(sim, x, z, v, ...more); };
  game.reset(); off(); game.pick(4); S.playing = S.lmb = true;
  const a = poured(); run(2); const b = poured(); run(2); const c = poured();
  F.check(b - a > 0.15, `pouring from the bucket added only ${(b - a).toFixed(3)} m3 in 2 s`);
  F.check(c - b > 0.15, `the bucket ran dry: only ${(c - b).toFixed(3)} m3 in the next 2 s`);
  S.lmb = false; run(1.5); const d = poured(); run(1.5); const e = poured();
  F.check(e - d < 0.005, `after releasing the bucket ${(e - d).toFixed(3)} m3 still poured`);
  sim.addWater = add; S.playing = false; game.reset(); F.check(now.bucket === 0, `reset left bucket tilt at ${now.bucket}`); }

// A swimmer whom the water leaves on, under or beside open steps and shelves.
game.reset(); off(); run(0.2);
if (does('use')) { const tight = () => {
    let d = 0; phys.world.forEachCollider((c) => { if (!c.parent()) d = Math.min(d, player.col.contactCollider(c, 0)?.distance ?? 0); });
    return d < -0.02;
  };
  const open = HUNG.filter(([a, b, , , c, d]) => b - a > 0.15 && d - c > 0.15), every = Math.ceil(open.length / 25);
  for (const [a, b, y0, y1, c, d] of open.filter((_, i) => i % every === 0)) {
    for (const y of [y1 + 0.3, y0 - 0.3]) for (const k of [0.25, 0.75]) {
      const p = { x: a + (b - a) * k, y, z: c + (d - c) * k };
      if (p.y < 0.3 || p.y > ceilingAt(p.x, p.z) - 0.3) continue;
      player.reset(); player.setSwim(true, player.rb.translation()); player.rb.setTranslation(p, true);
      phys.world.step(); if (tight()) continue;
      swam = true; run(0.4);
    }
  }
  game.reset(); }
// Watched during every step, so every part answers for its own.
F.check(!wedged.size, `standing up from swimming, the player ends up inside the room, ${[...wedged].slice(0, 3).map(([p, d]) => `${Math.round(-d * 100)} cm deep at ${p}`).join('; ')}, ${wedged.size} times in all`);
F.check(!frozen, `the physics gave up on the player's body at ${frozen}: they can never move again`);

// Things wedged against the player: walking or swimming into one, nobody shoves it faster than they move themselves.
game.reset(); off(); player.reset();
if (does('use')) { let seed = 7, worst = 0, what = ''; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32, zero = { x: 0, y: 0, z: 0 };
  const still = (b) => { b.rb.setLinvel(zero, true); b.rb.setAngvel(zero, true); };
  for (const name of [...new Set(TOSS)]) for (let i = 0; i < 60; i++) {
    player.reset(); if (i % 2) player.setSwim(true, player.rb.translation());
    const p = player.rb.translation(), a = rnd() * 6.28, d = 0.15 + rnd() * 0.35, rot = [rnd() * 6, rnd() * 6, rnd() * 6];
    const pos = [p.x + Math.cos(a) * d, p.y + (rnd() - 0.5) * (i % 2 ? 0.4 : 1.4), p.z + Math.sin(a) * d];
    const b = phys.add(new THREE.Group(), { ...PROPS[name], name, half: half.get(name), pos, rot, spawned: true });
    phys.world.timestep = 1e-6; phys.world.step(); still(b);   // the engine takes note of where it is
    player.vel.set((rnd() - 0.5) * 5, (rnd() - 0.5) * 3, (rnd() - 0.5) * 5); const own = player.vel.length(); player.step(DT, {});
    const v = b.rb.linvel(), over = Math.hypot(v.x, v.y, v.z) - own; if (!(over <= worst)) { worst = over; what = name; }
    phys.remove(b);
  }
  F.check(worst < 1, `the player shoves a ${what} wedged against them to ${worst.toPrecision(2)} m/s more than they move themselves`);
  game.reset(); }
// A drop shares its speed with the spot it hits. It never knocks that spot away faster than it came:
// then the next drop would hit harder, and a boat under the hose would end up in the ceiling.
if (does('use')) {
  let seed = 11; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32 - 0.5;
  const hit = new THREE.Vector3(), dir = new THREE.Vector3(), arm = new THREE.Vector3(), over = new Map();
  for (const name of new Set([...LAYOUT.map(([k]) => k), ...TOSS])) {
    const b = phys.add(new THREE.Group(), { ...PROPS[name], half: half.get(name), name, pos: [0, 1, 0] });
    b.rb.recomputeMassPropertiesFromColliders(); let most = 0;
    for (let k = 0; k < 200; k++) {
      b.rb.setLinvel({ x: 0, y: 0, z: 0 }, true); b.rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
      hit.set(rnd() * 2, rnd() * 2, rnd() * 2).multiply(b.half).applyQuaternion(b.quat).add(b.pos);
      dir.set(rnd(), rnd(), rnd()).normalize(); arm.copy(hit).sub(b.rb.worldCom());
      b.push(...hit, dir.x * 6, dir.y * 6, dir.z * 6, 0.05);
      const speed = new THREE.Vector3().copy(b.rb.angvel()).cross(arm).add(b.rb.linvel()).dot(dir);
      most = Math.max(most, speed / 6);
    }
    if (most > 1.001) over.set(name, most);
    phys.remove(b);
  }
  const far = [...over].sort((p, q) => q[1] - p[1]).map(([n, v]) => `${n} ${v.toFixed(1)}x`);
  F.check(!far.length, `a drop knocks these away faster than it came: ${far.join(', ')}`);
}

// The taps a player places. After all else: they take numbers from Math.random.
if (does('use')) {
  const { SPIGOT } = await import('../src/spigot-params.js'), { spigots } = game, own = player.step, dir = new THREE.Vector3(), v = new THREE.Vector3();
  const look = (p, yaw, pitch) => { player.step = () => { camera.position.set(...p); camera.rotation.set(pitch, yaw, 0, 'YXZ'); camera.updateMatrixWorld(); }; player.step(); };
  const at = (t) => { v.set(0, 0.015, 0.05).multiplyScalar(SPIGOT.scale).applyQuaternion(t.quat).add(t.pos).sub(t.eye); look(t.eye.toArray(), Math.atan2(-v.x, -v.z), Math.asin(v.y / v.length())); };
  const start = () => { game.reset(); off(); game.pick(5); S.playing = true; };
  // Everything that a tap has let out: landed, still in the air, or kept until the next drop leaves.
  let landed = 0; const add = sim.addWater; sim.addWater = (x, z, q, ...more) => { landed += q; add.call(sim, x, z, q, ...more); };
  const came = (t) => { const all = () => landed + dropVol() + spigots.list.reduce((a, q) => a + q.owed, 0), a = all(); run(t); return all() - a; };
  // What they should have let out in one step after the other, worked out from how far each is open.
  const due = (t) => { let asked = 0; const was = spigots.step; spigots.step = (dt, ear) => { was.call(spigots, dt, ear); for (const q of spigots.list) asked += SPIGOT.flow * q.open ** SPIGOT.gamma / (1 + sim.filling.vis / 3 * SPIGOT.viscDrag) * dt; }; const got = came(t); delete spigots.step; return [got, asked]; };
  const exact = (when, t) => { const [got, asked] = due(t); F.check(asked > 0.001 && Math.abs(got - asked) < asked * 0.005 + 1e-5, `${when}: the placed taps should let out ${(asked * 1000).toFixed(1)} l, but ${(got * 1000).toFixed(1)} l came`); };

  // Looks all round from two places, up and down, and puts a tap wherever one can go.
  const eyes = [[START.pos[0], START.pos[1] + 0.72, START.pos[2]], [PROBE[0], Math.max(PROBE[1], sim.b[sim.cell(PROBE[0], PROBE[2])] + 0.4), PROBE[2]]], views = [];
  for (const p of eyes) for (const pitch of [-0.25, 0.5, -0.9]) for (let a = 0; a < 8; a++) views.push([p, a * Math.PI / 4 + 0.2, pitch]);
  const put = (n, seen = views) => { const list = []; for (const q of seen) {
    if (list.length >= n) break; look(...q); camera.getWorldDirection(dir); const hit = phys.surface(camera.position, dir, 2.8), had = spigots.made;
    game.press(); if (spigots.made === had) continue; const t = spigots.list.at(-1); t.eye = camera.position.clone(); t.view = q; list.push(t);
    // Wherever it is: the barrel level, the mouth below it, and its pipe comes from where one looked.
    const z = new THREE.Vector3(0, 0, 1).applyQuaternion(t.quat), flat = hit && Math.abs(hit.normal.y) > 0.5, down = spigots.mouth(t.pos, t.quat, new THREE.Vector3()).y < t.pos.y;
    F.check(Math.abs(z.y) < 1e-3 && down, `a tap at ${t.pos.toArray().map((c) => c.toFixed(2)).join(', ')} does not stick out level and pour down`);
    const foot = t.pipe && t.pos.clone().addScaledVector(z, -0.026 * SPIGOT.scale); if (foot) foot.y += t.pipe.hang ? t.pipe.length : -t.pipe.length;
    if (hit) F.check(!!t.pipe === flat && (!foot || foot.distanceTo(hit.point) < 1e-3), 'the pipe of a placed tap does not start on the surface');
    if (hit?.collider.handle === phys.door.handle) F.check(false, 'a tap can be put on the door, which moves');
  } return list; };
  start(); const most = SPIGOT.maxTaps, all = put(most); F.check(all.length >= 3, `only ${all.length} taps can be placed from ${eyes.map((p) => p.map((c) => round(c))).join(' and ')}`); F.note('taps placed', all.length);
  // Is each mouth where water can come out, and not in something solid?
  phys.world.step(); const stuck = all.filter((t) => { const m = spigots.mouth(t.pos, t.quat, new THREE.Vector3()); let solid = false;
    phys.world.intersectionsWithPoint(m, (c) => { solid = c.collisionGroups() !== 0 && c.parent()?.handle !== player.rb.handle; return !solid; });
    return solid || m.x < ROOM.x0 || m.x > DOOR.end || m.z < ROOM.z0 || m.z > ROOM.z1 || m.y < 0 || m.y > ceilingAt(m.x, m.z); });
  F.check(!stuck.length, `the mouth of a placed tap is inside something: ${stuck.map((t) => t.pos.toArray().map((c) => c.toFixed(2)).join(', ')).join('; ')}`);
  if (all.length) {
    exact('open', 1);
    // One of them in the crosshair: E shuts it, all the way, and opens it as far as it was. X takes it out.
    const t = all.at(-1); for (const q of all) if (q !== t) spigots.remove(q); at(t); step(); F.check(game.looked() === 'spigot' && spigots.at === t, `looking at a placed tap, the game sees ${game.looked()}`);
    game.turn(-0.4); F.check(Math.abs(t.target - 0.6) < 1e-6, `turned back by 0.4, a tap is ${t.target} open`); run(1); exact('turned down', 0.6);
    game.toggle('spigot'); run(1.5); const shut = came(1); F.check(!t.target && shut < 1e-4, `a tap that was shut still lets out ${(shut * 1000).toFixed(2)} l in 1 s`);
    game.toggle('spigot'); F.check(Math.abs(t.target - 0.6) < 1e-6, `opened again, a tap is ${t.target} open, it was 0.6`); game.turn(1); F.check(t.target === 1, `turned all the way, a tap is ${t.target} open`);
    // Water over its mouth, then as high as pipes may fill the room.
    const fill = (y) => { for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor && sim.b[c] < 5) sim.h[c] = Math.max(0, y - sim.b[c]); };
    const mouth = spigots.mouth(t.pos, t.quat, new THREE.Vector3()).y, up = Math.min(mouth + 0.15, FLOOD.pipe - 0.1);
    if (!t.body) { fill(up); run(0.1); exact(up > mouth ? 'under water' : 'over deep water', 0.4); }
    fill(FLOOD.pipe + 0.06); run(0.2); const more = came(0.5); F.check(more < 1e-4, `a placed tap should stop at ${FLOOD.pipe} m, but ${(more * 1000).toFixed(1)} l more came`);
    start(); step();   // what floated here a moment ago is back in its place for the eye only after a step
    const [again] = put(1, [t.view]); if (again) { at(again); F.check(game.unscrew() && !spigots.list.length, 'X does not take out the tap in the crosshair'); }
    // One more than there may be: the oldest goes.
    start(); SPIGOT.maxTaps = 2; const few = put(3); SPIGOT.maxTaps = most;
    F.check(few.length < 3 || (spigots.list.length === 2 && !spigots.list.includes(few[0]) && spigots.list.includes(few[2])), `with room for 2 taps, ${spigots.list.length} are left of 3, and the oldest is ${spigots.list.includes(few[0]) ? 'still there' : 'gone'}`);
  }
  // One on a thing goes where that goes, and is gone when the thing is.
  let box = null, on = null; for (let a = 0; a < 8 && !on; a++) {
    start(); const yaw = START.yaw + a * Math.PI / 4, [x, y, z] = eyes[0]; look(eyes[0], yaw, -0.25); camera.getWorldDirection(dir).multiplyScalar(0.8);
    box = phys.add(new THREE.Group(), { ...PROPS.crate, half: half.get('crate'), pos: [x + dir.x, y + dir.y, z + dir.z], rot: yaw, name: 'crate', spawned: true }); phys.world.step(); phys.sync(box);
    game.press(); if (spigots.list[0]?.body === box) [on] = spigots.list;
  }
  if (F.check(on, 'no tap can be put on a crate in front of the player')) {
    const place = () => v.copy(on.pos).sub(box.pos).applyQuaternion(box.quat.clone().invert()).clone(), a = place(), from = box.pos.clone(); run(1);
    F.check(box.pos.distanceTo(from) > 0.05 && place().distanceTo(a) < 0.002, `a crate falls ${box.pos.distanceTo(from).toFixed(2)} m, and the tap on it comes ${(place().distanceTo(a) * 100).toFixed(1)} cm away from its place`);
    phys.remove(box); step(); F.check(!spigots.list.length, 'a tap stays in the air when the thing it was on is gone');
  }
  start(); put(2); run(0.3); game.reset(); const left = spigots.list.length; off(); S.tool = 1; const rest = came(0.5);
  F.check(!left && !spigots.aim && !spigots.loud && rest < 0.002, `after a reset there are ${left} taps, and ${(rest * 1000).toFixed(1)} l come out`);
  sim.addWater = add; player.step = own; S.playing = false; game.reset();
}

// The gaps around the shut door.
if (does('leak')) {
  const { GAPS, SEAMS } = await import('../src/seams-params.js'), { through } = await import('../src/seams.js');
  const { LIQUIDS } = await import('../src/config.js'), { seams } = game, high = FLOOD.behind, N = NX * NZ;
  const grid = () => { let v = 0; for (let c = 0; c < N; c++) v += sim.h[c]; return v * DX * DX; };
  const all = () => water() + dropVol() + seams.owed;
  // What is put in or taken out by anything else than the gaps.
  let other = 0, filled = 0; const counted = (o, name, f) => { const was = o[name]; o[name] = (...a) => { const v = grid(), r = was.apply(o, a); f(grid() - v); return r; }; return () => { o[name] = was; }; };
  const undo = [counted(sim, 'applyDisplacement', (v) => { other += v; }), counted(sim, 'fillCorridor', (v) => { filled += v; }), counted(seams, 'level', (v) => { filled += v; })];
  const start = (...on) => { seams.stand(high); game.reset(); off(); for (const g of on) seams.open[g] = true; other = filled = 0; };
  const fill = (y) => { for (let c = 0; c < N; c++) if (c % NX < sim.iDoor && sim.b[c] < 5) sim.h[c] = Math.max(0, y - sim.b[c]); };
  const sound = (when) => F.check([sim.h, sim.u, sim.w].every((a) => a.every(Number.isFinite)) && sim.h.every((h) => h >= 0), `${when} the water has invalid numbers`);

  start(); F.check(!GAPS.some((g) => seams.open[g]), 'the door leaks from the start'); run(1); F.check(!seams.ready && !seams.loud, 'a tight door does work for its gaps');
  // Each on its own, and all of it arrives: what the passage was given is in the room or on its way.
  const flows = {};
  for (const g of GAPS) {
    start(g); run(0.5); const a = all(), b = other, f = filled; run(3); const got = all() - a - (other - b), gave = filled - f; flows[g] = (got / 3) * 1000;
    const due = g !== 'over' || high > DOOR.y1 + 0.02; F.check(due ? got > 0.001 : Math.abs(got) < 0.001, `in 3 s ${(got * 1000).toFixed(1)} l come ${g} the door`);
    F.check(Math.abs(got - gave) < Math.max(0.004, gave * 0.03), `${g} the door the passage gives ${(gave * 1000).toFixed(1)} l, but ${(got * 1000).toFixed(1)} l arrive`);
    const others = GAPS.filter((q) => q !== g && seams.flow[q]); F.check(!others.length, `with only ${g} open it comes ${others.join(' and ')} too`); sound(`leaking ${g} the door`);
  }
  // A slit as in the books: 0.6 of the free fall, over the whole width.
  const book = 0.6 * (SEAMS.under / 1000) * Math.sqrt(2 * 9.81 * (high - DOOR.y0)) * (sim.jd1 - sim.jd0) * DX * 1000;
  F.check(Math.abs(flows.under / book - 1) < 0.15, `under the door come ${flows.under.toFixed(1)} l/s, a slit like that gives ${book.toFixed(1)}`);
  F.note('leaks l/s', round(GAPS.reduce((v, g) => v + flows[g], 0), 0));
  // Filled just short of the height the door stops at: it goes on a little, and no higher.
  start(...GAPS); fill(FLOOD.door - 0.02); run(6); F.check(sim.level < FLOOD.door + 0.06, `the leaks fill the room to ${sim.level.toFixed(2)} m, they should stop at ${FLOOD.door} m`); sound('leaking into a full room');
  // Nearly nothing behind the door: now the room runs out.
  // Not where the door is above all the water there can be.
  const up = Math.min(FLOOD.door, DOOR.y0 + 1); if (up > DOOR.y0 + 0.2) { start(...GAPS); seams.stand(DOOR.y0 + 0.02); fill(up); run(0.5); const a = all(), b = other; run(4); const gone = a - all() + other - b;
  F.check(gone > 0.01, `with ${(up - DOOR.y0).toFixed(1)} m in the room and nothing behind the door only ${(gone * 1000).toFixed(1)} l leak out in 4 s`); F.check(seams.flow.under < 0 && seams.flow.sides < 0, 'it does not leak out both under the door and at its sides'); sound('leaking out'); }
  // The door works as ever, and no gap matters while it is open.
  start(...GAPS); S.door = true; run(4); F.check(sim.volume > 1 && !seams.spots.length, `with its gaps open the door lets in only ${sim.volume.toFixed(2)} m3 in 4 s`); S.door = false; run(DOOR.lift ? 4 : 2); F.check(seams.flow.under !== 0, 'shut again, the door does not leak any more'); sound('opening a leaking door');
  // Thick things come slowly, loose ones not at all.
  const speed = (id) => { const l = LIQUIDS.find((q) => q.id === id); return through(1, 0.008, { vis: 3 * l.visc, hold: l.hold, other: true }); };
  const order = ['water', 'mud', 'slime', 'honey'].map(speed); F.check(order[0] > order[1] && order[1] > order[2] && order[2] > order[3] && order[3] > 0, `through a gap go water, mud, slime and honey at ${order.map((v) => v.toFixed(3)).join(', ')} m/s`);
  const pour = (id, t) => { start(...GAPS); game.fill(LIQUIDS.findIndex((l) => l.id === id)); const v = all(), o = other; run(t); return all() - v - (other - o); };
  const honey = pour('honey', 3), earth = pour('earth', 1), paste = pour('toothpaste', 3); pour('paint', 1);
  const { line } = sim.filling, behind = seams.cells.filter((c) => line[c] > DOOR.y0 + 0.1).length; game.fill(0);
  F.check(!behind, 'what stands behind the shut door stains the front of it');
  F.check(honey > 0 && honey * 1000 < flows.under, `${(honey * 1000).toFixed(2)} l of honey leak in 3 s`); F.check(Math.abs(earth) < 0.001, `${(earth * 1000).toFixed(1)} l of earth leak in`); F.check(paste < 0.3, `toothpaste swells again on its way through a gap: ${(paste * 1000).toFixed(0)} l in 3 s`);
  start(...GAPS); run(0.5); game.reset(); off(); const still = all(), o = other; run(1); F.check(!GAPS.some((g) => seams.open[g]) && all() - still - (other - o) < 0.002, 'a reset does not stop the leaks');
  for (const u of undo) u(); game.reset();
}

console.log(JSON.stringify(F));
