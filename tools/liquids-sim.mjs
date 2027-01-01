// Pours one liquid in the lab without a browser and measures how it behaves. One process per liquid.
//   node tools/liquids-sim.mjs water beerbar      the same liquid in a room that floods with another one
//   node tools/liquids-sim.mjs slime      prints one line of JSON: { job, passed, fails, notes }
// Every expectation follows from the numbers in src/liquids.js, so it holds after they are changed.
import fs from 'node:fs';
import path from 'node:path';

const [, , id, own] = process.argv;                     // own: a room that floods with something else, instead of the lab
const at = own ?? 'lab'; globalThis.location = { search: `?room=${at}&prop=crate&lite=0`, href: `http://localhost/?room=${at}` };
globalThis.matchMedia = () => ({ matches: true });
// Only now: the lab reads what to put in it from the address as soon as it loads.
const { ROOT, Findings, round } = await import('./lib/util.mjs'), F = new Findings(`liquid ${id}${own ? ` in ${own}` : ''}`);
let s = 7; Math.random = () => {
  s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const src = (f) => import(path.join(ROOT, 'src', f));
const THREE = await import('three'), { DX, NX, ROOM, START, LIQUID, LIQUIDS } = await src('config.js'), { WaterSim } = await src('water-sim.js');
const { Physics } = await src('physics.js'), { createGame } = await src('game.js');
const { PROPS } = await src('props.js'), SIZES = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/prop-sizes.json'), 'utf8'));
const k = LIQUIDS.findIndex((l) => l.id === id), L = LIQUIDS[k]; if (!L) { console.error(`Not in src/liquids.js: ${id}`); process.exit(2); }

const DT = 1 / 30, sim = new WaterSim(), phys = await Physics.create(sim), { filling } = sim;
const camera = new THREE.PerspectiveCamera(), nozzle = new THREE.Object3D(); camera.add(nozzle);
const quiet = { start() {}, splash() {}, knock() {}, bell() {} };
const prop = (name) => ({ mesh: new THREE.Group(), half: new THREE.Vector3(...SIZES[name]) });
const look = { door: new THREE.Object3D(), valve: new THREE.Object3D(), prop };
const game = createGame({ sim, phys, room: look, camera, sound: quiet, nozzle }), { S, player, drops } = game;
let eye = [0, 1.6, 2.4, 0, -0.75];
player.step = () => { camera.position.set(...eye.slice(0, 3)); camera.rotation.set(eye[4], eye[3], 0, 'YXZ'); };

const step = () => { game.tick(DT); drops.splats.length = phys.splats.length = 0; };
const run = (t) => { for (let i = Math.round(t / DT); i > 0; i--) step(); };
const pour = (t, kind, tool = 1) => { game.fill(kind); game.pick(tool); S.playing = S.lmb = true; run(t); S.lmb = false; };
const inRoom = (fn) => { let v = 0; for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor) v += fn(c); return v; };
// What was poured: the gas in something that swells does not count.
const gas = () => (filling.rise ? inRoom((c) => filling.rise.air[c]) * DX * DX : 0), water = () => inRoom((c) => sim.h[c]) * DX * DX - gas(), falling = () => { let v = 0; for (let i = 0; i < drops.n; i++) v += drops.d[i * 10 + 8]; return v; };
const wetArea = () => inRoom((c) => (sim.h[c] > 0.004 ? 1 : 0)) * DX * DX, foam = () => inRoom((c) => (sim.h[c] > 0.004 ? Math.min(1, sim.foam[c]) : 0)) * DX * DX;
const sane = (when) => {
  F.check([sim.h, sim.u, sim.w].every((a) => a.every(Number.isFinite)), `${when}: invalid numbers in the water`);
};
const dirt = () => (filling.floor ? [filling.floor, ...filling.walls].reduce((v, A) => { for (let i = 3; i < A.length; i += 4) v += A[i]; return v; }, 0) : 0);
if (own) {
  // The room's own liquid is the first and chosen at the start; this one takes its place, all of it.
  F.check(LIQUIDS[0].id === LIQUID.id && S.liquid === 0 && k > 0, `${own} should start with ${LIQUID.id}`);
  eye = [START.pos[0], 1.6, START.pos[2], START.yaw, -0.7];
  game.reset(); for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor && sim.b[c] < 1) sim.h[c] = Math.max(sim.h[c], 0.2);
  run(0.3); pour(1, 0); run(0.5); F.check(!filling.on && !filling.stained, `the hose with ${LIQUID.id} brings something else`);
  const before = water(); game.fill(k); F.check(water() === before && filling.now === k, `choosing ${L.name} does not change what is there, or changes how much`);
  run(1); sane('changed'); if (!L.stain) F.check(dirt() === 0, `${L.name} leaves stains`);
  game.fill(0); run(1); F.check(!filling.on && dirt() === 0, `${LIQUID.id} does not come back`);
  console.log(JSON.stringify(F)); process.exit(0);
}
const crate = phys.bodies.find((b) => b.name === 'crate'), away = () => { crate.rb.setTranslation({ x: -3.4, y: 0.3, z: 2.4 }, true); };

// --- on a dry floor: it all lands, stays what it is, and spreads as far as something this thick can
game.reset(); away(); run(0.5); pour(3, k); run(1);
const total = water() + falling(); F.check(total > 0.15, `3 s of the hose gave only ${total.toFixed(3)} m3`);
sane('poured out'); F.note('area m2 after 1 s', round(wetArea(), 1)); const froth = foam(); F.note('foam m2', round(froth, 1));
run(5); const area = wetArea(), deep = sim.meanDepth; F.note('after 6 s', round(area, 1)); F.note('cm deep', round(deep * 100, 1)); F.note('foam then', round(foam(), 1));
if (L.visc > 0.01) F.check(area < 14, `something as thick as ${L.name} has run over ${area.toFixed(1)} m2 in 6 s`);
else if (!L.hold) F.check(area > 16, `${L.name} is as thin as water, but covers only ${area.toFixed(1)} m2`);
if (L.hold) F.check(deep > 0.012, `${L.name} should stand up by itself, but is ${(deep * 100).toFixed(1)} cm deep`);
if (L.fade < 0.2) F.check(foam() > 0.3 * froth && froth > 1, `the head of ${L.name} should last, it went from ${froth.toFixed(1)} to ${foam().toFixed(1)} m2 in 5 s`);
if (L.fade > 0.7) F.check(foam() < 0.35 * froth + 0.3, `the foam of ${L.name} should be gone, ${foam().toFixed(1)} of ${froth.toFixed(1)} m2 are left`);

// --- stains: they stay when it is gone, and water takes them off
const dirty = () => inRoom((c) => filling.floor?.[c * 4 + 3] ?? 0) * DX * DX;
S.drain = true; run(12); S.drain = false; const stain = dirty(); if (k) F.note('stain m2', round(stain, 1));
if (k) {
  F.check(stain > 0.5 * L.stain.cover * Math.min(area, 8), `${L.name} left a stain of only ${stain.toFixed(2)} m2`);
  game.fill(0); run(0.1); F.check(dirty() > stain * 0.9, 'the stain goes at once when water is chosen');
  for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor && sim.b[c] < 1) sim.h[c] = Math.max(sim.h[c], 0.3);
  S.door = true; run(6); S.door = false; F.note('after washing', round(dirty(), 1));
  F.check(dirty() < stain * 0.5, `after a flood of water ${dirty().toFixed(2)} of ${stain.toFixed(2)} m2 of stain are left`);
  run(25); F.check(dirt() === 0 && !filling.stained, `half a minute of water later ${dirt().toFixed(1)} is left, and stains are still worked out`);
}
// on the wall: it sticks to where it was sprayed, and the hose with water cleans it
// Above half a metre: the puddle at its foot has a line of its own.
const wall = () => { let v = 0; const A = filling.walls?.[2]; if (A) for (let i = 20 * NX * 4 + 3; i < A.length; i += 4) v += A[i]; return v; };
if (k) {
  game.reset(); away(); eye = [-2.6, 1.6, -1, 0, -0.1]; run(0.2); pour(1.5, k); run(1); const on = wall();
  F.check(on > 25 * L.stain.cover, `sprayed at the wall, ${L.name} leaves ${on.toFixed(0)}`); pour(4, 0); run(0.5);
  F.check(wall() < on * 0.6, `4 s of water at the wall leave ${wall().toFixed(0)} of ${on.toFixed(0)}`);
}

// --- another choice changes all of it at once, and none of it gets lost
if (k) {
  const level = (n) => { for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor && sim.b[c] < 1) sim.h[c] = n; };
  game.fill(0); game.reset(); level(0.9); crate.rb.setTranslation({ x: 0, y: 1.2, z: 0 }, true); run(5);
  const before = water(), sunk = () => { let v = 0; for (let i = 0; i < 60; i++) { step(); v += crate.wet / 60; } return v; }, was = sunk();
  F.check(!filling.on && !filling.stained, 'water alone keeps the liquids busy');
  game.fill(k); const o = {}, deeper = LIQUIDS[0].dens / L.dens; F.check(water() > 0.99 * before && [-3, 0, 3].every((x) => sim.sample(x, 1, o).dens === L.dens), `the water does not turn into ${L.name} everywhere`);
  run(4); if (!L.loose) {
  const now = sunk(), due = Math.min(1, was * deeper);   // what is heavier than the liquid lies all the way under
  F.check(Math.abs(now - due) < 0.06, `the crate was ${Math.round(was * 100)} % under in water and is ${Math.round(now * 100)} % in ${L.name}, it should be ${Math.round(due * 100)} %`);
  }
  F.check(Math.abs(water() - before) < 0.01 * before, `${(before * 1000).toFixed(0)} l of water became ${(water() * 1000).toFixed(0)} l of ${L.name}`); sane('changed');
  game.fill(0); run(1); F.check(!filling.on && sim.sample(0, 1, o).dens === 1, 'it does not turn back into water');
}

// --- floating: a crate lies as deep as its weight and the liquid say
game.fill(k); game.reset();
for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor && sim.b[c] < 1) sim.h[c] = 0.9;
crate.rb.setTranslation({ x: 0, y: 1.2, z: 0 }, true); run(6);
let under = 0; for (let i = 0; i < 60; i++) { step(); under += crate.wet / 60; }
if (!L.loose) { const want = Math.min(1, PROPS.crate.rel / L.dens); F.note('crate under %', round(under * 100, 0)); F.check(Math.abs(under - want) < 0.12, `a crate floats ${Math.round(under * 100)}% under, with this weight it should be ${Math.round(want * 100)}%`); }
if (k) F.check(crate.coat?.a[3] > L.stain.cover * 0.7, 'the crate that floated in it has no stain');

// --- a person: swims in what carries them, and walks on the floor through foam
{
  const tall = L.loose ? 1.2 : 1.7;               // on top of a heap there must be room under the ceiling
  const still = player.step; delete player.step; game.fill(k); game.reset();
  for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor && sim.b[c] < 1) sim.h[c] = tall;
  run(3); const { y } = player.rb.translation(), swims = L.dens > 0.5 && !L.loose;
  F.check(player.swim === swims, `in ${tall} m of ${L.name} a person should ${swims ? 'swim' : 'stand on the floor'}`);
  if (L.loose) F.check(y > tall + 0.86 - L.loose - 0.15, `a person buried in ${L.name} does not get up on it, but stands ${(y - 0.86).toFixed(2)} m above the floor`);
  else if (!swims) F.check(y < 1, `in ${L.name} a person hangs ${(y - 0.86).toFixed(2)} m above the floor`);
  player.step = still;
}

// --- earth and snow: things get buried and stay, what falls on top lies there, and only the bucket pours
if (L.loose) {
  const level = (n) => { for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor && sim.b[c] < 1) sim.h[c] = n; };
  const half = SIZES.crate[1], at = () => crate.rb.translation(), sink = L.loose * 1.5 + 0.06;
  game.fill(k); game.reset(); crate.rb.setTranslation({ x: 0, y: half + 0.02, z: 0 }, true); run(1); const a = at();
  for (let i = 1; i <= 9; i++) { level(i * 0.1); run(0.3); } run(3); const b = at();
  const moved = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); F.note('buried crate moved m', round(moved, 3));
  F.check(moved < 0.03, `a crate buried in ${L.name} moved ${moved.toFixed(2)} m, it should stay`);
  crate.rb.setTranslation({ x: 0, y: 2, z: 0 }, true); run(4); const c = at(), into = sim.sample(c.x, c.z, {}).eta - (c.y - half);
  F.note('dropped crate deep m', round(into, 3)); run(3);
  F.check(into > 0 && into < sink, `a crate dropped on ${L.name} is ${into.toFixed(2)} m deep in it, at most ${sink.toFixed(2)} is right`);
  F.check(Math.abs(at().y - c.y) < 0.01, `a crate on ${L.name} keeps sinking or rising`);
  game.pick(4); game.pick(1); F.check(S.tool === 4, `the hose can be taken with ${L.name}`);
  for (const s of ['pipe', 'door', 'drain']) { game.toggle(s); F.check(!S[s], `${s} opens with ${L.name}`); }
  game.fill(0); game.toggle('door'); game.pick(1); game.fill(k); run(0.1);
  F.check(!S.door && S.tool === 4, `the door stays open or the hose in hand when ${L.name} is chosen`);
}

// --- what swells: a little of it becomes a lot, in a round heap, and then sinks down, but not to nothing
if (L.rise) {
  const { times, speed, settle, rest } = L.rise, all = () => water() + gas();
  game.fill(k); game.reset(); away(); run(0.2); for (let i = 0; i < 20; i++) sim.addWater(0, 0, 0.002);
  const put = water(), raw = () => inRoom((c) => filling.rise.raw[c]) * DX * DX; F.check(Math.abs(all() - put) < 1e-6, `${L.name} has swollen before it had time to`);
  let peak = 0, at = 0; for (let t = 0; t < 12 / speed; t += DT) { step(); if (all() > peak) { peak = all(); at = t; } }
  const a = settle, b = speed, when = Math.log(b / a) / (b - a), most = put * (1 + (times - 1) * Math.exp(-a * when) * 1.1), least = put * (1 + (times - 1) * Math.exp(-a * when) * 0.85);
  F.note('swells to', round(peak / put, 1)); F.note('after s', round(at, 1)); F.check(peak > least && peak < most, `${(put * 1000).toFixed(0)} l of ${L.name} became ${(peak * 1000).toFixed(0)} l, it should be about ${((least + most) * 500).toFixed(0)}`);
  F.check(raw() < 0.01 * put, `${L.name} has not finished after ${round(12 / speed, 0)} s`);
  sim.pack(); const odd = sim.texB.reduce((n, v) => n + (Number.isFinite(v) ? 0 : 1), 0); F.check(!odd, `${odd} invalid numbers in what the picture is drawn from`);
  // As far along the axes as across them: how far it reaches, in cells, both ways.
  const on = (i, j) => sim.h[sim.cell(0, 0) + i + j * NX] > 0.03, reach = (p, q) => { let n = 0; while (n < 60 && on(p * n, q * n)) n++; return n * Math.hypot(p, q); };
  const flat = [[1, 0], [-1, 0], [0, 1], [0, -1]].map((d) => reach(...d)), slant = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map((d) => reach(...d)), sum = (l) => l.reduce((p, q) => p + q, 0);
  const round4 = sum(slant) / sum(flat); F.note('roundness', round(round4, 2)); F.check(round4 > 0.8 && round4 < 1.25, `a heap of ${L.name} is not round: aslant it reaches ${round4.toFixed(2)} times as far as straight on`);
  // Only the gas leaves from here on: the heap lies still, so the flow need not be worked out for a minute and a half.
  for (let t = 0; t < 4 / settle; t += DT) sim.grow(DT); run(0.5); const end = all() / put, due = 1 + (times - 1) * rest; F.note('sinks to', round(end, 1));
  F.check(end > due * 0.95 && end < due + (times - 1) * 0.12, `${L.name} sinks to ${end.toFixed(1)} times what was poured, it should be a little over ${due.toFixed(1)}`);
  F.check(Math.abs(water() - put) < 0.01 * put, `swelling loses ${L.name}: ${(put * 1000).toFixed(1)} l became ${(water() * 1000).toFixed(1)} l without the gas`); sane('swollen');
  // Full to the top it stops: nothing goes through the ceiling.
  game.reset(); for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor && sim.b[c] < 1) { sim.h[c] = 1; filling.rise.raw[c] = 1; }
  run(6); const top = Math.max(...sim.h.map((h, c) => (c % NX < sim.iDoor && sim.b[c] < 1 ? sim.b[c] + h : 0))); F.check(top < ROOM.h + 0.02, `${L.name} swells through the ceiling, up to ${top.toFixed(2)} m`); game.reset();
}

// --- a reset cleans everything up, but keeps the choice
game.fill(k); pour(1, k, 4); F.check(filling.now === k && water() > 0.03, 'the bucket pours something else'); game.reset(); // before a step: the reservoir behind the door stains its own floor
F.check(dirt() === 0, 'a reset does not clean the room');
run(0.1);
F.check(water() < 0.01 && !crate.coat && S.liquid === k && filling.now === k, 'after a reset there is still something of it left, or another liquid is chosen');
// --- the tap a player places: what is thick comes out slower, and earth and snow shut it
{
  const { SPIGOT } = await src('spigot-params.js'), { spigots } = game;
  const let1 = () => { const all = () => water() + falling() + spigots.list.reduce((v, q) => v + q.owed, 0), a = all(); run(1); return all() - a; };
  game.fill(0); game.reset(); away(); run(1); eye = [0, 1.1, 1.6, Math.PI, 0]; player.step(); game.pick(5); game.press();
  const [t] = spigots.list, given = SPIGOT.flow; if (F.check(t, 'no tap can be put on the wall of the lab')) {
    run(1.5); const plain = let1(); F.check(Math.abs(plain - given) < 0.02 * given, `a tap lets out ${(plain * 1000).toFixed(1)} l of water in 1 s, it should be ${(given * 1000).toFixed(1)}`);
    game.fill(k); run(1);
    if (L.loose) {
      F.check(!t.target && S.tool !== 5, `with ${L.name} chosen a tap stays open, or the next one in hand`);
      const none = let1(); F.check(Math.abs(none) < 1e-4, `${(none * 1000).toFixed(1)} l of ${L.name} come out of a tap in 1 s`);
      game.pick(5); F.check(S.tool !== 5, `a tap can be taken in hand with ${L.name}`);
      game.toggle('spigot'); game.turn(0.5); F.check(!t.target && game.looked() !== 'spigot', `a tap can be opened with ${L.name}`);
      game.fill(0); F.check(game.looked() === 'spigot', 'with water again, a tap cannot be opened'); game.toggle('spigot'); F.check(t.target === 1, 'with water again, a tap does not open as far as it was');
    } else if (k) {
      const got = let1(), want = given / (1 + L.visc * SPIGOT.viscDrag); F.note('tap l/s', round(got * 1000, 1));
      F.check(Math.abs(got - want) < 0.003 * want, `a tap lets out ${(got * 1000).toFixed(2)} l of ${L.name} in 1 s, as thick as it is that should be ${(want * 1000).toFixed(2)}`);
      if (L.visc > 0.01) F.check(got < 0.97 * plain, `${L.name} comes out of a tap as fast as water`);
    }
  }
}
console.log(JSON.stringify(F)); process.exit(0);
