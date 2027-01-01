// One experiment with one liquid in the lab, without a browser. `npm run try` starts one process for each.
//   node tools/try-sim.mjs '{"scene":"pour","liquid":"mud","set":{"visc":0.01},"prop":"crate","seconds":10,"seed":1}'
// Prints one line of JSON: { rows, pace, summary }.
import fs from 'node:fs';
import path from 'node:path';

const job = JSON.parse(process.argv[2]), { scene, liquid, set = {}, prop: thing, seconds, seed } = job;
globalThis.location = { search: `?room=lab&prop=${thing}&lite=0`, href: 'http://localhost/?room=lab' };
globalThis.matchMedia = () => ({ matches: true });
let s = seed * 7919; Math.random = () => {
  s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// Only now: the lab reads what to put in it from the address as soon as it loads.
const { ROOT } = await import('./lib/util.mjs'), src = (f) => import(path.join(ROOT, 'src', f));
const THREE = await import('three'), { NX, LIQUIDS } = await src('config.js'), { WaterSim } = await src('water-sim.js');
const { Physics } = await src('physics.js'), { createGame } = await src('game.js'), { refresh } = await src('filling.js');
const { Tweaks } = await src('lab/params.js'), { Recorder, summary } = await src('lab/recorder.js');
const SIZES = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/prop-sizes.json'), 'utf8'));

new Tweaks(LIQUIDS, refresh).apply({ liquid, set });
const DT = 1 / 60, k = LIQUIDS.findIndex((l) => l.id === liquid), sim = new WaterSim(), phys = await Physics.create(sim);
const camera = new THREE.PerspectiveCamera(), nozzle = new THREE.Object3D(); camera.add(nozzle);
const quiet = { start() {}, splash() {}, knock() {}, bell() {} };
const prop = (name) => ({ mesh: new THREE.Group(), half: new THREE.Vector3(...SIZES[name]) });
const room = { door: new THREE.Object3D(), valve: new THREE.Object3D(), prop };
const game = createGame({ sim, phys, room, camera, sound: quiet, nozzle }), { S, player } = game;
game.fill(k); player.step = () => { camera.position.set(0, 1.6, 2.4); camera.rotation.set(-0.75, 0, 0, 'YXZ'); };
const run = (t) => { for (let i = Math.round(t / DT); i > 0; i--) game.tick(DT); };
const body = phys.bodies[0], put = (x, y, z) => { body.rb.setTranslation({ x, y, z }, true); phys.sync(body); };

const SCENES = {
  // The hose for three seconds on a dry floor, and the thing stands behind where it lands.
  pour(recorder) {
    put(0, body.half.y + 0.002, -0.5); run(0.5); recorder.clear();
    game.pick(1); S.playing = S.lmb = true; run(3); S.lmb = false; run(seconds - 3);
  },
  // The whole room 90 cm deep, and the thing falls in.
  float(recorder) {
    for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor && sim.b[c] < 1) sim.h[c] = 0.9;
    put(0, 1.3 + body.half.y, 0); recorder.clear(); run(seconds);
  },
};
const recorder = new Recorder({ sim, phys, drops: game.drops }); SCENES[scene](recorder);
// The first second is left out: until then the machine is still compiling the code.
const { rows } = recorder; recorder.steps.splice(0, 60);
// Leaves only once all of it is written: a long run is more than a pipe takes at once.
const said = JSON.stringify({ rows, pace: recorder.pace(), summary: summary(rows) });
process.stdout.write(`${said}\n`, () => process.exit(0));
