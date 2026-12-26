// A barred door on hinges, inside a room. Water runs through the bars, things do not. CELL in a layout says:
//   hinge   [x, z] of the axle, standing on the floor
//   leaf    where the door reaches from there when shut, along z: positive or negative
//   swing   how far it opens, in radians, about y
//   parts   what it collides as: boxes [x, y, z, half sizes], measured from the foot of the axle
//   inside  [x0, x1, z0, z1], what it locks
//   say     what the prompt says when it is shut and when it is open
// It is a real body on an axle: it shoves light things aside, and stops against heavy ones and people.
const MASS = 45, SPEED = 1.7;                     // kilograms, and radians a second
const SHUT = 0.012;                               // so close to the frame it falls into the lock

export class Cell {
  constructor(C, phys) {
    const { R, world } = phys, [x, z] = C.hinge, I = (MASS * C.leaf ** 2) / 3, none = { x: 0, y: 0, z: 0 };
    const desc = R.RigidBodyDesc.dynamic().setTranslation(x, 0, z).setGravityScale(0).setCanSleep(false)
      .enabledTranslations(false, false, false).enabledRotations(false, true, false)
      .setAdditionalMassProperties(MASS, none, { x: I, y: I, z: I }, { x: 0, y: 0, z: 0, w: 1 });
    const rb = world.createRigidBody(desc);
    for (const [a, b, c, p, q, r] of C.parts) {
      world.createCollider(R.ColliderDesc.cuboid(p, q, r).setTranslation(a, b, c).setDensity(0).setFriction(0.3), rb);
    }
    Object.assign(this, { C, R, rb, stuck: 0 }); this.reset();
  }

  reset() { this.angle = 0; this.stuck = 0; this.lock(); }

  lock() {
    this.locked = true; this.angle = 0;
    this.rb.setAngvel({ x: 0, y: 0, z: 0 }, true); this.rb.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    this.rb.setBodyType(this.R.RigidBodyType.Fixed, true);
  }

  // Before the physics takes a step.
  push(dt, open) {
    if (this.locked && !open) return;
    if (this.locked) { this.locked = false; this.rb.setBodyType(this.R.RigidBodyType.Dynamic, true); }
    const off = (open ? this.C.swing : 0) - this.angle, now = Math.abs(this.rb.angvel().y);
    // Something is in the way: lean on it, do not crush it.
    this.stuck = Math.abs(off) > 0.05 && now < 0.1 ? Math.min(1, this.stuck + dt * 2) : Math.max(0, this.stuck - dt * 4);
    const most = SPEED * (1 - 0.8 * this.stuck), v = Math.max(-most, Math.min(most, off * 5));
    this.rb.setAngvel({ x: 0, y: v, z: 0 }, true);
  }

  // After it. Returns how hard it fell shut, or 0.
  settle(open) {
    if (this.locked) return 0;
    const q = this.rb.rotation(); this.angle = 2 * Math.atan2(q.y, q.w);
    if (open || Math.abs(this.angle) > SHUT) return 0;
    this.lock(); return 1.2;
  }

  // The middle of the leaf, where one looks to use it. y: the height of the eyes.
  spot(y) {
    const { hinge: [x, z], leaf } = this.C, l = leaf / 2;
    return [x + Math.sin(this.angle) * l, Math.max(0.6, Math.min(1.7, y)), z + Math.cos(this.angle) * l];
  }
}
