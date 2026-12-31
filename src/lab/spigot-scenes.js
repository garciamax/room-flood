// The scenes of the sandbox for the tap, presets to start from, and what is measured of the running taps.
// It needs neither page nor graphics card, so a tool can play the same scenes. panel: spigot-panel.js.
import * as THREE from 'three';
import { DX, NX, ROOM, LIQUIDS } from '../config.js';
import { SPIGOT, BORE, OUTLET, OUT_DIR } from '../spigot-params.js';
import { Recorder } from './recorder.js';

const STEP = 1 / 60, FAR = 2.8;
const Z = ROOM.z1;                                // the wall with the squares
const UPRIGHT = 0.88, EYE = 1.6;                  // the middle of a person who stands, and their eye

// Presets to compare. A real tap of this size gives a third of a litre a second; here all of them give far more, or a
// room would take hours to fill. What is kept is how they differ: a hydrant is fast, wide and breaks up, a bath tap
// is slow and full, a trickle hangs together.
export const STARTERS = [
  { name: 'Thin trickle', tap: { flow: 0.003, speed: 0.8, spread: 0.006, rate: 700, size: 0.0055, mist: 0 } },
  { name: 'Garden tap', tap: { flow: 0.02, speed: 2.6, spread: 0.05, rate: 1300, size: 0.0085, mist: 0.06 } },
  { name: 'Bath tap', tap: { flow: 0.035, speed: 1.3, spread: 0.025, rate: 1500, size: 0.0115, mist: 0.02, scale: 1.2 } },
  { name: 'Fire hydrant', tap: { flow: 0.12, speed: 7, spread: 0.3, rate: 3000, size: 0.015, mist: 0.3, scale: 1.8 } },
];

// eye, at: from where to where one looks to place a tap. stand: x and z of the player who watches, see: what they look at.
// deep: metres of water in the room from the start.
export const SCENES = [
  { id: 'wall', name: 'Wall', taps: [{ eye: [0.4, 1.6, 1.4], at: [0.4, 1.1, Z] }], stand: [-0.4, 1.6], see: [0.4, 0.7, 3] },
  { id: 'floor', name: 'Floor', taps: [{ eye: [-1.5, 1.6, -2.2], at: [-1.5, 0, -1.3] }], stand: [-0.3, -2.3], see: [-1.5, 0, -1] },
  { id: 'ceiling', name: 'Ceiling', taps: [{ eye: [-0.9, 1.6, -0.9], at: [-0.9, ROOM.h, 0.2] }], stand: [1.1, -1.2], see: [-0.9, 1.5, 0.9] },
  { id: 'bench', name: 'Bench', taps: [{ eye: [-0.8, 1.6, 2.65], at: [-1.75, 0.85, 2.65] }], stand: [-1.2, 1.3], see: [-2, 0.7, 2.6] },
  { id: 'slope', name: 'Slope', taps: [{ eye: [0.4, 1.5, 0.6], at: [1.7, 0.5, 0.6] }], stand: [0.4, -0.4], see: [1.5, 0.3, 0.6] },
  { id: 'post', name: 'Post', taps: [{ eye: [-2.7, 1.6, -2.3], at: [-2.7, 1.1, -0.9] }], stand: [-1.8, -2.2], see: [-2.7, 0.5, -1.1] },
  { id: 'crate', name: 'On the crate', taps: [{ eye: [0, 0.7, -1.4], at: 'thing' }], stand: [0.8, -1.6], see: [0, 0.1, -0.3] },
  { id: 'eight', name: 'Eight taps', taps: Array.from({ length: 8 }, (_, i) => {
    const x = -1 + i * 0.4; return { eye: [x, 1.6, 1.5], at: [x, 1.15, Z] };
  }), stand: [0.4, 0.3], see: [0.4, 0.6, 3] },
  { id: 'under', name: 'Under water', deep: 0.5, taps: [{ eye: [0.4, 1.6, 1.4], at: [0.4, 0.25, Z] }], stand: [-0.4, 1.6], see: [0.4, 0.4, 3] },
];

const o = new THREE.Vector3(), d = new THREE.Vector3();

// Water in the whole room, so high above the bare floor.
export function flood(sim, deep) {
  const { h, b } = sim;
  for (let c = 0; c < h.length; c++) if (c % NX < sim.iDoor) h[c] = Math.max(h[c], deep - b[c], 0);
}

// The room as new, with the taps of a scene. f: { game, reset }, as the page has it in window.flood.
// Returns what could not be placed, in words, or ''.
export function playScene(f, scene, { open = 1, refine = null } = {}) {
  const { game } = f, { spigots, player, phys, sim } = game; f.reset();
  // One step, or the rays still meet the things where they were before.
  game.tick(STEP); let why = '';
  for (const { eye, at } of scene.taps) {
    o.set(...eye); const thing = phys.bodies[0];
    if (at !== 'thing') d.set(...at); else if (thing) d.copy(thing.pos); else { why = 'There is no thing in the room'; continue; }
    d.sub(o).normalize(); const aim = spigots.look(o, d, FAR, refine), t = spigots.place();
    if (t) spigots.set(t, open); else why = aim?.why || 'Nothing there to put it on';
  }
  spigots.aim = null;
  if (scene.deep) flood(sim, scene.deep);
  const [x, z] = scene.stand; d.set(...scene.see).sub(o.set(x, EYE, z)).normalize();
  player.rb.setTranslation({ x, y: UPRIGHT, z }, true);
  player.yaw = Math.atan2(-d.x, -d.z); player.pitch = Math.asin(d.y); player.look();
  const { length } = spigots.list;
  return length < scene.taps.length && !why ? `Only ${length} of ${scene.taps.length} taps: "Most taps" allows no more` : why;
}

// How much more a tap gives than one of its size really would at its speed.
export const boost = () => SPIGOT.flow / (Math.PI * (BORE * SPIGOT.scale) ** 2 * SPIGOT.speed);

const NEAR = 0.98;                               // how much of the old landings still counts after 1/60 s
const EVERY = 0.2, KEEP = 100, SPAN = 25;         // seconds between two rows, rows kept, rows for the rise
// The room without the passage behind the door, which has water of its own.
const inside = (sim, of) => { let v = 0; for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor) v += of(c); return v * DX * DX; };

// Hangs itself into the running game, like Recorder, which it uses. stop() takes it out again.
export class TapMeter {
  constructor(f) {
    const { game } = f; this.game = game; const { sim, phys, drops, spigots } = game;
    this.rec = new Recorder({ sim, phys, drops }, { keep: 2 });
    this.floor = inside(sim, (c) => (sim.b[c] < 0.5 ? 1 : 0)); this.zero();
    this.rec.wrap(spigots, 'step', (was) => (dt, ear) => { was(dt, ear); this.ask(dt); });
    this.rec.wrap(sim, 'addWater', (was) => (x, z, vol, ...more) => { was(x, z, vol, ...more); this.land(x, z, vol); });
    this.rec.wrap(sim, 'pack', (was) => () => { was(); this.tick(); });
    // The last thing to be emptied when the room is made new.
    this.rec.wrap(drops, 'reset', (was) => () => { was(); this.zero(); });
  }

  stop() { this.rec.stop(); }

  // Call it after changing the water by hand.
  zero() {
    this.rec.clear(); this.asked = 0; this.air = this.flying(); this.mixed = false; this.next = 0; this.rows = [];
    this.off = { w: 0, at: 0, sq: 0 };
  }

  flying() { const { n, d } = this.game.drops; let v = 0; for (let i = 0; i < n; i++) v += d[i * 10 + 8]; return v; }

  ask(dt) {
    const { spigots, S, sim } = this.game; this.dt = dt; this.off.w *= NEAR; this.off.at *= NEAR; this.off.sq *= NEAR;
    if (!sim.filling.loose) for (const t of spigots.list) this.asked += t.flow * dt;
    // Then what arrives is not only theirs.
    if (S.pipe || (S.playing && S.lmb && (S.tool === 1 || S.tool === 4))) this.mixed = true;
  }

  // The way the water goes from a tap over the floor: for one on a wall, straight away from the wall.
  way(t) { d.set(...OUT_DIR).applyQuaternion(t.quat); d.y = 0; return d.normalize(); }

  // Each landing belongs to the tap whose line it is nearest to.
  land(x, z, vol) {
    let best = null, near = 1;
    for (const t of this.game.spigots.list) {
      if (t.under || !t.flow) continue; this.way(t);
      const px = x - t.pos.x, pz = z - t.pos.z, side = Math.abs(px * d.z - pz * d.x);
      if (side < near) { near = side; best = px * d.x + pz * d.z; }
    }
    if (best === null) return; const { off } = this;
    off.w += vol; off.at += vol * best; off.sq += vol * best * best;
  }

  // Where the water lands: metres from the surface the tap is on, and how far that scatters. null: nowhere.
  reach() {
    const { w, at, sq } = this.off; if (w < 1e-7) return null;
    const mean = at / w; return { mean, scatter: Math.sqrt(Math.max(0, sq / w - mean * mean)) };
  }

  // What is in the room or on its way there, against what the taps should have given, in percent.
  // Water that ran out through the drain counts as gained; water that got lost does not.
  gained() {
    if (this.asked < 1e-4) return null; const { rec, game } = this;
    const owed = game.spigots.list.reduce((v, t) => v + t.owed, 0);
    return ((rec.came - (rec.due - rec.total()) + this.flying() - this.air + owed) / this.asked) * 100;
  }

  tick() {
    const { rec, rows, game } = this; if (rec.t + 1e-9 < this.next) return; this.next = rec.t + EVERY;
    const { h } = game.sim, litres = inside(game.sim, (c) => h[c]) * 1000, old = rows.at(-SPAN) ?? rows[0], { list } = game.spigots;
    const flow = list.reduce((v, t) => v + t.flow, 0) * 1000, r = this.reach();
    rows.push({
      t: rec.t, litres, flow, gained: this.gained(), drops: game.drops.n, ms: rec.pace(30).all.usual,
      rise: old && rec.t > old.t ? ((litres - old.litres) / 10 / this.floor / (rec.t - old.t)) * 60 : 0,
      lands: r && r.mean * 100, scatter: r && r.scatter * 100,
    });
    if (rows.length > KEEP) rows.shift();
  }
}

// Earth and snow do not run through a tap.
export const canRun = (k) => !LIQUIDS[k].loose;
