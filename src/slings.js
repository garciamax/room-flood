// Things slung between two hooks by a rope at either end, such as a hammock. SLINGS in a layout is a list of pairs of
// hooks [[x, y, z], [x, y, z]], one pair for each thing of LAYOUT whose prop says with `ends` where its two ropes are
// tied. The ropes are as long as the way from there to the hooks at the start. A rope only pulls: the thing swings,
// the water lifts it until the ropes hang slack, and it never gets further away than they let it.
import * as THREE from 'three';
import { PROPS } from './props.js';

const SWAY = 0.5, AIR = 0.35;                     // how soon it hangs still again: its spin, and its way

// Where the rope at end k (0 or 1) is tied to the body, in the room.
export const tiedAt = (B, k, out = new THREE.Vector3()) =>
  out.set(...PROPS[B.name].ends[k]).applyQuaternion(B.quat).add(B.pos);

export class Slings {
  constructor(pairs, phys) {
    const { R, world } = phys, slung = phys.bodies.filter((b) => PROPS[b.name].ends);
    this.list = pairs.slice(0, slung.length).map((hooks, i) => {
      const B = slung[i];
      B.damp = SWAY; B.rb.setLinearDamping(AIR);
      const ropes = hooks.map(([x, y, z], k) => {
        const hook = new THREE.Vector3(x, y, z), tie = tiedAt(B, k), long = tie.distanceTo(hook);
        const nail = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(x, y, z));
        const [a, b, c] = PROPS[B.name].ends[k];
        const data = R.JointData.rope(long, { x: 0, y: 0, z: 0 }, { x: a, y: b, z: c });
        world.createImpulseJoint(data, nail, B.rb, true);
        return { hook, tie, long };
      });
      return { B, ropes };
    });
  }

  // After the physics took a step: where the ropes are now.
  step() { for (const { B, ropes } of this.list) ropes.forEach((r, k) => tiedAt(B, k, r.tie)); }
}
