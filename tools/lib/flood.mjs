// Floods one room without a browser and measures how water and things move, for one version of the game.
//   node tools/lib/flood.mjs <room> <folder of that version> <runs>
// Every run has its own chance: when the gate opens, where the player walks, what is thrown. Prints one line of
// JSON: { prints, rows }. A run has the same print only if everything in it went exactly the same way.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { ROOT } from './util.mjs';

const [room, dir, runs] = [process.argv[2], path.resolve(process.argv[3]), Number(process.argv[4])];
globalThis.location = { search: `?room=${room}&lite=0`, href: `http://localhost/?room=${room}` };
globalThis.matchMedia = () => ({ matches: true });
let s = 1;
Math.random = () => {
  s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const src = (f) => import(path.join(dir, 'src', f)), own = path.join(dir, 'tools/prop-sizes.json');
const THREE = await import('three'), { DX } = await src('config.js'), { WaterSim } = await src('water-sim.js');
const { Physics } = await src('physics.js'), { createGame } = await src('game.js');
const SIZES = JSON.parse(fs.readFileSync(fs.existsSync(own) ? own : path.join(ROOT, 'tools/prop-sizes.json'), 'utf8'));

const DT = 1 / 30, SECONDS = 12, sim = new WaterSim(), phys = await Physics.create(sim);
const camera = new THREE.PerspectiveCamera(), nozzle = new THREE.Object3D(); camera.add(nozzle);
const quiet = { start() {}, splash() {}, knock() {}, bell() {} };
const prop = (name) => ({ mesh: new THREE.Group(), half: new THREE.Vector3(...SIZES[name]) });
const look = { door: new THREE.Object3D(), valve: new THREE.Object3D(), prop };
const game = createGame({ sim, phys, room: look, camera, sound: quiet, nozzle }), { S, key, player, drops } = game;
const size = (v) => Math.hypot(v.x, v.y, v.z), mean = (a) => a.reduce((p, q) => p + q, 0) / Math.max(1, a.length);

// How much the water moves, in kilojoules, and how rough its surface is, in centimetres.
function water() {
  const { h, u, w, b, iDoor } = sim, NX = h.length / (u.length - h.length), S1 = NX + 1; let e = 0, rough = 0, n = 0, foam = 0;
  for (let c = NX; c < h.length - NX; c++) {
    const i = c % NX, j = (c / NX) | 0; if (i < 1 || i >= iDoor - 1 || h[c] < 0.01) continue;
    const o = i + j * S1; e += h[c] * (((u[o] + u[o + 1]) / 2) ** 2 + ((w[c] + w[c + NX]) / 2) ** 2); foam += Math.min(1, sim.foam[c]);
    if (h[c + 1] > 0.01 && h[c + NX] > 0.01) { rough += Math.abs(b[c] + h[c] - b[c + 1] - h[c + 1]) + Math.abs(b[c] + h[c] - b[c + NX] - h[c + NX]); n++; }
  }
  return { e: 0.5 * e * DX * DX, rough: n ? (rough / n) * 50 : 0, foam: foam * DX * DX };
}

const rows = [], prints = [];
for (let run = 0; run < runs; run++) {
  const hash = createHash('sha1');
  s = 1000 + run * 77; game.reset(); for (const k in key) key[k] = false; S.playing = true; S.lmb = false; S.tool = 3;
  const opens = Math.random() * 0.6, throws = 1 + Math.random(), walks = 4 + Math.random() * 2, sum = {}, add = (k, v) => (sum[k] ??= []).push(v);
  const levels = {}; player.yaw += (Math.random() - 0.5) * 2; player.look();
  for (let i = 0, n = Math.round(SECONDS / DT); i < n; i++) {
    const t = i * DT; if (!S.door && t >= opens) S.door = true;
    S.lmb = t > throws && t < throws + 1.4; key.KeyW = t > walks && t < walks + 3;
    if (i % 30 === 0 && key.KeyW) { player.yaw += (Math.random() - 0.5) * 3; player.look(); }
    game.tick(DT); drops.splats.length = phys.splats.length = 0;
    for (const at of [4, 8]) if (i === Math.round(at / DT)) levels[at] = sim.level;
    if (i % 15 === 0) { hash.update(sim.h); for (const b of phys.bodies) hash.update(String(b.pos.toArray())); hash.update(String(size(player.rb.translation()))); }
    if (i % 3 || t < 1) continue;
    const m = water(); add('water energy', m.e); add('roughness', m.rough); add('foam', m.foam); add('drops', drops.n);
    const v = phys.bodies.map((b) => size(b.rb.linvel())), spin = phys.bodies.map((b) => size(b.rb.angvel()));
    add('speed of things', mean(v)); add('fastest thing', Math.min(30, Math.max(0, ...v))); add('spin of things', Math.min(60, mean(spin)));
    if (t < SECONDS - 3) continue;
    const afloat = phys.bodies.filter((b) => b.wet > 0.01 && b.rel < 0.95);
    if (afloat.length > 2) add('how deep things float', mean(afloat.map((b) => b.wet)));
    add('height of things', mean(phys.bodies.map((b) => b.pos.y))); add('height of the player', player.rb.translation().y);
  }
  prints.push(hash.digest('hex').slice(0, 12));
  rows.push({ 'level after 4 s': levels[4], 'level after 8 s': levels[8], 'level after 12 s': sim.level, ...Object.fromEntries(Object.entries(sum).map(([k, a]) => [k, mean(a)])) });
}
console.log(JSON.stringify({ prints, rows })); process.exit(0);
