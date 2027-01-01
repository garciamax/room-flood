// A liquid that turns into foam after it was poured, like elephant toothpaste: a little of it swells to many times as
// much, and later part of the gas leaves again. Only for liquids with `rise` in liquids.js; for all others nothing
// here runs. It adds to the depth the solver has, and travels along with what flows from cell to cell.
import { ROOM, DOMAIN, DX, NX, NZ, FLOOD, ceilingAt } from './config.js';

const N = NX * NZ, THIN = 1e-6, EDGE = 4;         // EDGE: cells the stripes go on beyond the edge
const MOST = 2.5;                                // stripes in a second
const ROOF = 0.05;                               // it stops this far below the ceiling, in metres

export class Swelling {
  constructor(sim) {
    this.sim = sim;
    this.raw = new Float32Array(N);               // metres of the depth that have yet to swell
    this.air = new Float32Array(N);               // metres of the depth that are gas
    this.ring = new Float32Array(N);              // which stripe lies here, counted as it was poured
    this.was = new Float32Array(N); this.old = new Float32Array(N); this.gain = new Float32Array(N);
    this.into = new Float32Array(N); this.out = new Float32Array(N);
    this.mark = new Uint8Array(N); this.top = new Float32Array(N);
    for (let c = 0; c < N; c++) {
      const x = DOMAIN.x + ((c % NX) + 0.5) * DX, z = DOMAIN.z + (((c / NX) | 0) + 0.5) * DX;
      this.top[c] = (x < ROOM.x1 ? ceilingAt(x, z) : ROOM.h) - ROOF;
    }
    this.clear();
  }

  // The settings. Every step, as the lab may have changed them.
  with({ rise, stripe }) { this.rise = rise; this.every = stripe.every / 1000; return this; }

  // What is in the room already, or comes in through the door, has stripes too: wide swirls.
  clear() {
    this.raw.fill(0); this.air.fill(0); this.count = this.due = 0;
    for (let c = 0; c < N; c++) {
      const x = (c % NX) * DX, z = ((c / NX) | 0) * DX;
      this.ring[c] = x * 1.1 + z * 0.5 + 0.7 * Math.sin(z * 1.9 + x * 0.6) + 0.4 * Math.sin(x * 2.7 - z * 1.2);
    }
  }

  // Poured: `vol` in all, and `add` metres of it into cell c. Before the depth changes.
  // A big pipe has wider stripes, or they would be too many to see.
  pour(vol) { this.due += vol / this.every; }
  add(c, add) {
    const { ring, raw } = this; raw[c] += add;
    ring[c] += (this.count - ring[c]) * (add / (this.sim.h[c] + add + 1e-9));
  }

  // What flows takes its share along. Before the solver moves the depth; r: its step over the size of a cell.
  carry(r) {
    const { raw, air, ring, gain, into, out } = this, { h, qx, qz, k } = this.sim, S = NX + 1; let any = false;
    const pass = (from, to, q) => {
      if (!any) { any = true; gain.fill(0); into.fill(0); out.fill(0); this.was.set(raw); this.old.set(air); }
      const d = q * r * k[from], part = d / h[from]; if (!(d > 0)) return;
      out[from] += d; into[to] += d; gain[to] += d * ring[from];
      const a = this.was[from] * part, g = this.old[from] * part;
      raw[from] -= a; raw[to] += a; air[from] -= g; air[to] += g;
    };
    for (let j = 0; j < NZ; j++) for (let i = 1, o = j * S + 1, c = j * NX + 1; i < NX; i++, o++, c++) {
      const q = qx[o]; if (q > 0) pass(c - 1, c, q); else if (q < 0) pass(c, c - 1, -q);
    }
    for (let c = NX; c < N; c++) { const q = qz[c]; if (q > 0) pass(c - NX, c, q); else if (q < 0) pass(c, c - NX, -q); }
    if (!any) return;                             // it stands still
    for (let c = 0; c < N; c++) {
      if (raw[c] < 0) raw[c] = 0; if (air[c] < 0) air[c] = 0; if (into[c] === 0) continue;
      const left = Math.max(0, h[c] - out[c]); ring[c] = (ring[c] * left + gain[c]) / (left + into[c]);
    }
  }

  // Foam gives way downhill. Held back along x and z on their own it would lie in a diamond, so each of the two gets
  // its share: how much of the slope between cells a and b goes that way. side: to the next cell across.
  share(a, b, side) {
    const { b: bed, h } = this.sim, ea = bed[a] + h[a], eb = bed[b] + h[b], along = Math.abs(eb - ea);
    const at = (n, e) => (n < 0 || n >= N || bed[n] > e ? e : bed[n] + h[n]);
    const across = (at(a + side, ea) - at(a - side, ea) + at(b + side, eb) - at(b - side, eb)) / 4;
    const all = Math.sqrt(along * along + across * across); return all < 1e-6 ? 1 : Math.max(0.25, along / all);
  }

  // The drain takes of everything alike.
  before() { this.was.set(this.sim.h); }
  after() {
    const { was, raw, air } = this, { h } = this.sim;
    for (let c = 0; c < N; c++) if (h[c] < was[c]) { const f = h[c] / was[c]; raw[c] *= f; air[c] *= f; }
  }

  // It swells while there is room, then sinks down to `rest` of the gas it had.
  grow(dt) {
    const { raw, air, top } = this, { b, h, level } = this.sim, { times, speed, settle, rest } = this.rise;
    const turn = 1 - Math.exp(-dt * speed), leave = 1 - Math.exp(-dt * settle), full = level > FLOOD.max;
    this.count += Math.min(this.due, dt * MOST); this.due = 0;
    for (let c = 0; c < N; c++) {
      if (raw[c] > 0 && !full && b[c] + h[c] < top[c]) {
        const d = raw[c] < THIN ? raw[c] : raw[c] * turn, gas = d * (times - 1);
        raw[c] -= d; air[c] += gas; h[c] += gas;
      }
      if (air[c] <= 0) continue;
      const over = air[c] - rest * (times - 1) * Math.max(0, h[c] - raw[c] - air[c]);
      if (over > 0) { const d = Math.min(h[c], over * leave); air[c] -= d; h[c] -= d; }
    }
  }

  // For the picture: the stripes, drawn on a little beyond the edge, or there would be a hundred of them on its rim.
  show(tex) {
    const { ring, mark } = this, { h } = this.sim; let rim = [];
    const near = (c, f) => { const i = c % NX; if (i) f(c - 1); if (i < NX - 1) f(c + 1); if (c >= NX) f(c - NX); if (c < N - NX) f(c + NX); };
    let most = 0; const thick = (m) => { if (h[m] > most) most = h[m]; };
    for (let c = 0; c < N; c++) {
      mark[c] = 0; if (h[c] < 4e-4) continue;
      // The film at the foot of a heap came first and has another stripe. It takes that of the foam over it.
      tex[c * 4 + 3] = ring[c]; most = 0; near(c, thick); if (h[c] > most * 0.35) mark[c] = 1;
    }
    for (let c = 0; c < N; c++) if (mark[c] === 1) near(c, (m) => { if (!mark[m]) { mark[m] = 255; rim.push(m); } });
    for (let it = 1; it <= EDGE; it++) {
      const next = [];
      for (const c of rim) { let v = 0, n = 0; near(c, (m) => { if (mark[m] && mark[m] <= it) { v += tex[m * 4 + 3]; n++; } }); tex[c * 4 + 3] = v / n; }
      for (const c of rim) mark[c] = it + 1;
      if (it < EDGE) for (const c of rim) near(c, (m) => { if (!mark[m]) { mark[m] = 255; next.push(m); } });
      rim = next;
    }
    // Without the steps of the cells, along x and then along z. The stripes stay sharp: only where they run gets smoother.
    const { old } = this;
    for (const s of [1, NX]) {
      for (let c = 0; c < N; c++) old[c] = tex[c * 4 + 3];
      for (let c = NX; c < N - NX; c++) {
        if (!mark[c]) continue; const v = old[c];
        tex[c * 4 + 3] = v * 0.5 + (mark[c - s] ? old[c - s] : v) * 0.25 + (mark[c + s] ? old[c + s] : v) * 0.25;
      }
    }
  }
}
