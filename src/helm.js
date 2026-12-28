// A ship's wheel that turns. HELM in a layout names the prop, which is in its LAYOUT once, without a turn, and spins
// about its own middle, on an axle along z. A pull at a spoke spins it, and so does whatever else hits it off centre:
// the hose, a crate, a wave.
import * as THREE from 'three';

const PULL = 3.4, MOST = 9;                       // rad/s that one pull adds, and what no pull goes beyond
const DRAG = 0.35;                                // how soon it stands still again
const REST = 0.02;                                // rad/s at which the grease in its bearing holds it
const at = new THREE.Vector3();

export class Helm {
  constructor(body, phys) {
    const { R, world } = phys, [x, y, z] = body.home.pos, none = { x: 0, y: 0, z: 0 };
    const post = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(x, y, z));
    world.createImpulseJoint(R.JointData.revolute(none, none, { x: 0, y: 0, z: 1 }), post, body.rb, true);
    body.damp = DRAG; this.body = body; this.home = new THREE.Vector3(x, y, z); this.reset();
  }

  reset() { this.turn = 0; }

  // One pull downwards at the side that is looked at. eye, dir: from where, and which way.
  pull(eye, dir) {
    const { home, body: { rb } } = this, t = (home.z - eye.z) / (dir.z || 1e-6);
    at.copy(eye).addScaledVector(dir, t); const side = at.x < home.x ? 1 : -1;
    const now = rb.angvel().z, v = Math.max(-MOST, Math.min(MOST, now + side * PULL));
    rb.setAngvel({ x: 0, y: 0, z: v }, true);
  }

  // After the physics took a step.
  step() {
    const { rb } = this.body, w = rb.angvel().z; this.turn = w;
    if (Math.abs(w) < REST) rb.setAngvel({ x: 0, y: 0, z: 0 }, false);
  }
}
