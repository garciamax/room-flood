// A toy train that drives round the loop in TRAIN. The things in LAYOUT whose prop says `rides` are its cars, the
// engine first. On the rails a car goes where the engine takes it; it leaves them for good (until a reset) when
// water lifts it, when something knocks it off, or when a hand takes it. Then it is a body like any other.
import { rails } from './rails.js';

const JAM = 0.015, OFF = 0.06;                    // this far behind its place it is stuck, this far it is off
const KNOCK = 0.9;                                // m/s from outside that throws a car off

export class Train {
  constructor(T, bodies) {
    this.path = rails(T); this.speed = T.speed; this.engine = bodies[0];
    const { length, near } = this.path, at = bodies.map(({ home: { pos } }) => near(pos[0], pos[2]));
    this.lead = at[0];
    this.cars = bodies.map((b, i) => ({ b, back: (at[0] - at[i] + length) % length }));
    this.reset();
  }

  reset() {
    this.s = this.lead; this.v = 0;
    for (const c of this.cars) { c.on = true; c.vx = c.vz = 0; c.b.rolled = 0; }
  }

  get ready() { return this.cars[0].on; }          // is the engine on the rails?

  // Before the physics take a step. go: is it switched on? held: what the player has in hand.
  // heft: how well the liquid carries next to water.
  step(dt, go, held, heft = 1) {
    let jam = false;
    for (const c of this.cars) {
      if (!c.on) continue;
      const { b } = c, p = this.path.on(this.s - c.back), v = b.rb.linvel();
      const gap = Math.hypot(p.x - b.pos.x, p.z - b.pos.z), hit = Math.hypot(v.x - c.vx, v.z - c.vz);
      c.on = b !== held && gap < OFF && hit < KNOCK && b.wet * heft < 0.9 * b.rel;   // heft 0: nothing lifts it
      if (c.on && gap > JAM) jam = true;
    }
    // Water brakes it, and stops the motor once that is under.
    const { wet } = this.engine, runs = go && this.ready && !jam && wet < 0.3;
    this.v += ((runs ? this.speed / (1 + 4 * wet) : 0) - this.v) * Math.min(1, dt * (jam ? 30 : 3));
    if (!runs && this.v < 1e-3) this.v = 0;
    this.s += this.v * dt;
    for (const c of this.cars) {
      if (!c.on) continue;
      const { b } = c, p = this.path.on(this.s - c.back), t = p.turn / 2;
      c.vx = (p.x - b.pos.x) / dt; c.vz = (p.z - b.pos.z) / dt;
      b.rb.setLinvel({ x: c.vx, y: (b.home.pos[1] - b.pos.y) / dt, z: c.vz }, true);
      b.rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
      b.rb.setRotation({ x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }, true);
      b.rolled = this.s - this.lead;
    }
  }
}
