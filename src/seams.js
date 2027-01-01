// What leaks through the gaps around the shut door: under it, at its sides and over it, each on a switch of its own.
// With all of them shut nothing here runs, and a shut door is a wall.
//
// What goes through under liquid, and all that goes under the door, is moved by the solver: it asks face() at the door.
// So nothing gets lost and it goes either way, to where the liquid stands lower. What comes out above the liquid in
// the room flies as drops. Both take from the passage behind the door, which is filled up again.
import { ROOM, DOOR, FLOOD, DX, NX, NZ, clamp } from './config.js';
import { LITE } from './device.js';
import { GAPS, SEAMS } from './seams-params.js';

const G = 9.81, WALL = 10;
const LOSS = 1 / (2 * 0.6 * 0.6);                // a sharp-edged slit lets through six tenths
const BAND = 0.1;                                // m of a side gap that count as one
const CLEAR = 0.03;                              // m in front of the door where drops start
const MOST = 3200;                               // drops in a second
const rnd = (s) => (Math.random() - 0.5) * 2 * s;

// How fast it goes through a slit `wide` metres across, pushed by `head` metres of itself. The push goes into speed
// and into rubbing along the slit; what is stiff takes some of it just to begin.
export function through(head, wide, { vis, hold, other }, deep = SEAMS.deep / 1000) {
  const push = G * head - (other ? (2 * hold * deep) / wide : 0); if (!(push > 0)) return 0;
  const rub = (4 * vis * deep) / (wide * wide);   // vis is three times the viscosity, as the solver wants it
  return (2 * push) / (rub + Math.sqrt(rub * rub + 4 * LOSS * push));
}

export class Seams {
  constructor(sim, drops) {
    Object.assign(this, { sim, drops, open: {}, free: new Float64Array(NZ), spots: [] });
    this.cells = [];                              // the passage
    for (let j = sim.jd0; j < sim.jd1; j++) for (let i = sim.iDoor; i < NX; i++) {
      const c = i + j * NX; if (sim.b[c] < WALL) this.cells.push(c);
    }
    sim.seams = this; this.reset();
  }

  reset() { for (const g of GAPS) this.open[g] = false; this.clear(); }

  clear() {
    this.ready = false; this.owed = this.due = this.loud = 0; this.q = 0;
    this.sum = { under: 0, sides: 0, over: 0 }; this.flow = { ...this.sum };   // m3 in this step, and m3/s
    this.free.fill(0); this.spots.length = 0;
  }

  // Another height behind the door, at once. For the sandbox.
  stand(y) {
    FLOOD.behind = y; if (this.sim.door > 0.01) return;
    const { b, h, u } = this.sim;
    for (const c of this.cells) { h[c] = Math.max(0, y - b[c]); u[c + ((c / NX) | 0)] = 0; }
  }

  // Asked by the solver for a row of cells where the door is shut. eL and eR: the surface in the room and behind the
  // door. Leaves in q what goes through, in m2/s, and returns its speed. Both are below 0 on the way into the room.
  face(j, eL, eR, dt) {
    const { sim, open, sum } = this, { filling, jd0, jd1 } = sim, { y0, y1 } = DOOR; this.q = 0;
    const a = Math.max(eL, y0), e = Math.max(eR, y0), head = Math.abs(e - a), into = e > a;
    if (!head || (into && sim.level >= FLOOD.door)) return 0;
    const low = Math.min(a, e), edge = j === jd0 || j === jd1 - 1; let v = 0, qu = 0, qs = 0, qo = 0;
    if (open.under) { const w = SEAMS.under / 1000; v = through(head, w, filling); qu = v * w; }
    if (open.sides && edge && low > y0) {
      const w = SEAMS.sides / 1000, s = through(head, w, filling);
      qs = (s * w * (Math.min(low, y1) - y0)) / DX; v = Math.max(v, s);
    }
    if (open.over && low > y1) { const w = SEAMS.over / 1000, s = through(head, w, filling); qo = s * w; v = Math.max(v, s); }
    if (into) qs += this.free[j];
    const all = qu + qs + qo; if (!all) return 0;
    const k = Math.min(1, (head * DX) / (2 * dt * all)), by = (into ? k : -k) * dt * DX;   // never past level
    sum.under += qu * by; sum.sides += qs * by; sum.over += qo * by;
    this.q = into ? -all * k : all * k; return into ? -v : v;
  }

  // One step, before the drops and the water. ear: where the player hears from.
  step(dt, ear) {
    const { sim, open, sum, flow } = this, { filling } = sim;
    const on = GAPS.some((g) => open[g]) && !filling.loose;
    if (!on) { if (this.ready) this.clear(); return; }
    this.ready = true;
    for (const g of GAPS) { flow[g] = sum[g] / dt; sum[g] = 0; }
    this.free.fill(0); this.spots.length = 0;
    if (sim.door < 0.01) { this.level(); if (sim.level < FLOOD.door) this.spray(dt); }
    const all = Math.abs(flow.under) + Math.abs(flow.sides) + Math.abs(flow.over);
    const z = (DOOR.z0 + DOOR.z1) / 2, far = ear ? (ear.x - DOOR.x) ** 2 + (ear.z - z) ** 2 : 0;
    this.loud = Math.min(1, Math.sqrt(all * 12)) / (1 + far / 12);
  }

  // What leaked out of the room runs off: the passage never stands higher than it is filled.
  level() {
    const { b, h, filling } = this.sim, { rise } = filling; let gone = 0;
    for (const c of this.cells) {
      const top = Math.max(0, FLOOD.behind - b[c]); if (h[c] <= top) continue;
      const k = top / h[c]; gone += h[c] - top; h[c] = top; if (rise) { rise.raw[c] *= k; rise.air[c] *= k; }
    }
    this.gone = gone * DX * DX;
  }

  // Where it comes out above the liquid in the room, how fast, and how much.
  find() {
    const { sim, open, spots } = this, { b, h, filling, jd0, jd1, iDoor } = sim; let all = 0;
    const add = (j, z, y, tall, head, wide, long, gap) => {
      const v = through(head, wide, filling), q = v * wide * long; if (!q) return;
      spots.push({ j, z, y, tall, v, q, gap }); all += q;
    };
    const at = (j) => { const R = iDoor + j * NX; return [Math.max(DOOR.y0, b[R - 1] + h[R - 1]), b[R] + h[R]]; };
    if (open.sides) for (const [j, z] of [[jd0, DOOR.z0 + 0.008], [jd1 - 1, DOOR.z1 - 0.008]]) {
      const [low, high] = at(j), top = Math.min(high, DOOR.y1), n = Math.ceil((top - low) / BAND), tall = (top - low) / n;
      for (let k = 0; k < n; k++) { const y = low + (k + 0.5) * tall; add(j, z, y, tall, high - y, SEAMS.sides / 1000, tall, 'sides'); }
    }
    if (open.over) for (let j = jd0; j < jd1; j++) {
      const [low, high] = at(j); if (low >= DOOR.y1 || high <= DOOR.y1) continue;
      add(j, DOOR.z0 + (j - jd0 + 0.5) * DX, DOOR.y1 - 0.01, 0, high - DOOR.y1, SEAMS.over / 1000, DX, 'over');
    }
    return all;
  }

  spray(dt) {
    const all = this.find(), { sim, drops, spots, sum } = this, { filling } = sim; if (!all) return;
    // What swells has done so behind the door. As drops it would do it again, so it runs down the door instead.
    if (filling.rise) { for (const s of spots) this.free[s.j] += s.q / DX; return; }
    const { jet: Q } = filling;
    this.owed += all * dt; this.due += Math.min(MOST, 14000 * Math.sqrt(all)) * SEAMS.drops * (LITE ? 0.6 : 1) * dt;
    const n = this.due | 0; if (!n) return; this.due -= n;
    const vol = this.take(this.owed) / n; this.owed = 0;
    for (const s of spots) sum[s.gap] += (s.q / all) * vol * n;
    for (let i = 0; i < n; i++) {
      let r = Math.random() * all, s = spots[0]; for (s of spots) if ((r -= s.q) < 0) break;
      const t = Math.random() * dt, v = s.v * (0.9 + Math.random() * 0.15), wide = s.gap === 'over' ? DX / 2 : 0.004;
      const y = s.y + (Math.random() - 0.5) * s.tall, z = s.z + rnd(wide), fan = 0.04 * v * Q.spread;
      const size = SEAMS.size * Q.size * (LITE ? 1.15 : 1) * (0.6 + Math.random() * 0.7), vy = rnd(fan), vz = rnd(fan);
      const x = ROOM.x1 - CLEAR - size;
      drops.add(x - v * t, y + vy * t, z + vz * t, -v, vy, vz, size, vol);
      if (Math.random() < 0.15) filling.hit(1, ROOM.x1, y, z);
      if (Math.random() >= SEAMS.mist * Q.mist * clamp((v - 1) / 3, 0, 1)) continue;
      drops.add(x, y, z, -v * 0.8 + rnd(0.3), rnd(0.5), rnd(0.5), 0.01 + Math.random() * 0.016, 0, 1, 0.9);
    }
  }

  // Out of the passage, from all of it alike. Returns how much there was.
  take(vol) {
    const { h } = this.sim; let all = 0; for (const c of this.cells) all += h[c];
    all *= DX * DX; const got = Math.min(vol, all), k = all ? 1 - got / all : 0;
    for (const c of this.cells) h[c] *= k; return got;
  }
}
