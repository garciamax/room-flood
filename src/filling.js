// Which liquid fills the room, and the stains it leaves. There is only ever one: choosing another changes all of it at
// once, from every tap and pipe, in the air and on the floor. How it moves changes at that moment, its look within half
// a second. Stains stay, and water washes them off.
//
// 0 is the room's own: water, or in the bar beer. It looks as the room says and leaves no stains, and as long as
// nothing else was chosen, none of this runs. Stains are kept for the floor on the grid of the water, and for walls and
// ceiling on sheets of their own. They are packed as layers of one texture; see LAYER.
import * as THREE from 'three';
import { ROOM, WELL, WINDOW, LIGHT, DX, NX, NZ, LIQUID, LIQUIDS, clamp } from './config.js';
import { Swelling } from './swelling.js';

const N = NX * NZ, BANK = 0.0004, FILM = 0.0015, FADE = 0.5;
const SAME = 0.003;                              // closer than this, the screen shows no difference
export const TOP = Math.max(ROOM.h, WELL?.h ?? 0, WINDOW.top ?? 0);
// The floor, four walls, the ceiling, and how high up things beside each spot of the floor are stained.
export const LAYER = { floor: 0, walls: 1, ceiling: 5, line: 6 }, LAYERS = 7;
const [WX, WZ] = [ROOM.x1 - ROOM.x0, ROOM.z1 - ROOM.z0];

// Stains fade into each other best halfway between linear light and what the screen shows: its square root.
const tone = (css) => { const c = new THREE.Color(css); return [c.r, c.g, c.b].map(Math.sqrt); };
const stainOf = (l) => (l.stain ? [...tone(l.stain.color), l.stain.cover] : [0, 0, 0, 0]);
const STAIN = LIQUIDS.map((l) => new Float32Array(stainOf(l)));
// Works out again what follows from the settings. For the lab, where they change while the game runs.
export function refresh() { LIQUIDS.forEach((l, k) => STAIN[k].set(stainOf(l))); }

// How a liquid looks. own: how much of it is the room's own, whose drops and foam have colours in LIQUID.
export const OWN = {
  sigma: LIGHT.sigma ?? [0.42, 0.13, 0.11], scatter: LIGHT.scatter ?? [0.05, 0.115, 0.105],
  cloud: 0, body: [0, 0, 0], calm: 0, froth: LIQUID.white, lather: 0, own: 1,
  stripe: [0, 0, 0, 0],
};
// The colour of its stripes, and how well they cover.
const stripeOf = (l) => {
  if (!l.stripe) return OWN.stripe; const { r, g, b } = new THREE.Color(l.stripe.color);
  return [r, g, b, l.stripe.cover];
};
const lookOf = (k) => {
  if (!k) return OWN; const { absorb: sigma, cloud, body, calm, froth, lather } = LIQUIDS[k];
  return { sigma, cloud, body, calm, froth, lather, scatter: [0, 0, 0], own: 0, stripe: stripeOf(LIQUIDS[k]) };
};
const lerp = (a, b, t) => a + (b - a) * t;
// What spans a thousandfold goes by powers, or it would all happen in the first moment.
const power = (a, b, t) => Math.exp(lerp(Math.log(Math.max(a, 0.02)), Math.log(Math.max(b, 0.02)), t));
function between(a, b, t) {
  const p = a.cloud * (1 - t), q = b.cloud * t, each = (f, k) => a[k].map((v, i) => f(v, b[k][i], t));
  return {
    stripe: each(lerp, 'stripe'),
    sigma: each(power, 'sigma'), scatter: each(lerp, 'scatter'), froth: each(lerp, 'froth'), cloud: power(a.cloud, b.cloud, t),
    body: a.body.map((v, i) => (v * p + b.body[i] * q) / Math.max(1e-6, p + q)), calm: lerp(a.calm, b.calm, t), lather: lerp(a.lather, b.lather, t), own: lerp(a.own, b.own, t),
  };
}

const up = new THREE.Vector3(), at = new THREE.Vector3(), turn = new THREE.Quaternion();

export class Filling {
  constructor(sim) {
    this.sim = sim; this.now = 0; this.from = OWN; this.t = 1;
    this.stained = false; this.data = null; this.dirty = new Set(); this.runs = []; this.turn = 0; this.wait = 0; this.use();
  }

  // Takes over the settings of the liquid. Every step, as the lab may have changed them.
  use() {
    const l = LIQUIDS[this.now], own = !this.now;
    this.other = !own; this.mark = STAIN[this.now]; this.jet = l.jet; this.splash = l.splash;
    this.vis = 3 * l.visc; this.hold = l.hold; this.fade = l.fade;
    this.fizz = own ? LIQUID.fizz : l.fizz; this.dens = own ? 1 : l.dens; this.grip = own ? 0 : l.grip;
    this.lather = own ? 0 : l.lather;
    this.loose = own ? 0 : l.loose;                // above 0: grains, not a liquid
    this.rise = own || !l.rise ? null : (this.swelling ??= new Swelling(this.sim)).with(l);
    // How hard it pushes, brakes and carries next to water: less if it is lighter, never more.
    this.heft = Math.min(1, this.dens);
  }

  pick(k) {
    if (k === this.now) return;
    this.from = this.look(); this.t = 0; this.now = k; this.swelling?.clear(); this.use(); this.runs = []; if (this.mark[3] > 0) this.start();
  }

  // Another liquid is here, or the last of it is still fading.
  get on() { return this.now > 0 || this.t < 1; }

  look() { const to = lookOf(this.now); return this.t < 1 ? between(this.from, to, this.t) : to; }

  // The liquid stays the same, the room is clean again.
  reset() { this.swelling?.clear(); this.wipe(); if (this.mark[3] > 0) this.start(); }

  wipe() {
    if (!this.stained) return; this.stained = false; this.runs = [];
    this.floor.fill(0); this.line.fill(-1); for (const w of this.walls) w.fill(0);
    this.data.fill(0); for (let l = 0; l < LAYERS; l++) this.dirty.add(l);
  }

  start() {
    this.stained = true; if (this.data) return;
    this.data = new Uint8Array(N * 4 * LAYERS); this.line = new Float32Array(N).fill(-1);
    this.floor = new Float32Array(N * 4); this.walls = Array.from({ length: 5 }, () => new Float32Array(N * 4));   // red, green, blue, how much
  }

  step(dt) {
    this.t = Math.min(1, this.t + dt / FADE); if (!this.stained) return;
    this.stainFloor(dt); this.stainWall(dt); this.runDown(dt);
    // Once the last stain is washed off, all of this can rest.
    if (this.mark[3] > 0 || (this.wait -= dt) > 0) return; this.wait = 1;
    const clean = (A) => { for (let i = 3; i < A.length; i += 4) if (A[i] > 0) return false; return true; };
    if (clean(this.floor) && this.walls.every(clean)) this.wipe();
  }

  // --- stains
  done(A, i, M) { return A[i + 3] === M[3] && (M[3] === 0 || (A[i] === M[0] && A[i + 1] === M[1] && A[i + 2] === M[2])); }

  // Bring one stain towards M: soak: how much of the way there, wash: the same if it gets cleaner.
  touch(A, i, M, soak, wash) {
    if (this.done(A, i, M)) return false;
    const a = A[i + 3], t = M[3];
    if (t > 0) {
      const w = a < 0.01 ? 1 : (Math.min(1, soak) * t) / Math.max(t, a);
      for (let q = 0; q < 3; q++) { const d = M[q] - A[i + q]; A[i + q] = Math.abs(d) < SAME ? M[q] : A[i + q] + d * w; }
    }
    A[i + 3] = Math.abs(t - a) < SAME ? t : t > a ? a + (t - a) * Math.min(1, soak) : a - (a - t) * Math.min(1, wash);
    if (A[i + 3] < 0.004) A[i + 3] = 0;
    return true;
  }

  // Colours go to the texture multiplied by how much there is, so that clean spots do not darken their edges.
  show(layer, i, A) {
    const o = layer * N * 4 + i, a = A[i + 3], D = this.data;
    D[o] = A[i] * a * 255; D[o + 1] = A[i + 1] * a * 255; D[o + 2] = A[i + 2] * a * 255; D[o + 3] = a * 255;
    this.dirty.add(layer);
  }

  mount(c, y) {
    if (this.line[c] === y) return; this.line[c] = y;
    this.data[(LAYER.line * N + c) * 4 + 3] = clamp((y + 0.05) / (TOP + 0.05), 0, 1) * 255; this.dirty.add(LAYER.line);
  }

  stainFloor(dt) {
    const { b, h, u, w } = this.sim, { floor, line, mark: M } = this, clean = M[3] === 0;
    const half = (this.half = 1 - (this.half ?? 0)); dt *= 2;      // half the floor each step
    // Behind a shut door it stands high, and that would show on the front of the door.
    const { iDoor } = this.sim, shut = this.sim.door < 0.02;
    for (let c = half ? 0 : N >> 1, end = half ? N >> 1 : N; c < end; c++) {
      const d = h[c]; if (d < FILM || (shut && c % NX >= iDoor)) continue;
      const top = b[c] + d, i = c * 4;
      // Most of it is as dirty, or as clean, as it gets.
      if (this.done(floor, i, M) && (clean || top < line[c] + 0.002)) continue;
      const x = c % NX, j = (c / NX) | 0, sp = Math.hypot(u[c + j], w[c]);
      if (this.touch(floor, i, M, dt * 4, dt * (0.25 + 1.2 * Math.min(1.5, sp)))) this.show(LAYER.floor, i, floor);
      if (!clean) this.mount(c, Math.max(line[c], top)); else if (floor[i + 3] < 0.02) this.mount(c, -1);
      // The foot of whatever stands beside it. Its top has a stain of its own once something lands there.
      for (const n of [x ? c - 1 : c, x < NX - 1 ? c + 1 : c, j ? c - NX : c, j < NZ - 1 ? c + NX : c]) {
        if (b[n] < top || h[n] > BANK || line[n] > b[n] - 0.02) continue;
        for (let q = 0; q < 4; q++) floor[n * 4 + q] = floor[i + q];
        this.mount(n, line[c]); this.show(LAYER.floor, n * 4, floor);
      }
    }
  }

  // The walls up to where the water stands, one wall each step.
  stainWall(dt) {
    const { b, h, u, w } = this.sim, s = (this.turn = (this.turn + 1) % 4), A = this.walls[s], M = this.mark, t = dt * 4;
    for (let p = 0; p < NX; p++) {
      const k = (p + 0.5) / NX, x = s < 2 ? [ROOM.x0 + 0.03, ROOM.x1 - 0.03][s] : ROOM.x0 + k * WX;
      const z = s < 2 ? ROOM.z0 + k * WZ : [ROOM.z0 + 0.03, ROOM.z1 - 0.03][s - 2];
      const c = this.sim.cell(x, z); if (h[c] < FILM || b[c] > TOP) continue;
      const sp = Math.hypot(u[c + ((c / NX) | 0)], w[c]);
      const lo = clamp(Math.floor((b[c] / TOP) * NZ), 0, NZ - 1), hi = clamp(Math.floor(((b[c] + h[c]) / TOP) * NZ), 0, NZ - 1);
      for (let q = lo; q <= hi; q++) {
        const i = (p + q * NX) * 4;
        if (this.touch(A, i, M, t * 4, t * (0.25 + Math.min(1.5, sp)))) this.show(LAYER.walls + s, i, A);
      }
    }
  }

  // A drop hits a wall (0 to 3: x0, x1, z0, z1) or the ceiling (4).
  hit(s, x, y, z) {
    if (!this.stained) return; const dirty = this.mark[3] > 0;
    const p = ((s < 2 ? (z - ROOM.z0) / WZ : (x - ROOM.x0) / WX)) * NX, q = (s < 4 ? y / TOP : (z - ROOM.z0) / WZ) * NZ;
    this.blot(s, p, q, 0.02 + Math.random() * 0.03, 0.55, 0.12);
    if (s < 4 && Math.random() < 0.02 && this.runs.length < 160) {
      const v = (0.1 + Math.random() * 0.35) * (dirty ? 1 : 3) * (this.hold > 0 ? 0.35 : 1);
      this.runs.push({ s, p, q, v, left: dirty ? 0.1 + Math.random() ** 2 * 1.1 : TOP });
    }
  }

  blot(s, p, q, r, soak, wash) {
    const A = this.walls[s], M = this.mark;
    const rp = Math.max(0.6, (r / (s < 2 ? WZ : WX)) * NX), rq = Math.max(0.6, (r / (s < 4 ? TOP : WZ)) * NZ);
    for (let j = Math.max(0, Math.ceil(q - 0.5 - rq)); j <= Math.min(NZ - 1, q - 0.5 + rq); j++) {
      for (let i = Math.max(0, Math.ceil(p - 0.5 - rp)); i <= Math.min(NX - 1, p - 0.5 + rp); i++) {
        const d = ((i + 0.5 - p) / rp) ** 2 + ((j + 0.5 - q) / rq) ** 2; if (d > 1) continue;
        const o = (i + j * NX) * 4; if (this.touch(A, o, M, soak * (1.3 - d), wash)) this.show(LAYER.walls + s, o, A);
      }
    }
  }

  // Drops that crawl down a wall and leave a streak. Water runs down in a sheet.
  runDown(dt) {
    const dirty = this.mark[3] > 0;
    for (const R of this.runs) {
      const d = R.v * dt * (0.4 + Math.random() * 1.2); R.q -= (d / TOP) * NZ; R.left -= d;
      if (R.q > 0) this.blot(R.s, R.p, R.q, dirty ? 0.012 : 0.09, 0.35, 0.25); else R.left = 0;
    }
    this.runs = this.runs.filter((R) => R.left > 0);
  }

  // --- things. Each has one stain below one line, which turns with it: n is what was up when it was made, in the
  // body's own axes, and d how far from its middle it reaches that way.
  dip(B, dt) {
    const M = this.mark; if (M[3] < 0.01 && !B.coat) return;
    const o = this.dipped ??= {}; this.sim.sample(B.pos.x, B.pos.z, o); if (o.h < FILM) return;
    this.coat(B, clamp(o.eta - B.pos.y, -B.rad, B.rad), dt * 3, dt * 0.35 * B.wet);
  }

  dab(B, x, y, z) {
    if (this.mark[3] < 0.01 && !B.coat) return;
    const n = B.coat?.n; if (n) up.copy(n).applyQuaternion(B.quat); else up.set(0, 1, 0);
    this.coat(B, clamp(at.set(x, y, z).sub(B.pos).dot(up) + 0.04, -B.rad, B.rad), 0.03, 0.012, true);
  }

  coat(B, d, soak, wash, same = false) {
    const M = this.mark, C = (B.coat ??= { a: [0, 0, 0, 0], n: null, d: -9 });
    this.touch(C.a, 0, M, soak, wash);
    if (M[3] < 0.01) { if (C.a[3] === 0) B.coat = null; return; }
    up.set(0, 1, 0).applyQuaternion(turn.copy(B.quat).invert());
    if (!C.n) { C.n = up.clone(); C.d = d; } else if (same || up.dot(C.n) > 0.92) C.d = Math.max(C.d, d); else C.d += (B.rad - C.d) * Math.min(1, soak);
  }
}
