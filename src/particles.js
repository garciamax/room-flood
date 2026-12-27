// Ballistic droplets. "Liquid" drops carry volume and return it to the grid when they
// land; "mist" is purely visual.
import { ROOM, WELL, DOMAIN, DX, NX, DOOR, clamp, CUPBOARDS, LIQUIDS, inWell, ceilingAt } from './config.js';
import { LITE } from './device.js';

export const MAX = 9000;
const F = 10; // x y z vx vy vz size life volume kind: 1 for mist, plus twice the number of its liquid
const rnd = (s) => (Math.random() - 0.5) * 2 * s;

export class Particles {
  constructor(sim) { this.sim = sim; this.d = new Float32Array(MAX * F); this.reset(); }

  reset() { this.n = 0; this.splats = []; this.hits = 0; this.carry = {}; this.liquid = 0; this.tinted = false; }

  add(x, y, z, vx, vy, vz, size, vol = 0, mist = 0, life = 4) {
    if (this.n >= MAX) { if (vol) this.sim.addWater(x, z, vol, vx, vz, 0, this.liquid); return; }
    const o = this.n++ * F, d = this.d;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = vx; d[o + 4] = vy; d[o + 5] = vz;
    d[o + 6] = size; d[o + 7] = life; d[o + 8] = vol; d[o + 9] = mist + 2 * this.liquid;
  }

  kill(i) { const l = --this.n; if (i !== l) this.d.copyWithin(i * F, l * F, l * F + F); }

  jet(p, dir, speed, spread, flow, dt, rate = 700, size = 0.03, mouth = 0, mist = 0.3, id = 0) {   // id: each jet keeps its own fraction of a drop
    if (LITE) { rate *= 0.6; size *= 1.15; }
    const want = rate * dt + (this.carry[id] || 0), n = want | 0; this.carry[id] = want - n;
    if (!n) return;
    const vol = (flow * dt) / n;
    for (let i = 0; i < n; i++) {
      const s = speed * (0.93 + Math.random() * 0.12), t = Math.random() * dt;
      const a = Math.random() * 6.283, r = mouth * (0.88 + Math.random() * 0.12), oy = Math.sin(a) * r + rnd(0.008), oz = Math.cos(a) * r + rnd(0.008);   // a wide pipe points along x; only its skin shows
      const vx = dir.x * s + rnd(spread), vy = dir.y * s + rnd(spread), vz = dir.z * s + rnd(spread);
      this.add(p.x - vx * t + rnd(0.008), p.y - vy * t + oy, p.z - vz * t + oz, vx, vy, vz, size * (0.55 + Math.random() * 0.8), vol);
      if (Math.random() < mist) this.add(p.x, p.y + oy, p.z + oz, vx + rnd(spread * 3), vy + rnd(spread * 3), vz + rnd(spread * 3), 0.012 + Math.random() * 0.02, 0, 1, 0.8);
    }
  }

  // A wide sheet pouring over the curved lip of a bucket.
  pour(p, dir, right, width, speed, spread, flow, dt, rate = 2600, size = 0.015, mist = 0.14, id = 'bucket') {
    if (LITE) { rate *= 0.6; size *= 1.15; }
    const want = rate * dt + (this.carry[id] || 0), n = want | 0; this.carry[id] = want - n;
    if (!n) return;
    const vol = (flow * dt) / n;
    for (let i = 0; i < n; i++) {
      const u = (Math.random() + Math.random() - 1) * width * 0.5;
      const back = (u * u) / (width * 0.5 + 0.05);
      const s = speed * (0.85 + Math.random() * 0.3), t = Math.random() * dt;
      const vx = dir.x * s + right.x * (u * 1.4) + rnd(spread);
      const vy = dir.y * s - 0.35 + rnd(spread);
      const vz = dir.z * s + right.z * (u * 1.4) + rnd(spread);
      const px = p.x + right.x * u - dir.x * back + rnd(0.01);
      const py = p.y + rnd(0.012);
      const pz = p.z + right.z * u - dir.z * back + rnd(0.01);
      this.add(px - vx * t, py - vy * t, pz - vz * t, vx, vy, vz, size * (0.65 + Math.random() * 0.7), vol);
      if (Math.random() < mist) {
        this.add(px, py, pz, vx + rnd(spread * 2.2), vy + rnd(spread * 2.2), vz + rnd(spread * 2.2),
          0.012 + Math.random() * 0.02, 0, 1, 0.7);
      }
    }
  }

  // A sprinkler head: drops thrown out sideways from a plate, so they fall as an umbrella.
  umbrella([x, y, z], { out, down, flow, rate, size }, dt, id) {
    if (LITE) { rate *= 0.6; size *= 1.15; }
    const want = rate * dt + (this.carry[id] || 0), n = want | 0; this.carry[id] = want - n;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, s = out * Math.sqrt(Math.random()), v = down * (0.8 + Math.random() * 0.4);
      const vx = Math.cos(a) * s, vz = Math.sin(a) * s, t = Math.random() * dt;
      this.add(x + vx * t, y - v * t, z + vz * t, vx, -v, vz, size * (0.6 + Math.random() * 0.8), (flow * dt) / n);
    }
  }

  crown(x, y, z, power, n) {
    this.liquid = this.sim.blend.main(this.sim.cell(x, z)); n *= LIQUIDS[this.liquid].splash;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, r = 0.06 + Math.random() * 0.12 * power, s = (0.4 + Math.random()) * power;
      const mist = Math.random() < 0.45 ? 1 : 0;
      this.add(x + Math.cos(a) * r, y + 0.02, z + Math.sin(a) * r, Math.cos(a) * s * 0.75, s * (1 + Math.random() * 0.9), Math.sin(a) * s * 0.75,
        mist ? 0.012 + Math.random() * 0.025 : 0.005 + Math.random() * 0.012, 0, mist, 2);
    }
    this.liquid = 0;
  }

  step(dt, bodies) {
    const { d, sim } = this, { b, h, blend } = sim;
    this.hits = 0; this.tinted = false;
    // spray thrown off fast, steep or falling water
    const fr = sim.fronts, tries = Math.min(90, fr.length * 0.35);
    for (let k = 0; k < tries; k++) {
      const c = fr[(Math.random() * fr.length) | 0], i = c % NX, j = (c / NX) | 0;
      if (i >= sim.iDoor + 4) continue;
      this.liquid = blend.main(c); if (LIQUIDS[this.liquid].splash < 1 && Math.random() > LIQUIDS[this.liquid].splash) continue;
      const u = sim.u[i + j * (NX + 1)], w = sim.w[c], s = Math.hypot(u, w), m = Math.random() < 0.6 ? 1 : 0;
      this.add(DOMAIN.x + (i + Math.random()) * DX, b[c] + h[c] + 0.01, DOMAIN.z + (j + Math.random()) * DX,
        u * 0.8 + rnd(0.5), 0.3 + Math.random() * (0.6 + s * 0.45), w * 0.8 + rnd(0.5), m ? 0.015 + Math.random() * 0.03 : 0.004 + Math.random() * 0.01, 0, m, 1.5);
    }
    for (let i = this.n - 1; i >= 0; i--) {
      const o = i * F, tag = d[o + 9] | 0, mist = (tag & 1) === 1, liquid = tag >> 1; if (liquid) this.tinted = true;
      d[o + 7] -= dt; if (d[o + 7] <= 0) { if (d[o + 8]) sim.addWater(d[o], d[o + 2], d[o + 8], 0, 0, 0, liquid); this.kill(i); continue; }
      const drag = Math.exp(-dt * (mist ? 2.2 : 0.12));
      let vx = d[o + 3] * drag, vy = (d[o + 4] - 9.81 * dt) * drag, vz = d[o + 5] * drag;
      const px = d[o], py = d[o + 1], pz = d[o + 2];
      let x = px + vx * dt, y = py + vy * dt, z = pz + vz * dt, hitWall = false, side = -1;
      const inDoor = z > DOOR.z0 && z < DOOR.z1 && sim.door > 0.5 && y > DOOR.y0 && y < DOOR.y1;
      if (x < ROOM.x0 + 0.02) { x = ROOM.x0 + 0.02; vx *= -0.12; hitWall = true; side = 0; }
      if (x > ROOM.x1 - 0.02 && !(inDoor && x < DOOR.end)) { x = ROOM.x1 - 0.02; vx *= -0.12; hitWall = true; side = 1; }
      if (z < ROOM.z0 + 0.02) { z = ROOM.z0 + 0.02; vz *= -0.12; hitWall = true; side = 2; }
      if (z > ROOM.z1 - 0.02) { z = ROOM.z1 - 0.02; vz *= -0.12; hitWall = true; side = 3; }
      if (WELL && py > ROOM.h && x < ROOM.x1 && inWell(px, pz) && !inWell(x, z)) { x = clamp(x, WELL.x0 + 0.02, WELL.x1 - 0.02); z = clamp(z, WELL.z0 + 0.02, WELL.z1 - 0.02); vx *= -0.12; vz *= -0.12; hitWall = true; }
      const top0 = x < ROOM.x1 ? ceilingAt(x, z) : DOOR.y1;
      if (y > top0 - 0.02) { if (vy > 1) { d[o + 6] *= 0.65; vx += rnd(1.1); vz += rnd(1.1); } y = top0 - 0.02; vy *= -0.1;   // a jet shatters on the ceiling
        hitWall = true; side = 4; }
      if (side >= 0 && !mist) { if (liquid && !blend.live.includes(liquid)) blend.start(liquid); blend.hit(side, x, y, z, liquid); }
      for (const [a, e, y0, y1, c, f] of CUPBOARDS) if (y > y0 && y < y1 && x > a && x < e && z > c && z < f) { x = px; y = py; z = pz; vx *= -0.12; vz *= -0.12; hitWall = true; }
      if (hitWall) { vx = vx * 0.6 + rnd(0.5); vy = vy * 0.55 + rnd(0.4); vz = vz * 0.6 + rnd(0.5); }
      if (!mist && bodies) for (const B of bodies) {
        const dx = x - B.pos.x, dy = y - B.pos.y, dz = z - B.pos.z;
        if (dx * dx + dy * dy + dz * dz > B.rad * B.rad || !B.contains(dx, dy, dz)) continue;
        if (liquid && !blend.live.includes(liquid)) blend.start(liquid);
        if (blend.live.length) blend.dab(B, x, y, z, liquid);
        if (d[o + 8]) B.push(x, y, z, vx, vy, vz, d[o + 8] * 1000 * 0.6);
        const l = Math.hypot(dx, dy, dz) || 1, s = Math.hypot(vx, vy, vz) * 0.22;
        vx = (dx / l) * s + rnd(0.6); vy = (dy / l) * s + rnd(0.6); vz = (dz / l) * s + rnd(0.6); x = px; y = py; z = pz; break;
      }
      const c = sim.cell(x, z), top = b[c] + h[c];
      if (y < top) {
        if (b[c] - py > 0.06 && b[sim.cell(px, pz)] < b[c]) { x = px; z = pz; vx *= -0.15; vz *= -0.15; }  // side of a step or sofa
        else {
          const sp = Math.hypot(vx, vy, vz);
          if (d[o + 8]) { sim.addWater(x, z, d[o + 8], vx * 0.8, vz * 0.8, 0.012 + sp * 0.004, liquid); this.hits++; }
          if (h[c] > 0.006 && this.splats.length < 1500) this.splats.push(x, z, 0.018 + d[o + 6] * 0.6, -Math.min(0.006, sp * d[o + 6] * (mist ? 0.004 : 0.02)));
          this.liquid = liquid;
          if (d[o + 8] && Math.random() < 0.3 * LIQUIDS[liquid].splash) this.add(x, top + 0.015, z, vx * 0.25 + rnd(0.7), 0.5 + Math.random() * Math.min(2, sp * 0.3), vz * 0.25 + rnd(0.7), 0.007 + Math.random() * 0.016, 0, Math.random() < 0.6 ? 1 : 0, 1.2);
          this.kill(i); continue;
        }
      }
      d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = vx; d[o + 4] = vy; d[o + 5] = vz;
    }
    this.liquid = 0;
  }
}
