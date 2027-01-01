// Shallow-water solver on a staggered grid. Depth h lives in cell centres, u/w on
// faces. Fluxes are upwinded and limited, so depth never goes negative and no
// volume is lost, which is what lets water pour down steps and dry out cleanly.
import { ROOM, DX, NX, NZ, DOMAIN, DOOR, STEPS, RAMPS, BANKS, SOLIDS, BASINS, DRAIN, FLOOD, LIQUID, clamp, floorAt, heapAt, inRock } from './config.js';
import { inset, bowl } from './basins.js';
import { Filling } from './filling.js';

const G = 9.81, N = NX * NZ, AREA = DX * DX, SUB = 0.0042;
const WALL = 10, LOW = FLOOD.low ?? 1;           // ground higher than LOW does not count towards the level
const over = ({ box: b, round: r }, x, z) => (r ? Math.hypot(x - r[0], z - r[1]) < r[2] : x > b[0] && x < b[1] && z > b[2] && z < b[3]);

// The solver goes over every cell many times a frame, so what it calls there is plain functions outside the class.
// They give the same numbers, to the last bit, as the shorter ways to write them.
// Between four neighbours of a grid; x and y in cells, mi and mj the last place that still has a neighbour.
function blend(a, stride, mi, mj, x, y) {
  x = x < 0 ? 0 : x > mi ? mi : x; y = y < 0 ? 0 : y > mj ? mj : y;
  const i = x | 0, j = y | 0, s = x - i, t = y - j, o = i + j * stride;
  return (a[o] * (1 - s) + a[o + 1] * s) * (1 - t) + (a[o + stride] * (1 - s) + a[o + stride + 1] * s) * t;
}
// Math.hypot of two numbers, rounded the way V8 does it, at a fraction of the time.
function hypot(x, y) {
  x = x < 0 ? -x : x; y = y < 0 ? -y : y; const m = x > y ? x : y; if (m === 0) return 0;
  x /= m; y /= m; const p = x * x, r = y * y;
  return Math.sqrt(p + r) * m;
}

export class WaterSim {
  constructor() {
    this.b = new Float32Array(N);
    this.h = new Float32Array(N);
    this.u = new Float32Array((NX + 1) * NZ);
    this.w = new Float32Array(NX * (NZ + 1));
    this.u2 = new Float32Array(this.u.length);
    this.w2 = new Float32Array(this.w.length);
    this.qx = new Float32Array(this.u.length);
    this.qz = new Float32Array(this.w.length);
    this.k = new Float32Array(N);
    this.foam = new Float32Array(N);
    this.foam2 = new Float32Array(N);
    this.wet = new Float32Array(N).fill(-1);
    this.disp = new Float32Array(N);
    this.dispNew = new Float32Array(N);
    this.texA = new Float32Array(N * 4);          // surface, depth, foam, wet line
    this.texB = new Float32Array(N * 4);          // velocity x,z, bed height, stripes
    this.texC = new Float32Array(N * 4);          // texA for the insides of baths and sinks
    this.flag = new Uint8Array(N);
    this.cup = new Uint8Array(N);                 // number of the vessel over a cell, from 1
    this.under = new Int32Array(N);               // for those, the open floor nearest to it
    this.cups = BASINS.map((B) => ({ B, cells: [], edge: [], sunk: false, spill: 0, wet: 0 }));
    this.filling = new Filling(this);             // which liquid it is, and its stains
    this.fronts = [];                             // places that should throw spray
    this.seams = null;                            // the gaps around the door, see seams.js
    this.iDoor = Math.round((DOOR.x - DOMAIN.x) / DX);
    this.jd0 = Math.round((DOOR.z0 - DOMAIN.z) / DX);
    this.jd1 = Math.round((DOOR.z1 - DOMAIN.z) / DX);
    this.buildBed();
    this.reset();
  }

  buildBed() {
    const { b } = this;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const x = DOMAIN.x + (i + 0.5) * DX, z = DOMAIN.z + (j + 0.5) * DX;
      let y = Math.max(floorAt(x, z), heapAt(x, z));
      for (const [x0, x1, z0, z1, top] of STEPS) if (x > x0 && x < x1 && z > z0 && z < z1) y = top;
      for (const [x0, x1, z0, z1, a, e] of RAMPS) if (x > x0 && x < x1 && z > z0 && z < z1) y = a + ((e - a) * (x - x0)) / (x1 - x0);
      for (const [x0, x1, z0, z1, a, e] of BANKS) if (x > x0 && x < x1 && z > z0 && z < z1) y = Math.max(y, a + ((e - a) * (z - z0)) / (z1 - z0));
      for (const s of SOLIDS) if (over(s, x, z)) y = Math.max(y, (s.box || s.round).at(-1));
      BASINS.forEach((B, k) => { const o = inset(B, x, z); if (o < 0) return; y = bowl(B, o); const c = i + j * NX, u = this.cups[k]; this.cup[c] = k + 1; u.cells.push(c); if (o < B.wall) u.edge.push(c); });
      if (inRock(x, z) || x < ROOM.x0 || z < ROOM.z0 || z > ROOM.z1) y = WALL;
      if (x > DOOR.x) y = z > DOOR.z0 && z < DOOR.z1 && x < DOOR.end ? DOOR.y0 : WALL;
      b[i + j * NX] = y;
    }
    for (const u of this.cups) {
      const is = u.cells.map((c) => c % NX), js = u.cells.map((c) => (c / NX) | 0), lim = (v, n) => clamp(v, 0, n); u.box = [lim(Math.min(...is) - 4, NX), lim(Math.max(...is) + 5, NX), lim(Math.min(...js) - 4, NZ), lim(Math.max(...js) + 5, NZ)];
      for (const c of u.cells) { let best = 1e9; for (let j = u.box[2]; j < u.box[3]; j++) for (let i = u.box[0]; i < u.box[1]; i++) { const n = i + j * NX, d = (i - (c % NX)) ** 2 + (j - ((c / NX) | 0)) ** 2; if (d < best && !this.cup[n] && b[n] < 0.1) { best = d; this.under[c] = n; } } }
    }
  }

  // Water in a bath or sink that the flood has not reached yet: a world of its own.
  apart(c) { const k = this.cup[c]; return k > 0 && !this.cups[k - 1].sunk; }

  reset() {
    this.filling.reset();
    this.h.fill(0); this.u.fill(0); this.w.fill(0); this.foam.fill(0);
    this.wet.fill(-1); this.disp.fill(0); this.dispNew.fill(0);
    this.fronts.length = 0; this.door = 0; this.drain = 0;
    this.level = 0; this.meanDepth = 0; this.volume = 0; this.activity = 0;
    this.fillCorridor(1e9);
    if (FLOOD.start) for (let c = 0; c < N; c++) if (c % NX < this.iDoor) this.h[c] = Math.max(0, FLOOD.start - this.b[c]);
    for (const u of this.cups) { u.sunk = false; u.spill = u.wet = 0; for (const c of u.cells) this.h[c] = Math.max(0, u.B.fill - this.b[c]); }
  }

  fillCorridor(maxVolume) {
    const top = FLOOD.behind; let need = 0;
    for (let j = this.jd0; j < this.jd1; j++) for (let i = this.iDoor; i < NX; i++) {
      const c = i + j * NX; if (this.b[c] < WALL) need += Math.max(0, top - this.b[c] - this.h[c]);
    }
    const f = Math.min(1, maxVolume / Math.max(1e-6, need * AREA));
    for (let j = this.jd0; j < this.jd1; j++) for (let i = this.iDoor; i < NX; i++) {
      const c = i + j * NX; if (this.b[c] >= WALL) continue;
      const add = f * Math.max(0, top - this.b[c] - this.h[c]);
      this.h[c] += add;
    }
  }

  cell(x, z) {
    const i = clamp(((x - DOMAIN.x) / DX) | 0, 0, NX - 1), j = clamp(((z - DOMAIN.z) / DX) | 0, 0, NZ - 1);
    return i + j * NX;
  }

  // Smoothed surface, depth and velocity, ignoring dry neighbours.
  sample(x, z, out) {
    const fx = (x - DOMAIN.x) / DX - 0.5, fz = (z - DOMAIN.z) / DX - 0.5;
    const i = clamp(Math.floor(fx), 0, NX - 2), j = clamp(Math.floor(fz), 0, NZ - 2);
    const tx = clamp(fx - i, 0, 1), tz = clamp(fz - j, 0, 1);
    let W = 0, e = 0, d = 0;
    for (let q = 0; q < 4; q++) {
      const ii = i + (q & 1), jj = j + (q >> 1), c = ii + jj * NX;
      if (this.h[c] < 0.002) continue;
      const k = ((q & 1) ? tx : 1 - tx) * ((q >> 1) ? tz : 1 - tz) + 1e-4;
      W += k; e += k * (this.b[c] + this.h[c]); d += k * this.h[c];
    }
    const c = this.cell(x, z), ci = c % NX, cj = (c / NX) | 0;
    out.bed = this.b[c]; out.dens = this.filling.dens; out.grip = this.filling.grip; out.heft = this.filling.heft; out.loose = this.filling.loose;
    if (W < 0.01) { out.eta = -10; out.h = 0; out.vx = out.vz = 0; return out; }
    out.eta = e / W; out.h = d / W;
    out.vx = (this.u[ci + cj * (NX + 1)] + this.u[ci + 1 + cj * (NX + 1)]) / 2;
    out.vz = (this.w[c] + this.w[c + NX]) / 2;
    return out;
  }

  addWater(x, z, vol, vx = 0, vz = 0, foam = 0) {
    if (this.level > FLOOD.max) return;
    const { rise } = this.filling; foam *= this.filling.fizz; if (rise) rise.pour(vol);
    let c = this.cell(x, z);
    if (this.b[c] > 1.5) {                         // runs off tall furniture
      const s = SOLIDS.find((o) => o.shed && over(o, x, z)); if (s) c = this.cell(s.shed.x ?? x, s.shed.z ?? z);
      if (this.b[c] >= WALL) c = this.cell(Math.min(x, ROOM.x1 - 0.1), z);
    }
    const i = c % NX, j = (c / NX) | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ii = i + di, jj = j + dj;
      // What would go into a wall stays in front of it. Most walls stand where the grid ends.
      const off = ii < 0 || jj < 0 || ii >= NX || jj >= NZ;
      const n = ii + jj * NX;
      const t = (di ? 0.25 : 0.5) * (dj ? 0.25 : 0.5);
      const to = off || this.b[n] > this.b[c] + 0.1 ? c : n;
      if (to !== n) { const d = (vol * t) / AREA; if (rise) rise.add(c, d); this.h[c] += d; continue; }
      const add = (vol * t) / AREA, mix = add / (this.h[n] + add + 1e-6);
      if (rise) rise.add(n, add);
      this.h[n] += add;
      this.foam[n] = Math.min(1.5, this.foam[n] + foam * t);
      const a = ii + jj * (NX + 1);
      this.u[a] += (vx - this.u[a]) * mix; this.u[a + 1] += (vx - this.u[a + 1]) * mix;
      this.w[n] += (vz - this.w[n]) * mix; this.w[n + NX] += (vz - this.w[n + NX]) * mix;
    }
  }

  // Shove water outwards from a point. energy: the most it may give the water, in joules.
  impulse(x, z, radius, speed, energy = Infinity) {
    const r = Math.ceil(radius / DX), c = this.cell(x, z), ci = c % NX, cj = (c / NX) | 0;
    if (energy < Infinity) speed *= Math.min(1, Math.sqrt(energy / this.effort(ci, cj, r, speed)));
    for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      const i = ci + di, j = cj + dj; if (i < 1 || j < 1 || i >= NX || j >= NZ) continue;
      const d = Math.hypot(di, dj) / r; if (d > 1) continue;
      const n = i + j * NX, s = speed * Math.sin(d * Math.PI), inv = 1 / Math.max(1, Math.hypot(di, dj));
      if (this.h[n] < 0.004) continue;
      this.u[i + j * (NX + 1)] += s * di * inv; this.w[n] += s * dj * inv;
      this.foam[n] = Math.min(1.5, this.foam[n] + (1 - d) * 0.6);
    }
  }

  // The energy such a push takes: half the mass of each column of water times its speed squared.
  effort(ci, cj, r, speed) {
    let sum = 1e-9;
    for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      const i = ci + di, j = cj + dj; if (i < 1 || j < 1 || i >= NX || j >= NZ) continue;
      const d = Math.hypot(di, dj) / r; if (d <= 1) sum += this.h[i + j * NX] * Math.sin(d * Math.PI) ** 2;
    }
    return 500 * AREA * speed * speed * sum;
  }

  // A body occupying `vol` below the surface; the change since last step moves the water.
  displace(x, z, radius, vol) {
    const r = Math.max(1, Math.ceil(radius / DX)), c = this.cell(x, z), ci = c % NX, cj = (c / NX) | 0;
    let W = 0;
    for (let pass = 0; pass < 2; pass++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= NX || j >= NZ) continue;
      const k = 1 - (di * di + dj * dj) / ((r + 0.5) * (r + 0.5)), n = i + j * NX;
      if (k <= 0 || this.b[n] > this.b[c] + 0.3) continue;
      if (pass === 0) W += k; else this.dispNew[n] += (vol / AREA) * (k / W);
    }
  }

  applyDisplacement() {
    const { disp, dispNew, h } = this;
    for (let c = 0; c < N; c++) {
      const d = dispNew[c] - disp[c];
      if (d !== 0) h[c] = Math.max(0, h[c] + clamp(d, -0.02, 0.02));
      disp[c] = dispNew[c]; dispNew[c] = 0;
    }
  }

  // A door opens from one side to the other; a gate lifts, and what is under it is `gap` deep.
  doorBlocks(j) { return DOOR.lift ? this.door < 0.01 : (j - this.jd0) >= Math.round(this.door * (this.jd1 - this.jd0)); }

  advect(dt) {
    const { u, w, u2, w2, foam, foam2, h } = this, k = dt / DX, S = NX + 1;
    const mx = S - 1.001, mz = NZ + 1 - 1.001, cx = NX - 1.001, cz = NZ - 1.001;
    for (let j = 0; j < NZ; j++) for (let i = 1; i < NX; i++) {
      const o = i + j * S, c = i + j * NX, uu = u[o];
      if (h[c] < 1e-4 && h[c - 1] < 1e-4) { u2[o] = 0; continue; }
      const ww = (w[c] + w[c - 1] + w[c + NX] + w[c + NX - 1]) * 0.25;
      u2[o] = Math.abs(uu) + Math.abs(ww) < 1e-3 ? uu : blend(u, S, mx, cz, i - uu * k, j - ww * k);
    }
    for (let j = 1; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const c = i + j * NX, o = i + j * S, ww = w[c];
      if (h[c] < 1e-4 && h[c - NX] < 1e-4) { w2[c] = 0; continue; }
      const uu = (u[o] + u[o + 1] + u[o - S] + u[o + 1 - S]) * 0.25;
      w2[c] = Math.abs(uu) + Math.abs(ww) < 1e-3 ? ww : blend(w, NX, cx, mz, i - uu * k, j - ww * k);
    }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const c = i + j * NX, o = i + j * S;
      const uu = (u[o] + u[o + 1]) * 0.5, ww = (w[c] + w[c + NX]) * 0.5;
      foam2[c] = blend(foam, NX, cx, cz, i - uu * k, j - ww * k);
    }
    u.set(u2); w.set(w2);
    this.foam.set(foam2);
  }

  // Eddy viscosity calms cell-sized spikes. It runs every substep with a small
  // coefficient: applied once per frame it excites checkerboard waves in deep water.
  smooth(dt) {
    const { u, w, u2, w2 } = this, S = NX + 1, { other, vis } = this.filling; let calm = (0.0085 * dt) / (DX * DX);
    if (other) calm = Math.min(0.2, calm + (vis / 3) * (dt / (DX * DX)));
    u2.set(u); w2.set(w);
    for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX; i++) {
      const o = i + j * S, v = u2[o]; if (v === 0) continue;
      const a = u2[o - 1], b = u2[o + 1], d = u2[o - S], e = u2[o + S]; let l = 0;
      if (a) l += a - v; if (b) l += b - v; if (d) l += d - v; if (e) l += e - v; u[o] = v + calm * l;
    }
    for (let j = 1; j < NZ; j++) for (let i = 1; i < NX - 1; i++) {
      const c = i + j * NX, v = w2[c]; if (v === 0) continue;
      const a = w2[c - 1], b = w2[c + 1], d = w2[c - NX], e = w2[c + NX]; let l = 0;
      if (a) l += a - v; if (b) l += b - v; if (d) l += d - v; if (e) l += e - v; w[c] = v + calm * l;
    }
  }

  substep(dt) {
    this.smooth(dt);
    const { b, h, u, w, qx, qz, k } = this, S = NX + 1, a = (G * dt) / DX, vmax = (0.45 * DX) / dt, gap = DOOR.lift ? this.door * DOOR.lift : 1e9;
    const { other, hold } = this.filling, slow = other ? this.filling.vis : 1.2e-5, stiff = other ? dt * hold : 0;
    const { iDoor } = this, { rise } = this.filling, seams = this.seams?.ready ? this.seams : null;
    // What the water between two cells does: their beds and surfaces, the depth it runs into on either side, its speed.
    // part: how much of the slope goes this way. It is 1 but for what swells.
    const face = (bL, bR, hL, hR, v, part) => {
      const bm = bL > bR ? bL : bR, eL = bL + hL, eR = bR + hR;
      v -= a * ((eR > bm ? eR : bm) - (eL > bm ? eL : bm));
      const up = v > 0 ? eL - bm : eR - bm;
      if (up <= 0) return 0;
      if (up < 0.0016 && (v > 0 ? hR : hL) < 0.0003) return 0;   // surface tension holds thin edges
      if (stiff > 0) {                              // it only gives way to a push it cannot hold
        const s = (stiff / (up + 0.002)) * part; if (v > s) v -= s; else if (v < -s) v += s; else return 0;
      }
      const av = v < 0 ? -v : v;
      v /= 1 + dt * (0.06 + (0.005 * av) / (up + 0.002) + slow / (up * up + 1e-6));
      return v > vmax ? vmax : v < -vmax ? -vmax : v;
    };
    for (let j = 0; j < NZ; j++) {
      const shut = this.doorBlocks(j); let R = j * NX, o = j * S, bL = b[R], hL = h[R];
      for (let i = 1; i < NX; i++) {
        R++; o++; const bR = b[R], hR = h[R];
        if (seams && i === iDoor && shut && j >= this.jd0 && j < this.jd1) {
          const v = seams.face(j, bL + hL, bR + hR, dt); qx[o] = seams.q; u[o] = clamp(v, -vmax, vmax);
        } else if (hL + hR === 0 || (i === iDoor && shut)) u[o] = qx[o] = 0;
        else {
          const v = (u[o] = face(bL, bR, hL, hR, u[o], rise ? rise.share(R - 1, R, NX) : 1));   // not rounded, unlike what u keeps
          if (v === 0) qx[o] = 0;
          else {
            const bm = bL > bR ? bL : bR, d = v > 0 ? bL + hL - bm : bR + hR - bm;
            qx[o] = v * (i === iDoor && d > gap ? gap : d);
          }
        }
        bL = bR; hL = hR;
      }
    }
    for (let R = NX; R < N; R++) {
      const L = R - NX, hL = h[L], hR = h[R];
      if (hL + hR === 0) { w[R] = qz[R] = 0; continue; }
      const bL = b[L], bR = b[R]; const v = (w[R] = face(bL, bR, hL, hR, w[R], rise ? rise.share(L, R, 1) : 1));
      if (v === 0) { qz[R] = 0; continue; }
      const bm = bL > bR ? bL : bR;
      qz[R] = v * (v > 0 ? bL + hL - bm : bR + hR - bm);
    }
    const r = dt / DX;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const c = i + j * NX, o = i + j * S;
      const out = (qx[o + 1] > 0 ? qx[o + 1] : 0) - (qx[o] < 0 ? qx[o] : 0) + (qz[c + NX] > 0 ? qz[c + NX] : 0) - (qz[c] < 0 ? qz[c] : 0);
      k[c] = out * r > h[c] ? h[c] / (out * r) : 1;
    }
    if (rise) rise.carry(r);
    for (let j = 0; j < NZ; j++) for (let i = 1; i < NX; i++) {
      const o = i + j * S; let q = qx[o]; if (q === 0) continue;
      const R = i + j * NX; q *= r * (q > 0 ? k[R - 1] : k[R]); h[R - 1] -= q; h[R] += q;
    }
    for (let c = NX; c < N; c++) {
      let q = qz[c]; if (q === 0) continue;
      q *= r * (q > 0 ? k[c - NX] : k[c]); h[c - NX] -= q; h[c] += q;
    }
    for (let c = 0; c < N; c++) if (h[c] < 0) h[c] = 0;
  }

  runDrain(dt) {
    const c = this.cell(DRAIN.x, DRAIN.z), ci = c % NX, cj = (c / NX) | 0, r = Math.round((DRAIN.r + 0.14) / DX), R = 16;
    let taken = 0;
    // A hole this size would take minutes; a slow seep everywhere keeps it fun.
    const seep = 0.011 * this.drain * dt;
    for (let c2 = 0; c2 < N; c2++) if (c2 % NX < this.iDoor && this.h[c2] > 0 && !this.apart(c2)) { const q = Math.min(this.h[c2], seep); this.h[c2] -= q; taken += q; }
    for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) {
      const i = ci + di, j = cj + dj, d = Math.hypot(di, dj); if (d > R || i < 1 || j < 1 || j >= NZ) continue;
      const n = i + j * NX;
      if (d <= r) { const q = Math.min(this.h[n], this.drain * dt * (2.5 + 5 * Math.sqrt(this.h[n]))); this.h[n] -= q; taken += q; }
      if (this.h[n] > 0.01 && d > 0.5) {           // swirl feeds a visible whirlpool
        const s = this.drain * dt * 3.5 * Math.min(1, this.h[n] * 4) * (1 - d / R) / (0.4 + d * 0.25);
        this.u[i + j * (NX + 1)] += (-dj / d) * s; this.w[n] += (di / d) * s;
      }
    }
    return taken * AREA;
  }

  step(dt) {
    if (this.door > 0.01) { if (this.level < FLOOD.door) this.fillCorridor(FLOOD.rate * dt); } else this.fillCorridor(1.2 * dt);
    const { rise } = this.filling; if (rise) rise.before();
    this.drained = this.drain > 0 ? this.runDrain(dt) : 0; if (rise) rise.after();
    this.advect(dt);
    const n = Math.max(1, Math.ceil(dt / SUB));
    this.filling.use();
    for (let s = 0; s < n; s++) this.substep(dt / n);
    if (this.filling.rise) this.grow(dt);
    this.analyse(dt); this.filling.step(dt);
  }

  // A liquid that turns into foam by itself; see swelling.js.
  grow(dt) { this.filling.rise.grow(dt); }

  // Foam, wet line, spray sites and level statistics.
  analyse(dt) {
    const { b, h, u, w, foam, wet } = this, S = NX + 1;
    this.fronts.length = 0;
    let vol = 0, volEta = 0, wetArea = 0, act = 0;
    const { other, fade, fizz, lather } = this.filling, gone = Math.exp(-dt * fade);
    const decay = Math.exp((-dt * 1.1) / LIQUID.keep), thinDecay = Math.exp((-dt * 2.5) / LIQUID.keep);
    for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) {
      const c = i + j * NX, d = h[c];
      wet[c] = Math.max(wet[c] - dt * 0.004, d > 0.0015 ? b[c] + d : -1);
      if (d < 0.002) { foam[c] *= 0.9; continue; }
      const o = i + j * S, uu = (u[o] + u[o + 1]) / 2, ww = (w[c] + w[c + NX]) / 2, sp = hypot(uu, ww);
      const e = b[c] + d;
      const fall = (n) => (h[n] > 0.002 ? b[n] + h[n] : -1), drop = Math.max(fall(c - 1), fall(c + 1), fall(c - NX), fall(c + NX)) - e;   // only from wet ground: a dry table sheds nothing
      const conv = -(u[o + 1] - u[o] + w[c + NX] - w[c]) / DX;
      const src = Math.max(0, sp - 1.6) * 0.4 + Math.max(0, conv - 3) * 0.42 + (drop < 3 ? Math.max(0, drop - 0.05) * 16 * Math.min(1, sp) : 0);
      if (other) foam[c] = Math.max(lather, Math.min(1.4, foam[c] * gone + src * fizz * dt * 1.5));
      else foam[c] = Math.min(1.4, foam[c] * (d < 0.02 ? thinDecay : decay) + src * dt * 1.5 * LIQUID.fizz);
      if (d > 0.015 && src > 1.6) this.fronts.push(c);
      if (i < this.iDoor && b[c] < LOW && !this.apart(c)) { vol += d; volEta += d * e; if (d > 0.01) wetArea++; act += sp * d; }
    }
    this.volume = vol * AREA;
    this.level = vol > 1 ? volEta / vol : 0;
    this.meanDepth = wetArea ? vol / wetArea : 0;
    this.activity = vol > 0 ? act / vol : 0;
    for (const u of this.cups) {
      u.sunk = this.level > u.B.rim + 0.015; let s = 0; for (const c of u.edge) s += h[c];
      u.spill = u.sunk ? 0 : s / u.edge.length; u.wet = u.spill > 0.003 ? 1 : Math.max(0, u.wet - dt * 0.03);   // how deep it runs over the rim, and how wet that leaves the outside
    }
  }

  // Pack textures, extending the surface under dry banks so edges stay clean.
  pack() {
    const { b, u, w, texA, texB } = this, S = NX + 1;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const c = i + j * NX, q = c * 4, o = i + j * S; texB[q] = (u[o] + u[o + 1]) / 2; texB[q + 1] = (w[c] + w[c + NX]) / 2; texB[q + 2] = b[c]; texB[q + 3] = 0; }
    if (this.filling.rise) this.filling.rise.show(texB);
    this.layer(texA, 0, NX, 0, NZ, false);
    for (const { B, box, cells, sunk, wet } of this.cups) {
      this.layer(this.texC, ...box, true);
      if (!sunk) for (const c of cells) { const q = c * 4, n = this.under[c] * 4; for (let k = 0; k < 4; k++) texA[q + k] = texA[n + k]; if (wet > 0) texA[q + 3] = Math.max(texA[q + 3], B.rim * wet); }   // the flood passes under it
    }
  }

  layer(texA, i0, i1, j0, j1, inside) {
    const { b, h, foam, wet, flag } = this, hideDoor = this.door < 0.02;
    const HEAD = FLOOD.behind > DOOR.y1;            // it stands higher behind the door than the door is
    let any = false, x0 = i1, x1 = i0, z0 = j1, z1 = j0;   // and where
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      // A film on top of furniture is left out next to a deep drop, or the surface would climb up from the floor to meet it.
      const c = i + j * NX, q = c * 4, on = h[c] > 0.0004 && (inside ? this.cup[c] > 0 : !this.apart(c)) && !(hideDoor && i >= this.iDoor) && !(h[c] < 0.002 && b[c] > 0.3 && i && j && i < NX - 1 && j < NZ - 1 && Math.min(b[c - 1] + h[c - 1], b[c + 1] + h[c + 1], b[c - NX] + h[c - NX], b[c + NX] + h[c + NX]) < b[c] - 0.3);
      flag[c] = on ? 1 : 0;
      if (on) { any = true; if (i < x0) x0 = i; if (i >= x1) x1 = i + 1; if (j < z0) z0 = j; z1 = j + 1; }
      let top = b[c] + h[c]; if (HEAD && i >= this.iDoor) top = Math.min(top, Math.max(DOOR.y1, this.level));   // the passage has a roof
      texA[q] = on ? top : -1; texA[q + 1] = on ? h[c] : 0; texA[q + 2] = foam[c]; texA[q + 3] = wet[c];
    }
    x0 = Math.max(i0, x0 - 3); x1 = Math.min(i1, x1 + 3); z0 = Math.max(j0, z0 - 3); z1 = Math.min(j1, z1 + 3);
    if (any) for (let it = 1; it <= 3; it++) for (let j = z0; j < z1; j++) for (let i = x0; i < x1; i++) {
      const c = i + j * NX; if (flag[c] || (!inside && this.apart(c))) continue;
      let e = 0, d = 0, f = 0, wt = -1, n = 0;
      const add = (m) => { const g = flag[m]; if (g && g <= it) { e += texA[m * 4]; d += texA[m * 4 + 1]; f += texA[m * 4 + 2]; wt = Math.max(wt, texA[m * 4 + 3]); n++; } };
      if (i > i0) add(c - 1); if (i < i1 - 1) add(c + 1); if (j > j0) add(c - NX); if (j < j1 - 1) add(c + NX);
      if (!n) continue;
      flag[c] = it + 1; const q = c * 4; e /= n;
      if (e < b[c] || (hideDoor && i >= this.iDoor)) { texA[q] = e; texA[q + 1] = d / n; texA[q + 2] = f / n; texA[q + 3] = Math.max(texA[q + 3], wt); }   // a closed door is a wall like any other
      else { texA[q] = Math.min(e, b[c] + 0.003); texA[q + 1] = 0; }
    }
    if (!inside) this.hasWater = any;
  }
}
