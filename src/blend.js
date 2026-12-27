// Which liquid is where, and what it leaves behind. The water of the room (in the bar: beer) is what remains when nothing else was poured, and as
// long as nothing was, none of this runs: `live` lists the other liquids in the room by their place in LIQUIDS.
//
// f[k][c] is the share of liquid k in the water of cell c, from 0 to 1. The solver carries it along with the
// flow. Stains are kept for the floor on the grid of the water, and for walls and ceiling on sheets of their own.
// Everything is packed as layers of one texture; see LAYER.
import * as THREE from 'three';
import { ROOM, WELL, WINDOW, DOMAIN, DX, NX, NZ, BASINS, LIQUID, LIQUIDS, clamp } from './config.js';

const N = NX * NZ, KINDS = LIQUIDS.length, BANK = 0.0004;
const FILM = 0.0015;
export const TOP = Math.max(ROOM.h, WELL?.h ?? 0, WINDOW.top ?? 0);
// Two layers for the shares of up to seven liquids, with the height of the stain in the last channel; then the
// stain on the floor, four walls and the ceiling; then the shares inside baths and sinks.
export const LAYER = { mix: 0, floor: 2, walls: 3, ceiling: 7, cups: 8 };
export const LAYERS = BASINS.length ? 10 : 8;
const [WX, WZ] = [ROOM.x1 - ROOM.x0, ROOM.z1 - ROOM.z0];

// Stains fade into each other best halfway between linear light and what the screen shows: its square root.
const tone = (css) => { const c = new THREE.Color(css); return [c.r, c.g, c.b].map(Math.sqrt); };
const stainOf = (l) => (l.stain ? [...tone(l.stain.color), l.stain.cover] : null), STAIN = LIQUIDS.map(stainOf);
const thickOf = (l) => Math.log(3 * l.visc), THICK = LIQUIDS.map(thickOf);
const up = new THREE.Vector3(), at = new THREE.Vector3(), turn = new THREE.Quaternion();

export class Blend {
  constructor(sim) {
    this.sim = sim; this.live = []; this.f = []; this.m = [];
    this.data = new Uint8Array(N * 4 * LAYERS); this.dirty = new Set();
    this.mark = [0, 0, 0, 0]; this.runs = []; this.turn = 0;
  }

  reset() {
    if (!this.live.length) return;
    this.live = []; this.runs = [];
    for (const f of this.f) f?.fill(0);
    this.floor.fill(0); this.line.fill(-1); for (const w of this.walls) w.fill(0);
    this.data.fill(0); for (let l = 0; l < LAYERS; l++) this.dirty.add(l);
  }

  // The first drop of a liquid since the last reset.
  start(k) {
    if (!this.floor) {
      const cells = () => new Float32Array(N);
      this.vis = cells(); this.hold = cells(); this.fade = cells(); this.fizz = cells();
      this.floor = new Float32Array(N * 4); this.line = cells().fill(-1);      // red, green, blue, how much
      this.walls = Array.from({ length: 5 }, () => new Float32Array(N * 4));
    }
    this.f[k] ??= new Float32Array(N); this.m[k] ??= new Float32Array(N); this.live.push(k);
  }

  // `add` metres of liquid k are about to join the `h` metres in cell c.
  pour(c, h, add, k = 0) {
    if (k && !this.live.includes(k)) this.start(k);
    if (!(add > 0)) return;
    const s = add / (h + add);
    for (const l of this.live) this.f[l][c] *= 1 - s;
    if (k) this.f[k][c] += s;
  }

  // --- moving with the water. qx, qz: flow through the faces; k: the part of it that cell really had to give
  carry(r) {
    const { h, qx, qz, k } = this.sim, S = NX + 1;
    for (const l of this.live) {
      const f = this.f[l], m = this.m[l];
      for (let c = 0; c < N; c++) m[c] = f[c] * h[c];
      for (let j = 0; j < NZ; j++) for (let i = 1; i < NX; i++) {
        const q = qx[i + j * S]; if (q === 0) continue;
        const R = i + j * NX, from = q > 0 ? R - 1 : R, a = q * r * k[from] * f[from];
        m[R - 1] -= a; m[R] += a;
      }
      for (let c = NX; c < N; c++) {
        const q = qz[c]; if (q === 0) continue;
        const from = q > 0 ? c - NX : c, a = q * r * k[from] * f[from];
        m[c - NX] -= a; m[c] += a;
      }
    }
  }

  settle() {
    const { h } = this.sim;
    for (const l of this.live) {
      const f = this.f[l], m = this.m[l];
      for (let c = 0; c < N; c++) if (h[c] > 1e-7) f[c] = clamp(m[c] / h[c], 0, 1);
    }
  }

  // How thick, how stiff and how foamy it is in every cell. A little water thins slime a lot, so that goes by powers.
  properties() {
    const { live, vis, hold, fade, fizz } = this, { h } = this.sim, W = LIQUIDS[0];
    for (let c = 0; c < N; c++) {
      if (h[c] <= 0) { vis[c] = 1.2e-5; hold[c] = 0; continue; }
      let w = 1, e = 0, y = 0, a = 0, z = 0;
      for (const l of live) {
        const s = this.f[l][c], L = LIQUIDS[l]; if (s === 0) continue;
        w -= s; e += s * THICK[l]; y += s * s * L.hold; a += s * L.fade; z += s * L.fizz;
      }
      w = Math.max(0, w); vis[c] = w > 0.9999 ? 1.2e-5 : Math.exp(e + w * THICK[0]); hold[c] = y;
      fade[c] = a + (w * (h[c] < 0.02 ? 2.5 : W.fade)) / LIQUID.keep; fizz[c] = z + w * LIQUID.fizz;
    }
  }

  // How heavy and how sticky it is in one cell.
  feel(c, out) {
    out.dens = 1; out.grip = 0;
    for (const l of this.live) { const s = this.f[l][c]; out.dens += s * (LIQUIDS[l].dens - 1); out.grip += s * LIQUIDS[l].grip; }
  }

  // One liquid out of the mixture, by chance: what a drop thrown up from here is made of.
  main(c) {
    if (!this.live.length) return 0;
    let r = Math.random(); for (const l of this.live) if ((r -= this.f[l][c]) < 0) return l;
    return 0;
  }

  // --- stains
  // What the mixture in a cell leaves on whatever it touches, in `mark`.
  marking(c) {
    const M = this.mark, F = this.f; let W = 0; M[0] = M[1] = M[2] = M[3] = 0;
    for (const l of this.live) {
      const s = F[l][c]; if (s < 0.002) continue;
      const S = STAIN[l]; if (!S) continue;                 // clean water in a room full of beer
      const a = (S[3] * s * 7) / (1 + 6 * s);
      M[0] += S[0] * a; M[1] += S[1] * a; M[2] += S[2] * a; W += a;
    }
    if (W) { M[0] /= W; M[1] /= W; M[2] /= W; M[3] = Math.min(1, W); }
    return M;
  }

  // Bring one stain towards M: soak: how much of the way there, wash: the same if it gets cleaner.
  touch(A, i, M, soak, wash) {
    const a = A[i + 3], t = M[3]; if (a === 0 && t === 0) return false;
    if (t > 0) {
      const w = a < 0.01 ? 1 : (Math.min(1, soak) * t) / Math.max(t, a);
      for (let q = 0; q < 3; q++) A[i + q] += (M[q] - A[i + q]) * w;
    }
    A[i + 3] = t > a ? a + (t - a) * Math.min(1, soak) : a - (a - t) * Math.min(1, wash);
    if (A[i + 3] < 0.004) A[i + 3] = 0;
    return true;
  }

  // Colours go to the texture multiplied by how much there is, so that clean spots do not darken their edges.
  show(layer, i, A) {
    const o = layer * N * 4 + i, a = A[i + 3], D = this.data;
    D[o] = A[i] * a * 255; D[o + 1] = A[i + 1] * a * 255; D[o + 2] = A[i + 2] * a * 255; D[o + 3] = a * 255;
    this.dirty.add(layer);
  }

  step(dt) {
    if (!this.live.length) return;
    this.stainFloor(dt); this.stainWall(dt); this.runDown(dt);
  }

  stainFloor(dt) {
    const { b, h, u, w } = this.sim, { floor, line } = this;
    const half = (this.half = 1 - (this.half ?? 0)); dt *= 2;      // half the floor each step
    for (let c = half ? 0 : N >> 1, end = half ? N >> 1 : N; c < end; c++) {
      const d = h[c]; if (d < FILM) continue;
      const M = this.marking(c), j = (c / NX) | 0, sp = Math.hypot(u[c + j], w[c]);
      if (!this.touch(floor, c * 4, M, dt * 4, dt * (0.25 + 1.2 * Math.min(1.5, sp)))) continue;
      const a = floor[c * 4 + 3], i = c % NX;
      if (M[3] > 0.01) line[c] = Math.max(line[c], b[c] + d); else if (a < 0.02) line[c] = -1;
      this.show(LAYER.floor, c * 4, floor);
      // The foot of whatever stands beside it. Its top has a stain of its own once something lands there.
      for (const n of [i ? c - 1 : c, i < NX - 1 ? c + 1 : c, j ? c - NX : c, j < NZ - 1 ? c + NX : c]) {
        if (b[n] < b[c] + d || h[n] > BANK || line[n] > b[n] - 0.02) continue;
        for (let q = 0; q < 4; q++) floor[n * 4 + q] = floor[c * 4 + q];
        line[n] = line[c]; this.show(LAYER.floor, n * 4, floor);
      }
    }
  }

  // The walls up to where the water stands, one wall each step.
  stainWall(dt) {
    const { b, h, u, w } = this.sim, s = (this.turn = (this.turn + 1) % 4), A = this.walls[s], t = dt * 4;
    for (let p = 0; p < NX; p++) {
      const k = (p + 0.5) / NX, x = s < 2 ? [ROOM.x0 + 0.03, ROOM.x1 - 0.03][s] : ROOM.x0 + k * WX;
      const z = s < 2 ? ROOM.z0 + k * WZ : [ROOM.z0 + 0.03, ROOM.z1 - 0.03][s - 2];
      const c = this.sim.cell(x, z); if (h[c] < FILM || b[c] > TOP) continue;
      const M = this.marking(c), sp = Math.hypot(u[c + ((c / NX) | 0)], w[c]);
      const lo = clamp(Math.floor((b[c] / TOP) * NZ), 0, NZ - 1), hi = clamp(Math.floor(((b[c] + h[c]) / TOP) * NZ), 0, NZ - 1);
      for (let q = lo; q <= hi; q++) {
        const i = (p + q * NX) * 4;
        if (this.touch(A, i, M, t * 4, t * (0.25 + Math.min(1.5, sp)))) this.show(LAYER.walls + s, i, A);
      }
    }
  }

  // A drop of liquid k hits a wall (0 to 3: x0, x1, z0, z1) or the ceiling (4).
  hit(s, x, y, z, k) {
    if (!this.live.length) return;
    const p = ((s < 2 ? (z - ROOM.z0) / WZ : (x - ROOM.x0) / WX)) * NX, q = (s < 4 ? y / TOP : (z - ROOM.z0) / WZ) * NZ;
    this.blot(s, p, q, k, 0.02 + Math.random() * 0.03, 0.55, 0.12);
    // Water runs down in a sheet and takes along what was running there.
    if (!STAIN[k]) for (const R of this.runs) if (STAIN[R.k] && R.s === s && Math.abs(R.p - p) < 3) R.left = 0;
    if (s < 4 && Math.random() < 0.02 && this.runs.length < 160) {
      const thick = LIQUIDS[k].hold > 0, v = (0.1 + Math.random() * 0.35) * (STAIN[k] ? 1 : 3) * (thick ? 0.35 : 1);
      this.runs.push({ s, p, q, k, v, left: STAIN[k] ? 0.1 + Math.random() ** 2 * 1.1 : TOP });
    }
  }

  blot(s, p, q, k, r, soak, wash) {
    const A = this.walls[s], M = this.mark, S = STAIN[k]; if (S) for (let i = 0; i < 4; i++) M[i] = S[i]; else M.fill(0);
    const rp = Math.max(0.6, (r / (s < 2 ? WZ : WX)) * NX), rq = Math.max(0.6, (r / (s < 4 ? TOP : WZ)) * NZ);
    for (let j = Math.max(0, Math.ceil(q - 0.5 - rq)); j <= Math.min(NZ - 1, q - 0.5 + rq); j++) {
      for (let i = Math.max(0, Math.ceil(p - 0.5 - rp)); i <= Math.min(NX - 1, p - 0.5 + rp); i++) {
        const d = ((i + 0.5 - p) / rp) ** 2 + ((j + 0.5 - q) / rq) ** 2; if (d > 1) continue;
        const o = (i + j * NX) * 4; if (this.touch(A, o, M, soak * (1.3 - d), wash)) this.show(LAYER.walls + s, o, A);
      }
    }
  }

  // Drops that crawl down a wall and leave a streak.
  runDown(dt) {
    for (const R of this.runs) {
      const d = R.v * dt * (0.4 + Math.random() * 1.2); R.q -= (d / TOP) * NZ; R.left -= d;
      if (R.q > 0) this.blot(R.s, R.p, R.q, R.k, STAIN[R.k] ? 0.012 : 0.09, 0.35, 0.25); else R.left = 0;
    }
    this.runs = this.runs.filter((R) => R.left > 0);
  }

  // --- things. Each has one stain below one line, which turns with it: n is what was up when it was made, in the
  // body's own axes, and d how far from its middle it reaches that way.
  dip(B, dt) {
    const o = this.dipped ??= {}; this.sim.sample(B.pos.x, B.pos.z, o); if (o.h < FILM) return;
    const M = this.marking(this.sim.cell(B.pos.x, B.pos.z)); if (M[3] < 0.01 && !B.coat) return;
    this.coat(B, M, clamp(o.eta - B.pos.y, -B.rad, B.rad), dt * 3, dt * 0.35 * B.wet);
  }

  dab(B, x, y, z, k) {
    if (!STAIN[k] && !B.coat) return;
    const M = this.mark, S = STAIN[k]; if (S) for (let i = 0; i < 4; i++) M[i] = S[i]; else M.fill(0);
    const n = B.coat?.n; if (n) up.copy(n).applyQuaternion(B.quat); else up.set(0, 1, 0);
    this.coat(B, M, clamp(at.set(x, y, z).sub(B.pos).dot(up) + 0.04, -B.rad, B.rad), 0.03, 0.012, true);
  }

  coat(B, M, d, soak, wash, same = false) {
    const C = (B.coat ??= { a: [0, 0, 0, 0], n: null, d: -9 });
    this.touch(C.a, 0, M, soak, wash);
    if (M[3] < 0.01) { if (C.a[3] === 0) { C.n = null; C.d = -9; } return; }
    up.set(0, 1, 0).applyQuaternion(turn.copy(B.quat).invert());
    if (!C.n) { C.n = up.clone(); C.d = d; } else if (same || up.dot(C.n) > 0.92) C.d = Math.max(C.d, d); else C.d += (B.rad - C.d) * Math.min(1, soak);
  }

  // --- for the graphics card
  pack(layer, i0, i1, j0, j1, flag) {
    if (!this.live.length) return;
    const D = this.data, o = layer * N * 4, put = (c, l) => (l < 5 ? o + c * 4 + l - 1 : o + (N + c) * 4 + l - 5);
    const byte = this.live.map((l) => [l, this.f[l]]);
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      const c = i + j * NX; for (const [l, f] of byte) D[put(c, l)] = flag[c] === 1 ? Math.sqrt(f[c]) * 255 : 0;
      if (layer === LAYER.mix) D[o + (N + c) * 4 + 3] = clamp((this.line[c] + 0.05) / (TOP + 0.05), 0, 1) * 255;
    }
    // Dry banks take over what lies beside them, as the surface does, or every puddle would have a rim of water.
    for (let it = 1; it <= 3; it++) for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      const c = i + j * NX; if (flag[c] !== it + 1) continue;
      for (const [l] of byte) {
        let s = 0, n = 0; const add = (m) => { if (flag[m] && flag[m] <= it) { s += D[put(m, l)]; n++; } };
        if (i > i0) add(c - 1); if (i < i1 - 1) add(c + 1); if (j > j0) add(c - NX); if (j < j1 - 1) add(c + NX);
        if (n) D[put(c, l)] = s / n;
      }
    }
    this.dirty.add(layer).add(layer + 1);
  }

  // The flood passes under a bath: what is seen there is what lies on the open floor beside it.
  under(cells, from) {
    if (!this.live.length) return; const D = this.data;
    for (const c of cells) for (const l of [0, N]) for (let q = 0; q < 4; q++) D[(l + c) * 4 + q] = D[(l + from[c]) * 4 + q];
  }

  // How much of liquid k is in the room, in cubic metres.
  amount(k) {
    const f = this.f[k], { h } = this.sim; let v = 0; if (!f) return 0;
    for (let c = 0; c < N; c++) v += f[c] * h[c]; return v * DX * DX;
  }
}

// For the shaders, two tables of four liquids each, one column for each liquid. a: what it swallows and how cloudy it
// is, b: its colour and how calm it is, c: its colour times its cloudiness, f: its foam.
const columns = (of) => [1, 5].map((first) => new THREE.Matrix4().fromArray(
  [0, 1, 2, 3].flatMap((i) => (LIQUIDS[first + i] ? of(LIQUIDS[first + i]) : [0, 0, 0, 0]))));
const SHOWN = {
  a: (l) => [...l.absorb, l.cloud], b: (l) => [...l.body, l.calm],
  c: (l) => [...l.body.map((v) => v * l.cloud), 0], f: (l) => [...l.froth, 0],
};
export const TABLE = Object.fromEntries(Object.entries(SHOWN).map(([k, of]) => [k, columns(of)]));

// Works out again what follows from the settings. For the lab, where they change while the game runs.
export function refresh() {
  LIQUIDS.forEach((l, k) => { STAIN[k] = stainOf(l); THICK[k] = thickOf(l); });
  for (const [k, of] of Object.entries(SHOWN)) columns(of).forEach((m, i) => TABLE[k][i].copy(m));
}
if (KINDS > 8) throw new Error('src/blend.js has room for seven liquids besides water');
