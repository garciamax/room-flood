// Taps and toilets that can be turned on one by one. Each pours streams, rains from a shower rose, or
// wells up in its bowl; whatever ends up in a vessel stays there until it runs over the rim.
import * as THREE from 'three';
import { FIXTURES, FLOOD, BASINS, DX, clamp } from './config.js';
import { ringPoint } from './basins.js';

const P = new THREE.Vector3(), D = new THREE.Vector3(), rnd = (s) => (Math.random() - 0.5) * 2 * s;

export class Fixtures {
  constructor(sim, drops) { this.sim = sim; this.drops = drops; this.reset(); }

  reset() { this.open = FIXTURES.map(() => 1); this.owed = 0; this.loud = 0; }

  step(dt, S, turn) {
    const { sim, drops } = this, full = sim.level > FLOOD.pipe; this.loud = 0;
    FIXTURES.forEach((f, i) => {
      const k = (this.open[i] += ((S[f.id] ? 1 : 0) - this.open[i]) * Math.min(1, dt * 5)); turn?.(f.id, k); if (k < 0.04 || full) return;
      this.loud += k / FIXTURES.length;
      (f.streams ?? []).forEach((s, j) => {
        P.set(...s.from); D.set(...s.dir).normalize();
        if (!s.rose) return drops.jet(P, D, s.speed * (0.5 + 0.5 * k), s.spread, s.flow * k, dt, s.rate * k, s.size, 0, s.mist ?? 0.02, f.id + j);
        const want = s.rate * k * dt + (this.owed || 0), n = want | 0; this.owed = want - n;       // a shower: thin threads from a disc of holes
        for (let q = 0; q < n; q++) { const hole = (Math.random() * s.holes) | 0, a = hole * 2.39996, r = s.rose * Math.sqrt((hole + 0.5) / s.holes), t = Math.random() * dt, v = s.speed * (0.95 + Math.random() * 0.1); drops.add(P.x + Math.cos(a) * r, P.y - v * t, P.z + Math.sin(a) * r, Math.cos(a) * r * 1.5 + rnd(0.02), -v, Math.sin(a) * r * 1.5 + rnd(0.02), s.size * (0.7 + Math.random() * 0.6), (s.flow * k * dt) / n); }
      });
      if (f.well) {                                  // water pours in under the rim of the bowl and whirls round
        const B = BASINS.find((b) => b.id === f.id), n = 10;
        for (let q = 0; q < n; q++) { const a = Math.random() * 6.283, [x, z] = ringPoint(B, B.wall + 0.03, a); sim.addWater(x, z, (f.well * k * dt) / n, -Math.sin(a) * 0.9, Math.cos(a) * 0.9, 0.03); if (Math.random() < dt * 5 * k) sim.impulse(x, z, 0.1, 0.25); }
      }
    });
    // Drops shaken loose where a vessel runs over. The sheet itself is drawn by basins.js, its water is moved by the solver.
    for (const { B, spill } of sim.cups) {
      if (spill < 0.004) continue; const n = Math.min(1, spill * 60) * (B.half[0] + B.half[1]) * 220 * dt;
      for (let q = Math.random(); q < n; q++) {
        const a = Math.random() * 6.283, [x, z] = ringPoint(B, 0.035, a), [u, w] = ringPoint(B, 0, a), c = sim.cell(x, z), h = sim.h[c]; if (h < 0.004) continue;
        const l = Math.hypot(u - x, w - z) || DX, v = clamp(Math.sqrt(9.81 * h), 0.1, 0.8), dx = (u - x) / l, dz = (w - z) / l;
        drops.add(u + dx * 0.045 + rnd(0.012), B.rim - Math.random() * 0.12, w + dz * 0.045 + rnd(0.012), dx * v + rnd(0.12), -0.4 - Math.random() * 0.6, dz * v + rnd(0.12), 0.004 + Math.random() * 0.006);
      }
    }
  }
}
