// Measures the running game: how fast each part of it works, whether water gets lost, and how liquid and things
// move over time. It hangs itself into the simulation when it starts and takes itself out again with stop(), so a game
// without it runs as if this file did not exist. The panel of the lab and `npm run try` both use it.
import { DOMAIN, DX, FLOOD, NX } from '../config.js';

const AREA = DX * DX, WET = 0.004;               // m: thinner than this counts as dry
const S = NX + 1;

export class Recorder {
  // every: seconds between two rows. keep: how many rows at most, the newest ones.
  constructor({ sim, phys, drops }, { every = 0.1, keep = Infinity } = {}) {
    Object.assign(this, { sim, phys, drops, every, keep }); this.undo = []; this.path = new Map();
    this.measure(); this.clear();
  }

  // Puts `fn(was)` in the place of a method of one object, until stop().
  wrap(o, name, fn) { const was = o[name].bind(o); o[name] = fn(was); this.undo.push(() => { delete o[name]; }); }

  stop() { for (const f of this.undo) f(); this.undo = []; }

  measure() {
    const { sim, phys, drops } = this, { filling } = sim;
    const timed = (o, name, part) => this.wrap(o, name, (was) => (...a) => {
      const t = performance.now(), r = was(...a); this.ms[part] += performance.now() - t; return r;
    });
    // What goes in and out, to compare with what is there.
    const counted = (name) => this.wrap(sim, name, (was) => (...a) => {
      const before = this.total(); was(...a); this.due += this.total() - before;
    });
    counted('fillCorridor'); counted('applyDisplacement'); counted('grow');
    // What leaks around the door leaves the passage as drops, or runs off behind it.
    if (sim.seams) for (const name of ['take', 'level']) this.wrap(sim.seams, name, (was) => (...a) => {
      const before = this.total(), r = was(...a); this.due += this.total() - before; return r;
    });
    this.wrap(sim, 'addWater', (was) => (x, z, vol, ...rest) => {
      const full = sim.level > FLOOD.max; was(x, z, vol, ...rest);
      if (!full) { this.due += vol; this.came += vol; this.at ??= [x, z]; }
    });
    this.wrap(sim, 'reset', (was) => () => { was(); this.clear(); });
    timed(filling, 'step', 'stains');
    timed(phys, 'step', 'things'); timed(drops, 'step', 'drops'); timed(sim, 'step', 'water');
    // The last thing in every step of the game.
    this.wrap(sim, 'step', (was) => (dt) => { this.dt = dt; this.start ??= this.places(); was(dt); this.due -= sim.drained; });
    this.wrap(sim, 'pack', (was) => () => {
      const t = performance.now(); was(); this.ms.water += performance.now() - t; this.tick();
    });
  }

  // Call it after changing the water by hand.
  clear() {
    this.t = 0; this.next = 0; this.rows = []; this.steps = []; this.came = 0; this.at = null; this.start = null;
    this.ms = { water: 0, stains: 0, things: 0, drops: 0 }; this.due = this.total(); this.path.clear();
  }

  total() { const { h } = this.sim; let v = 0; for (let c = 0; c < h.length; c++) v += h[c]; return v * AREA; }

  places() { return new Map(this.phys.bodies.map((b) => [b, { x: b.pos.x, z: b.pos.z }])); }

  tick() {
    const m = this.ms; m.water -= m.stains;         // the stains are made inside the water
    m.all = m.water + m.stains + m.things + m.drops; this.steps.push(m);
    if (this.steps.length > 6000) this.steps.splice(0, 3000);
    this.ms = { water: 0, stains: 0, things: 0, drops: 0 }; this.t += this.dt ?? 0;
    for (const B of this.phys.bodies) this.follow(B);
    if (this.t + 1e-9 < this.next) return;
    this.next += this.every; this.rows.push(this.row()); if (this.rows.length > this.keep) this.rows.shift();
  }

  row() {
    const { sim } = this, { h, u, w, b, foam, iDoor, filling: { dens } } = sim, far = [];
    let area = 0, vol = 0, energy = 0, froth = 0, rough = 0, n = 0, fast = 0, bad = 0, high = 0;
    for (let c = NX; c < h.length - NX; c++) {
      if (!Number.isFinite(h[c])) { bad++; continue; }
      const i = c % NX, d = h[c]; if (i < 1 || i >= iDoor - 1 || d <= 0) continue; vol += d;
      if (d < WET) continue;
      const j = (c / NX) | 0, o = i + j * S, vx = (u[o] + u[o + 1]) / 2, vz = (w[c] + w[c + NX]) / 2, v2 = vx * vx + vz * vz;
      high = Math.max(high, d); area++; energy += 500 * dens * d * v2; fast = Math.max(fast, v2); froth += Math.min(1, foam[c]);
      if (this.at) far.push(Math.hypot(DOMAIN.x + (i + 0.5) * DX - this.at[0], DOMAIN.z + (j + 0.5) * DX - this.at[1]));
      for (const m of [c + 1, c + NX]) if (h[m] > WET) { rough += Math.abs(b[c] + d - b[m] - h[m]); n++; }
    }
    // Against what is in the room, without the reservoir behind the door.
    const there = this.total(), amount = Math.max(this.came, vol * AREA, 0.01);
    return {
      t: this.t, area: area * AREA, litres: vol * AREA * 1000, depth: area ? (vol / area) * 100 : 0, high: high * 100,
      energy: energy * AREA, speed: Math.sqrt(fast), foam: froth * AREA, rough: n ? (rough / n) * 100 : 0,
      // Nearly the farthest: a single thrown drop does not count.
      reach: far.length ? far.sort((p, q) => p - q)[Math.floor(far.length * 0.95)] : 0,
      lost: ((this.due - there) / amount) * 100, bad, escaped: this.phys.escaped,
      things: this.phys.bodies.map((B) => this.thing(B)),
    };
  }

  // Speeds come from where a thing really went. The physics engine says 0.06 m/s for one that floats dead still.
  follow(B) {
    const p = this.path.get(B), { pos, quat } = B;
    if (!p) { this.path.set(B, { pos: pos.clone(), quat: quat.clone(), at: pos.clone(), way: 0, t: this.t }); return; }
    p.way += pos.distanceTo(p.at); p.at.copy(pos);
  }

  thing(B) {
    const p = this.path.get(B), dt = Math.max(1e-6, this.t - p.t), from = this.start?.get(B) ?? B.pos, q = B.quat;
    const gone = B.pos.distanceTo(p.pos), speed = gone / dt, spin = p.quat.angleTo(q) / dt, shake = Math.max(0, p.way - gone) / dt;
    p.pos.copy(B.pos); p.quat.copy(q); p.way = 0; p.t = this.t;
    const up = 1 - 2 * (q.x * q.x + q.z * q.z);
    return {
      name: B.name, y: B.pos.y, under: B.wet * 100, tilt: (Math.acos(Math.min(1, Math.max(-1, up))) * 180) / Math.PI,
      speed, spin, shake, drift: Math.hypot(B.pos.x - from.x, B.pos.z - from.z),
    };
  }

  // How long one step takes, in milliseconds, from the last `n` steps: the usual one, and the slowest of twenty.
  pace(n = Infinity) {
    const list = this.steps.slice(-n), at = (k, q) => { const l = list.map((m) => m[k]).sort((a, b) => a - b); return l[Math.floor((l.length - 1) * q)] ?? 0; };
    return Object.fromEntries(['all', 'water', 'stains', 'things', 'drops'].map((k) => [k, { usual: at(k, 0.5), slow: at(k, 0.95) }]));
  }
}

const mean = (a) => a.reduce((p, q) => p + q, 0) / Math.max(1, a.length), most = (a) => a.reduce((p, q) => Math.max(p, q), 0);
export const REACH = 1.5;                         // metres
const STILL = 0.04, TURN = 0.15;                  // m/s and rad/s: slower than this it lies still

// A run in a few numbers, and what looks wrong. null: it never came to that.
export function summary(rows, k = 0) {
  const end = rows.at(-1), late = rows.filter((r) => r.t > end.t - 2), all = (f) => rows.map(f), warn = [];
  const out = {
    'wet area, m2': end.area, [`reaches ${REACH} m after, s`]: rows.find((r) => r.reach >= REACH)?.t ?? null, 'depth, cm': end.depth,
    'litres at most': most(all((r) => r.litres)), 'litres at the end': end.litres, 'highest at most, cm': most(all((r) => r.high)), 'highest at the end, cm': end.high,
    'motion at most, J': most(all((r) => r.energy)), 'motion at the end, J': mean(late.map((r) => r.energy)),
    'foam at most, m2': most(all((r) => r.foam)), 'foam at the end, m2': end.foam, 'roughness, cm': mean(all((r) => r.rough)),
  };
  if (end.things[k]) {
    const of = (list) => list.map((r) => r.things[k]).filter(Boolean), th = of(rows), last = of(late), z = th.at(-1);
    let i = th.length; while (i > 0 && th[i - 1].speed < STILL && th[i - 1].spin < TURN) i--;
    Object.assign(out, {
      [`${z.name} under, %`]: mean(last.map((p) => p.under)), [`${z.name} still after, s`]: i < th.length - 5 ? rows[i].t : null,
      [`${z.name} drifts, m`]: z.drift, [`${z.name} tilt, deg`]: mean(last.map((p) => p.tilt)), [`${z.name} fastest, m/s`]: most(th.map((p) => p.speed)),
    });
    // The way it went between two rows is much longer than how far it got: too fast for a wave.
    const shake = mean(last.map((p) => p.shake)); if (shake > 0.03) warn.push(`${z.name} shakes at ${shake.toFixed(2)} m/s`);
  }
  const lost = all((r) => r.lost).reduce((p, q) => (Math.abs(q) > Math.abs(p) ? q : p), 0);
  if (Math.abs(lost) > 1) warn.push(`${Math.abs(lost).toFixed(1)} % of the liquid ${lost > 0 ? 'got lost' : 'came from nowhere'}`);
  if (rows.some((r) => r.bad) || rows.some((r) => !Number.isFinite(r.energy + r.lost))) warn.push('invalid numbers in the water');
  if (end.escaped) warn.push('something fell out of the room');
  return { numbers: out, lost, warn };
}
