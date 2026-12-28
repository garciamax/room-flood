// Things that hang from hooks: they swing when something pushes them, and the water lifts them off once it carries
// them. HOOKS in a layout is a list of points [x, y, z]. A thing of LAYOUT hangs from the one that its `loop` is at,
// the place on it, counted from its middle, by which it hangs.
import { PROPS } from './props.js';

const NEAR = 0.01;                                // how exactly a loop must lie on its hook, in metres
const EASY = 1.02, SOON = 0.15;                   // carried by the water with this much to spare, for so many seconds
const JERK = 3;                                   // m/s that throws it off

// Where the loop of a body is.
export const loopOf = (B) => {
  const [x, y, z] = PROPS[B.name].loop;
  return B.pos.clone().set(x, y, z).applyQuaternion(B.quat).add(B.pos);
};

export class Hooks {
  constructor(points, phys) {
    const { R, world } = phys; this.phys = phys; this.list = [];
    for (const [x, y, z] of points) {
      const at = { x, y, z }, B = phys.bodies.find((b) => PROPS[b.name].loop && loopOf(b).distanceTo(at) < NEAR);
      if (!B) continue;
      const nail = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(x, y, z));
      this.list.push({ at, B, nail, joint: null, light: 0 });
    }
    this.reset();
  }

  reset() {
    const { R, world } = this.phys;
    for (const h of this.list) {
      h.light = 0; h.B.damp = 0.9; if (h.joint) continue;
      const [x, y, z] = PROPS[h.B.name].loop;
      h.joint = world.createImpulseJoint(R.JointData.spherical({ x: 0, y: 0, z: 0 }, { x, y, z }), h.nail, h.B.rb, true);
    }
  }

  off(h) { this.phys.world.removeImpulseJoint(h.joint, true); h.joint = null; h.B.damp = undefined; }

  // After the physics took a step. held: what the player has in hand.
  step(dt, held) {
    for (const h of this.list) {
      if (!h.joint) continue;
      const { B } = h, o = {}; this.phys.sim.sample(B.pos.x, B.pos.z, o);
      h.light = !o.loose && (B.wet * o.dens) / B.rel > EASY ? h.light + dt : 0;
      const v = B.rb.linvel();
      if (B === held || h.light > SOON || Math.hypot(v.x, v.y, v.z) > JERK) this.off(h);
    }
  }
}
