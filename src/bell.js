// A bell that hangs from a beam and swings. BELL in a layout says how; the bell itself is a prop in its LAYOUT,
// without a turn, and swings about an axle along z. Whatever pushes it moves it: a rope, a crate, the hose, water.
// The clapper is a pendulum of its own inside it, slower than the bell. It strikes when the bell runs into it.
const G = 9.81;
const CLAPPER = 1.1, REACH = 0.45;                // how long a pendulum it is, and how far it leans before it strikes
const PULL = 1.9, HIGHEST = 1;                    // rad/s that one pull adds, and the angle no pull goes beyond
const KNOCK = 0.09;                               // rad/s from outside, all at once, that makes it sound

export class Bell {
  constructor({ arm }, body, phys) {
    const { R, world } = phys, [x, y, z] = body.home.pos, none = { x: 0, y: 0, z: 0 };
    const beam = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(x, y + arm, z));
    const axle = R.JointData.revolute(none, { x: 0, y: arm, z: 0 }, { x: 0, y: 0, z: 1 });
    world.createImpulseJoint(axle, beam, body.rb, true);
    body.damp = 0.05;                             // bearings hardly slow so much bronze
    let k = 0, low = 0;                           // its inertia about the axle, and how far below it its weight hangs
    for (const s of body.samples) { k += s.f * (s.x ** 2 + (s.y - arm) ** 2 + s.r ** 2 / 3); low += s.f * (arm - s.y); }
    Object.assign(this, { body, arm, low, stiff: (G * low) / k, strikes: [], tongue: body.mesh.getObjectByName('clapper') });
    this.reset();
  }

  reset() { this.angle = this.turn = this.lean = this.swing = 0; this.pulled = false; this.strikes.length = 0; }

  // One pull at the rope: it helps the bell the way it is going, as a ringer would.
  pull() {
    const { body: { rb }, low, angle: a, stiff } = this, w = rb.angvel().z, now = Math.abs(w);
    const way = now > 0.3 ? Math.sign(w) : Math.abs(a) > 0.15 ? -Math.sign(a) : -1;
    const most = Math.sqrt(Math.max(w * w, 2 * stiff * (Math.cos(a) - Math.cos(HIGHEST))));
    const v = way * Math.min(now + PULL, most); this.pulled = true;
    rb.setAngvel({ x: 0, y: 0, z: v }, true);
    rb.setLinvel({ x: v * low * Math.cos(a), y: v * low * Math.sin(a), z: 0 }, true);
    this.turn = v;
  }

  // After the physics took a step. held: what the player has in hand.
  step(dt, held) {
    const { body } = this, { rb, wet } = body, q = rb.rotation(), was = this.turn;
    this.angle = 2 * Math.atan2(q.z, q.w); this.turn = rb.angvel().z; this.strikes.length = 0;
    // Whatever gravity does not explain was a knock.
    const kick = Math.abs(this.turn - was + this.stiff * Math.sin(this.angle) * dt);
    if (kick > KNOCK && !this.pulled && body !== held) this.strikes.push({ power: Math.min(1, kick * 1.5), wet });
    this.pulled = false;

    this.swing -= ((G / CLAPPER) * Math.sin(this.lean) + (0.12 + 3 * wet) * this.swing) * dt;
    this.lean += this.swing * dt;
    const off = this.lean - this.angle, side = Math.sign(off);
    if (Math.abs(off) > REACH) {
      const v = (this.swing - this.turn) * side; this.lean = this.angle + side * REACH;
      if (v > 0) this.swing = this.turn - side * v * 0.3;
      if (v > 0.3) this.strikes.push({ power: Math.min(1, v * 0.4), wet });
    }
    if (this.tongue) this.tongue.rotation.z = this.lean - this.angle;
  }
}
