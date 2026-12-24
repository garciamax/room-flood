// Floods and drains one room without a browser, with the game's own water, physics and player.
// Used by check.mjs, one process per room, because a room's layout is fixed when its modules load.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, Findings, round } from './lib/util.mjs';

const room = process.argv[2], F = new Findings(`sim ${room}`);
globalThis.location = { search: `?room=${room}&lite=0`, href: `http://localhost/?room=${room}` }; globalThis.matchMedia = () => ({ matches: true });
let s = 7; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const THREE = await import('three');
const { ROOM, DOOR, DRAIN, START, FLOOD, LAYOUT, BASINS, FIXTURES, PIPE, HUNG, CUPBOARDS, WELL, DX, NX, NZ, DOMAIN, ceilingAt } = await import('../src/config.js');
const { WaterSim } = await import('../src/water-sim.js'), { Physics } = await import('../src/physics.js'), { Player } = await import('../src/player.js');
const { Particles } = await import('../src/particles.js'), { Fixtures } = await import('../src/fixtures.js'), { PROPS } = await import('../src/props.js'), { inset } = await import('../src/basins.js');
const SIZES = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/prop-sizes.json'), 'utf8'));

const DT = 1 / 30, sim = new WaterSim(), phys = await Physics.create(sim), at = (i, j) => [DOMAIN.x + (i + 0.5) * DX, DOMAIN.z + (j + 0.5) * DX];
const water = () => { let v = 0; for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor) v += sim.h[c]; return v * DX * DX; };
const place = (b) => `${b.name} at ${b.pos.toArray().map((v) => v.toFixed(2)).join(', ')}`;

// The floor under the water and the floor under your feet are built separately and have to agree.
phys.world.step(); const apart = [];
for (let j = 0; j < NZ; j++) for (let i = 0; i < sim.iDoor; i++) {
  const [x, z] = at(i, j), b = sim.b[i + j * NX]; if (b > 3 || BASINS.some((B) => inset(B, x, z) >= 0)) continue;
  if (ceilingAt(x, z) - b < 0.5) continue; const y = b + 0.35;   // nobody stands where the ceiling is that low
  const hit = phys.world.castRay(new phys.R.Ray({ x, y, z }, { x: 0, y: -1, z: 0 }), 8, true), top = hit ? y - hit.timeOfImpact : -9; if (Math.abs(top - b) > 0.05) apart.push(`x ${x.toFixed(2)} z ${z.toFixed(2)}: water stands on ${b.toFixed(2)}, feet on ${top.toFixed(2)}`);
}
F.check(!apart.length, `water and collisions disagree about the floor in ${apart.length} places, for example ${apart[0]}`);

// Water alone: whatever is poured in stays, to a tenth of a percent.
{ for (let q = 0; q < 40; q++) sim.addWater(DRAIN.x, DRAIN.z, 0.02); const v = water(); for (let t = 0; t < 3; t += DT) sim.step(DT); F.check(Math.abs(water() - v) < v * 0.001, `water is not conserved: ${v.toFixed(3)} m3 became ${water().toFixed(3)} m3`); sim.reset(); }

for (const [name, pos, rot] of LAYOUT) { const half = SIZES[name]; if (!half) { F.check(false, `the size of "${name}" is not known: npm run prop-sizes`); continue; } phys.add(new THREE.Group(), { ...PROPS[name], half: new THREE.Vector3(...half), pos, rot, name }); }
const player = new Player(phys, sim, new THREE.PerspectiveCamera()), drops = new Particles(sim), taps = new Fixtures(sim, drops), on = {};
const step = () => { taps.step(DT, on); player.step(DT, {}); phys.step(DT); phys.splashes.length = phys.splats.length = phys.knocks.length = 0; drops.step(DT, phys.bodies); drops.splats.length = 0; sim.applyDisplacement(); sim.step(DT); };
const run = (seconds, until = () => false) => { let t = 0; for (; t < seconds && !until(); t += DT) step(); return t; };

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
if (vessels.length) { for (const f of vessels) on[f.id] = true; const over = new Set(), t = run(30, () => { for (const u of sim.cups) if (u.spill > 0.004) over.add(u.B.id); return over.size >= vessels.length; }); for (const f of vessels) F.check(over.has(f.id), `the ${f.id} does not run over within 30 s`); F.note('taps run over s', round(t, 0)); for (const f of vessels) on[f.id] = false; }

sim.door = 1; let peak = 0; const flooded = run(75, () => { peak = Math.max(peak, sim.level); return sim.level >= FLOOD.door * 0.98; });
F.check(sim.level >= FLOOD.door * 0.98, `the door should flood the room to ${FLOOD.door} m, after 75 s it is at ${sim.level.toFixed(2)} m`); run(3); peak = Math.max(peak, sim.level);
F.check(peak <= FLOOD.max + 0.05, `the water rose to ${peak.toFixed(2)} m, above the maximum of ${FLOOD.max} m`); F.check([sim.h, sim.u, sim.w].every((a) => a.every(Number.isFinite)), 'the water has invalid numbers');
F.note('flooded s', round(flooded, 0));
const top = WELL?.h ?? Math.max(ROOM.h, 0), out = phys.bodies.filter((b) => b.pos.x < ROOM.x0 || b.pos.x > DOOR.end || b.pos.z < ROOM.z0 || b.pos.z > ROOM.z1 || b.pos.y < -0.05 || b.pos.y > top + 0.6);
F.check(!phys.escaped, `${phys.escaped} times something fell out of the world and was put back`);
F.check(!out.length, `left the room: ${out.map(place).join('; ')}`);
// How far the lowest corner of a thing is above the floor.
const turn = new THREE.Vector3(), above = (b) => { let low = 9; for (let k = 0; k < 8; k++) low = Math.min(low, turn.set(k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1).multiply(b.half).applyQuaternion(b.quat).y); return b.pos.y + low - sim.b[sim.cell(b.pos.x, b.pos.z)]; };
const odd = phys.bodies.filter((b) => { const { rel } = PROPS[b.name]; return (rel < 0.9 && b.wet > 0.98 && above(b) < 0.08) || (rel > 1.1 && b.wet > 0.9 && b.pos.y > sim.level - 0.15); });
F.check(!odd.length, `should float but lies on the floor, or the other way round: ${odd.map(place).join('; ')}`);

sim.door = 0; sim.drain = 1; const drained = run(90, () => sim.volume < 0.15); F.check(sim.volume < 0.15, `after 90 s the drain has left ${sim.volume.toFixed(2)} m3`); F.note('drained s', round(drained, 0));
console.log(JSON.stringify(F)); process.exit(0);
