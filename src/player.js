import * as THREE from 'three';
import { START, clamp } from './config.js';

const EYE = 0.72, HALF = 0.62, RAD = 0.24;       // capsule: 1.72 m tall, eye near the top
const MASS = 60;                                   // kilograms
const W = {}, f = new THREE.Vector3(), r = new THREE.Vector3(), wish = new THREE.Vector3();

export class Player {
  constructor(phys, sim, camera) {
    Object.assign(this, { phys, sim, camera, yaw: START.yaw, pitch: START.pitch, vel: new THREE.Vector3(), swim: false, immersion: 0, bob: 0, held: null });
    const R = phys.R;
    this.rb = phys.playerBody = phys.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...START.pos));
    this.col = phys.world.createCollider(R.ColliderDesc.capsule(HALF, RAD), this.rb);
    this.tall = new R.Capsule(HALF, RAD - 0.015); this.still = R.QueryFilterFlags.EXCLUDE_DYNAMIC;
    const c = (this.ctl = phys.world.createCharacterController(0.015));
    c.enableAutostep(0.24, 0.12, false); c.enableSnapToGround(0.2); c.setApplyImpulsesToDynamicBodies(true); c.setCharacterMass(MASS);
    this.look();
  }

  look() { this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); }

  // Swimming tucks the body into a small ball around the head, so you can dive in
  // water you could also stand in. The eye stays put while the body changes.
  setSwim(on, p) {
    if (on === this.swim) return;
    const eye = p.y + (this.swim ? 0.1 : EYE), feet = on ? 0 : this.footing(p, eye);
    if (feet === null) return;                     // no room to stand up: stay tucked in
    this.swim = on;
    this.col.setHalfHeight(on ? 0.02 : HALF);
    if (on) this.ctl.disableSnapToGround(); else this.ctl.enableSnapToGround(0.2);
    p.y = on ? eye - 0.1 : feet;
    if (!on) this.eyeOff = eye - (p.y + EYE);
    this.rb.setTranslation(p, true);
    // Or the step below starts from the old place, inside whatever is there.
    if (!on) this.phys.world.propagateModifiedBodyPositionsToColliders();
  }

  // Where the body has room to stand: with the eye where it is, or else higher, on what is underfoot.
  // The water's floor knows nothing of open stairs and shelves. Each place tried still holds the tucked body.
  footing(p, eye) {
    const low = Math.max(eye - EYE, W.bed + HALF + RAD + 0.02), top = Math.max(low, eye - 0.1 + HALF);
    const { world } = this.phys, none = { x: 0, y: 0, z: 0, w: 1 };
    const full = (y) => world.intersectionWithShape({ x: p.x, y, z: p.z }, none, this.tall, this.still, undefined, undefined, this.rb);
    for (let y = low; y <= top + 1e-6; y += 0.04) if (!full(y)) return y;
    return null;
  }

  // The physics engine pushes what the player walks into. Something wedged against them it can hit far too hard,
  // up to millions of metres a second, and that throws other things through the walls. So: note how everything in
  // reach moves before the push, and where it came out faster than a person can shove, push it by hand instead.
  nearby(p) {
    const list = [];
    for (const B of this.phys.bodies) {
      const reach = B.rad + HALF + RAD + 0.2;
      if (B.pos.distanceToSquared(p) < reach * reach) list.push([B, B.rb.linvel(), B.rb.angvel()]);
    }
    return list;
  }

  temper(list, p) {
    const own = this.vel;
    for (const [B, a, spin] of list) {
      const b = B.rb.linvel(), w = B.rb.angvel(), most = Math.max(own.length(), Math.hypot(a.x, a.y, a.z)) + 0.5;
      const turn = Math.max((3 * most) / B.rad, Math.hypot(spin.x, spin.y, spin.z));
      if (Math.hypot(b.x, b.y, b.z) <= most && Math.hypot(w.x, w.y, w.z) <= turn) continue;
      r.copy(B.pos).sub(p).normalize();
      const gain = Math.max(0, (own.x - a.x) * r.x + (own.y - a.y) * r.y + (own.z - a.z) * r.z) * (MASS / (MASS + B.mass));
      B.rb.setLinvel({ x: a.x + r.x * gain, y: a.y + r.y * gain, z: a.z + r.z * gain }, true); B.rb.setAngvel(spin, true);
    }
  }

  // Earth and snow carry a person, who sinks in as deep as `loose` says. Whoever is deeper works their way up.
  // The engine must not pull them down to the floor meanwhile. True if they stand on it.
  tread(p, dt) {
    const v = this.vel, up = W.eta - Math.min(W.loose, W.h) - (p.y - HALF - RAD);
    if (W.h > W.loose) this.ctl.disableSnapToGround();
    if (W.h <= W.loose || v.y * dt >= up) return false;
    v.y = Math.min(up / dt, 1.5); return (this.ground = true);
  }

  step(dt, key) {
    const p = this.rb.translation();
    this.sim.sample(p.x, p.z, W);
    const wet = W.h > 0.005, stand = wet ? clamp(W.eta - (p.y - HALF - RAD), 0, 3) : 0;
    // Nobody floats in what is much lighter than they are: they walk on the floor through it.
    this.setSwim(!W.loose && W.heft > 0.5 && (this.swim ? wet && W.h > 1.05 : stand > 1.25 && W.h > 1.2), p);
    const eyeH = this.swim ? 0.1 : EYE, eyeY = p.y + eyeH, imm = (this.immersion = this.swim ? 1.5 : stand);
    if (!this.swim) this.ctl.enableSnapToGround(0.2);
    this.camera.getWorldDirection(f); r.set(-f.z, 0, f.x).normalize();
    if (!this.swim) { f.y = 0; f.normalize(); }
    const a = (key.KeyD || key.ArrowRight ? 1 : 0) - (key.KeyA || key.ArrowLeft ? 1 : 0) + (key.stickX || 0), b = (key.KeyW || key.ArrowUp ? 1 : 0) - (key.KeyS || key.ArrowDown ? 1 : 0) + (key.stickY || 0);
    wish.set(0, 0, 0).addScaledVector(f, b).addScaledVector(r, a); if (wish.lengthSq() > 1) wish.normalize();
    const v = this.vel, fast = key.ShiftLeft ? 1.6 : 1; let held = false;   // by earth or snow underfoot
    if (this.swim) {
      wish.multiplyScalar((1.9 * fast) / (1 + W.grip * 0.3));
      if (key.Space) wish.y += 1.7; if (key.KeyC || key.ControlLeft) wish.y -= 1.7;
      const k = 1 - Math.exp(-dt * 3.2);
      v.x += (wish.x + W.vx * 0.5 - v.x) * k; v.y += (wish.y - v.y) * k; v.z += (wish.z + W.vz * 0.5 - v.z) * k;
      const above = eyeY - (W.eta + 0.1);        // float with eyes just above the surface
      if (above > 0) v.y -= Math.min(9.81, above * 40) * dt; else if (!key.KeyC && !key.ControlLeft && wish.y > -0.35) v.y += Math.min(3, -above * 7 + 0.2) * dt;
    } else {
      const wade = 1 / (1 + imm * 0.9 * (W.heft + W.grip)), k = 1 - Math.exp(-dt * (this.ground ? 12 : 3));
      wish.multiplyScalar(2.9 * fast * wade);
      v.x += (wish.x + W.vx * Math.min(0.5, imm * 0.6) - v.x) * k; v.z += (wish.z + W.vz * Math.min(0.5, imm * 0.6) - v.z) * k;
      v.y -= (9.81 - 6 * W.heft * Math.min(1, imm / 1.4)) * dt; if (v.y < -8) v.y = -8;
      held = W.loose > 0 && wet && this.tread(p, dt);
      if (this.ground && key.Space) { v.y = 3.5 * (0.5 + 0.5 * wade); this.ground = false; }
    }
    const hand = this.held?.rb.handle, near = this.nearby(p);
    this.ctl.computeColliderMovement(this.col, { x: v.x * dt, y: v.y * dt, z: v.z * dt }, undefined, undefined, (c) => c.parent()?.handle !== hand || hand === undefined);
    const m = this.ctl.computedMovement(); const was = v.y; this.temper(near, p);
    this.ground = this.ctl.computedGrounded(); if (this.ground && v.y < 0) v.y = this.swim ? 0 : -0.5;
    if (held && !(key.Space && v.y > 1.6)) { this.ground = true; v.y = 0; }
    if (m.y < v.y * dt - 1e-3 && v.y > 0) v.y = 0;
    this.rb.setNextKinematicTranslation({ x: p.x + m.x, y: p.y + m.y, z: p.z + m.z });
    const sp = Math.hypot(m.x, m.z) / dt;
    if (this.ground && sp > 0.3) this.bob += dt * sp * 3.1;
    const bob = this.ground && !this.swim ? Math.sin(this.bob * 2) * 0.012 * Math.min(1, sp) : 0;
    this.eyeOff = (this.eyeOff || 0) * Math.exp(-dt * 14) - (this.ground && m.y > 0.02 ? m.y : 0);
    this.camera.position.set(p.x + m.x, p.y + m.y + eyeH + bob + this.eyeOff, p.z + m.z);
    // the player's legs push the water about
    if (imm > 0.01) {
      if (!W.loose) this.sim.displace(p.x, p.z, 0.16, 0.05 * Math.min(1.6, imm) * 0.5);
      const S = this.phys.splats, n = sp > 0.15 ? 5 : 0;
      for (let i = 0; i < n; i++) S.push(p.x + (Math.random() - 0.5) * 0.4, p.z + (Math.random() - 0.5) * 0.4, 0.035, -0.0009 * sp);
      if (was < -2.2 && imm < 0.9) this.phys.splashes.push({ x: p.x, z: p.z, y: W.eta, power: Math.min(2.4, -was * 0.5), size: 0.3 });
    }
    this.speed = sp;
  }

  reset() { this.rb.setTranslation({ x: START.pos[0], y: START.pos[1], z: START.pos[2] }, true); this.vel.set(0, 0, 0); this.swim = false; this.eyeOff = 0; this.col.setHalfHeight(HALF); this.ctl.enableSnapToGround(0.2); }
}
