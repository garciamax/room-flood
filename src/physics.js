import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { ROOM, WELL, VAULT, WINDOW, DOOR, DOMAIN, START, STEPS, RAMPS, BANKS, HUNG, CUPBOARDS, ROCKS, HEAPS, SOLIDS, BASINS, clamp, vaultAt } from './config.js';
import { ringPoint } from './basins.js';

const q = new THREE.Quaternion(), v = new THREE.Vector3(), e = new THREE.Euler(), W = {};
const turn = (rot) => (Array.isArray(rot) ? q.setFromEuler(e.set(...rot, 'YXZ')) : q.setFromAxisAngle(v.set(0, 1, 0), rot));   // a yaw, or a full tilt

export class Physics {
  static async create(sim) { await RAPIER.init(); return new Physics(sim); }

  constructor(sim) {
    this.R = RAPIER; this.sim = sim; this.bodies = []; this.splats = []; this.splashes = []; this.knocks = [];
    this.escaped = 0;                             // how many things fell out of the world, for the checks
    const w = (this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }));
    const box = (x0, x1, y0, y1, z0, z1) => w.createCollider(
      RAPIER.ColliderDesc.cuboid((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2).setTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).setFriction(0.6));
    const { x0, x1, z0, z1 } = ROOM, T = 1, far = DOOR.end + 1.45, h = WELL ? WELL.h : WINDOW.bars ? WINDOW.top : ROOM.h;
    const hull = (p) => w.createCollider(RAPIER.ColliderDesc.convexHull(new Float32Array(p)).setFriction(0.6));
    box(x0 - T, far, -T, 0, z0 - T, z1 + T); box(x0 - T, far, h, h + T, z0 - T, z1 + T);
    if (WELL) { box(x0, WELL.x0, ROOM.h, h, z0, z1); box(WELL.x0, x1, ROOM.h, h, z0, WELL.z0); }
    box(x0 - T, x0, 0, h, z0, z1); box(x0 - T, far, 0, h, z0 - T, z0); box(x0 - T, far, 0, h, z1, z1 + T);
    box(x1, far, 0, h, z0, DOOR.z0); box(x1, far, 0, h, DOOR.z1, z1); box(x1, far, DOOR.y1, h, DOOR.z0, DOOR.z1);
    box(x1, far, 0, DOOR.y0, DOOR.z0, DOOR.z1); box(DOOR.end, far, 0, h, DOOR.z0, DOOR.z1);
    for (const [a, b, c, d, t] of STEPS) box(a, b, 0, t, c, d);
    for (const [a, b, c, d, t0, t1] of RAMPS) hull([a, 0, c, a, 0, d, b, 0, c, b, 0, d, a, t0, c, a, t0, d, b, t1, c, b, t1, d]);
    for (const [a, b, c, d, t0, t1] of BANKS) hull([a, -0.1, c, a, -0.1, d, b, -0.1, c, b, -0.1, d, a, t0, c, b, t0, c, a, t1, d, b, t1, d]);
    for (const s of [...HUNG, ...CUPBOARDS]) box(...s);
    for (const [a, b, c, d] of ROCKS) box(a, b, 0, h, c, d);
    for (const [x, z, r, t] of HEAPS) w.createCollider(RAPIER.ColliderDesc.cone(t / 2, r).setTranslation(x, t / 2, z).setFriction(0.9));
    if (VAULT) {                                  // slices along the tunnel, with a gap for the grate
      const G = WINDOW, zs = [G.z1, 1, 1.5, 2, 2.4, 2.7, 2.9, z1];
      for (let i = 0; i + 1 < zs.length; i++) for (const s of [1, -1]) { const c = s * zs[i], d = s * zs[i + 1], t0 = vaultAt(c), t1 = vaultAt(d); hull([x0, h, c, x0, h, d, x1, h, c, x1, h, d, x0, t0, c, x1, t0, c, x0, t1, d, x1, t1, d]); }
      box(x0, G.x0, ROOM.h, h, G.z0, G.z1); box(G.x1, x1, ROOM.h, h, G.z0, G.z1);
    } else if (WINDOW.bars) { const G = WINDOW; box(x0, G.x0, ROOM.h, h, z0, z1); box(G.x1, x1, ROOM.h, h, z0, z1); box(G.x0, G.x1, ROOM.h, h, z0, G.z0); box(G.x0, G.x1, ROOM.h, h, G.z1, z1); }
    for (const { box: s, round: r } of SOLIDS) if (r) w.createCollider(RAPIER.ColliderDesc.cylinder(r[3] / 2, r[2]).setTranslation(r[0], r[3] / 2, r[1]).setFriction(0.6)); else box(s[0], s[1], 0, s[4], s[2], s[3]);
    for (const B of BASINS) {                      // a ring of blocks for the rim, and one in the middle for the bottom
      const n = 24; for (let i = 0; i < n; i++) { const p = [], a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2; for (const [o, t] of [[0, a], [0, b], [B.wall, a], [B.wall, b]]) { const [x, z] = ringPoint(B, o, t); p.push(x, 0, z, x, B.rim, z); } hull(p); }
      const p = []; for (let i = 0; i < 16; i++) { const [x, z] = ringPoint(B, B.wall, (i / 16) * Math.PI * 2); p.push(x, 0, z, x, B.floor, z); } hull(p);
    }
    this.door = box(x1, x1 + 0.08, DOOR.y0, DOOR.y1, DOOR.z0, DOOR.z1);
  }

  // parts: [cx,cy,cz,hx,hy,hz] boxes relative to the model centre. rail: rolls along x only, between these two ends.
  add(mesh, { rail, parts, shape = 'box', half, mass, rel, low = 0, pos, rot = 0, spawned = false, vel, name }) {
    const R = RAPIER, w = this.world;
    turn(rot);
    const desc = R.RigidBodyDesc.dynamic().setTranslation(pos[0], pos[1], pos[2]).setRotation(q).setLinearDamping(0.05).setAngularDamping(0.3).setCcdEnabled(true);
    if (vel) desc.setLinvel(vel.x, vel.y, vel.z).setAngvel({ x: Math.random() * 4 - 2, y: Math.random() * 4 - 2, z: Math.random() * 4 - 2 });
    if (rail) desc.enabledTranslations(true, false, false).enabledRotations(false, false, false).setLinearDamping(0.5);
    const rb = w.createRigidBody(desc);
    const list = parts || [[0, 0, 0, half.x, half.y, half.z]];
    const vols = list.map((p) => p[3] * p[4] * p[5]), tot = vols.reduce((a, b) => a + b, 0);
    const samples = [];
    list.forEach((p, i) => {
      let c;
      if (shape === 'ball') c = R.ColliderDesc.ball((p[3] + p[4] + p[5]) / 3);
      else if (shape === 'cylinder') c = R.ColliderDesc.cylinder(p[4], Math.max(p[3], p[5]));
      else c = R.ColliderDesc.roundCuboid(Math.max(0.004, p[3] - 0.008), Math.max(0.004, p[4] - 0.008), Math.max(0.004, p[5] - 0.008), 0.008);
      w.createCollider(c.setTranslation(p[0], p[1], p[2]).setMass(((1 - low) * mass * vols[i]) / tot).setFriction(0.45).setRestitution(shape === 'ball' ? 0.55 : 0.12), rb);
      const nx = p[3] > 0.07 ? 2 : 1, ny = p[4] > 0.07 ? 2 : 1, nz = p[5] > 0.07 ? 2 : 1, n = nx * ny * nz;
      for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) for (let c2 = 0; c2 < nz; c2++) samples.push({
        x: p[0] + (nx > 1 ? (a - 0.5) * p[3] : 0), y: p[1] + (ny > 1 ? (b - 0.5) * p[4] : 0), z: p[2] + (nz > 1 ? (c2 - 0.5) * p[5] : 0),
        r: Math.max(0.02, Math.min(p[3] / nx, p[4] / ny, p[5] / nz)), f: vols[i] / tot / n, foot: Math.max(p[3] / nx, p[5] / nz),
      });
    });
    if (low) w.createCollider(R.ColliderDesc.ball(0.01).setTranslation(list[0][0], -half.y * 0.75, list[0][2]).setMass(mass * low).setCollisionGroups(0), rb);
    const B = {
      name, rail, mesh, rb, half, mass, rel, vol: mass / (1000 * rel), samples, spawned, rad: half.length() + 0.03, wet: 0,
      pos: new THREE.Vector3(...pos), quat: new THREE.Quaternion(), inv: new THREE.Quaternion(), home: { pos, rot },
      contains(dx, dy, dz) {
        v.set(dx, dy, dz).applyQuaternion(B.inv);
        return Math.abs(v.x) < half.x + 0.02 && Math.abs(v.y) < half.y + 0.02 && Math.abs(v.z) < half.z + 0.02;
      },
      // A drop only passes on the speed it has over the spot it hits, and one already flying away passes on nothing.
      push(x, y, z, vx, vy, vz, m) {
        const lv = rb.linvel(), av = rb.angvel(), c = rb.worldCom();
        const rx = x - c.x, ry = y - c.y, rz = z - c.z;       // from the centre of mass
        vx -= lv.x + av.y * rz - av.z * ry; vy -= lv.y + av.z * rx - av.x * rz; vz -= lv.z + av.x * ry - av.y * rx;
        v.set(x - B.pos.x, y - B.pos.y, z - B.pos.z).applyQuaternion(B.inv);
        const a = Math.abs(v.x) / half.x, b = Math.abs(v.y) / half.y, e = Math.abs(v.z) / half.z;      // the face of the box it came in through
        if (a > b && a > e) v.set(v.x, 0, 0); else if (b > e) v.set(0, v.y, 0); else v.set(0, 0, v.z);
        v.applyQuaternion(B.quat); if (vx * v.x + vy * v.y + vz * v.z >= 0) return;
        // Off centre the body gives way by turning, so a drop has less to push against there. How easily it turns
        // goes by where its weight is: in a boat most of it is down in the keel.
        const sp = Math.hypot(vx, vy, vz);
        v.set(ry * vz - rz * vy, rz * vx - rx * vz, rx * vy - ry * vx).divideScalar(sp);
        v.applyQuaternion(B.inv).applyQuaternion(B.main);
        const { x: ix, y: iy, z: iz } = B.inertia;
        m /= 1 + m * (1 / mass + (rail ? 0 : v.x * v.x / ix + v.y * v.y / iy + v.z * v.z / iz));
        rb.applyImpulseAtPoint({ x: vx * m, y: vy * m, z: vz * m }, { x, y, z }, true);
      },
    };
    rb.recomputeMassPropertiesFromColliders(); const f = rb.principalInertiaLocalFrame();
    B.inertia = rb.principalInertia(); B.main = new THREE.Quaternion(f.x, f.y, f.z, f.w).invert();
    mesh.userData.body = B; this.bodies.push(B); this.sync(B); return B;
  }

  remove(B) { this.world.removeRigidBody(B.rb); this.bodies.splice(this.bodies.indexOf(B), 1); B.mesh.removeFromParent(); }

  sync(B) {
    const t = B.rb.translation(), r = B.rb.rotation();
    B.pos.set(t.x, t.y, t.z); B.quat.set(r.x, r.y, r.z, r.w); B.inv.copy(B.quat).invert();
    B.mesh.position.copy(B.pos); B.mesh.quaternion.copy(B.quat);
  }

  // How much of one piece of a body is under water. Leaves its place in v and the water there in W.
  soak(B, s) {
    v.set(s.x, s.y, s.z).applyQuaternion(B.quat); this.sim.sample(B.pos.x + v.x, B.pos.z + v.z, W);
    return W.h < 0.004 ? 0 : clamp((W.eta - (B.pos.y + v.y - s.r)) / (2 * s.r), 0, 1);
  }

  // Earth and snow do not carry a thing, they only hold it: more the deeper it is in, and never more than it takes
  // to stop it. So what is buried stays where it is, and what falls on top sinks in a little and lies still.
  bury(B, dt) {
    const { sim } = this, { loose, grip } = sim.filling; let wet = 0, deep = -9;
    for (const s of B.samples) {
      const f = this.soak(B, s); if (W.h >= 0.004) deep = Math.max(deep, W.eta - (B.pos.y + v.y - s.r));
      if (f <= 0) continue; wet += f * s.f;
      sim.displace(B.pos.x + v.x, B.pos.z + v.z, s.foot + 0.12, B.vol * s.f * f * 0.4);
    }
    B.wet = wet; B.rb.resetForces(false); if (wet) sim.filling.dip(B, dt);
    const lv = B.rb.linvel(), sink = loose * clamp(Math.sqrt(B.rel), 0.2, 1.5), most = Math.max(0, 1.5 * sink - deep) / dt;
    if (B.rb.gravityScale() === 0) return;   // in a hand: it can be dug out
    // A fast one would be far inside before anything held it, so it is caught while still in the air.
    if (lv.y < -1.1 && -lv.y > most) this.splashes.push({ x: B.pos.x, z: B.pos.z, y: B.pos.y, power: Math.min(3.4, -lv.y * 0.5), size: B.rad, energy: 0 });
    lv.y = Math.max(lv.y, -most); if (!wet) { B.rb.setLinvel(lv, false); return; }
    const av = B.rb.angvel(), sp = Math.hypot(lv.x, lv.y, lv.z), hold = Math.max(0, deep) / sink, carry = Math.min(1, hold);
    // A force, not a speed: the engine adds its gravity bit by bit within a step, and a speed against it lifts.
    B.rb.addForce({ x: 0, y: B.rb.mass() * 9.81 * carry, z: 0 }, true); B.held = true;
    const stop = 9.81 * dt * hold + sp * Math.min(0.45, dt * (2.6 + sp * 2.6) * (1 + grip)), k = sp > stop ? 1 - stop / sp : 0;
    B.rb.setLinvel({ x: lv.x * k, y: lv.y * k, z: lv.z * k }, true);
    const t = k * (1 - carry); B.rb.setAngvel({ x: av.x * t, y: av.y * t, z: av.z * t }, true);
  }

  step(dt) {
    const { sim } = this, { loose } = sim.filling;
    for (const B of this.bodies) {
      if (loose) { this.bury(B, dt); continue; }
      if (B.held) { B.held = false; B.rb.resetForces(true); }
      const lv = B.rb.linvel(), av = B.rb.angvel(), was = B.wet; let wet = 0, dens = 1;
      for (const s of B.samples) { const f = this.soak(B, s); wet += f * s.f; if (f > 0) dens = W.dens; }
      // Added mass: a light body must also accelerate the water around it, so it bobs instead of launching. This goes
      // by the whole body: piece by piece, a sunken piece would lift too little and the body would float too deep.
      const buoyancy = (9810 * 1.6 * dens) / (1 + (0.6 * wet * B.vol * 1000 * dens) / B.mass) * dt;
      for (const s of B.samples) {
        const f = this.soak(B, s); if (f <= 0) continue;
        const rx = v.x, ry = v.y, rz = v.z, x = B.pos.x + rx, y = B.pos.y + ry, z = B.pos.z + rz;
        const V = B.vol * s.f * f, m = B.mass * s.f;
        const vx = lv.x + av.y * rz - av.z * ry - W.vx, vy = lv.y + av.z * rx - av.x * rz, vz = lv.z + av.x * ry - av.y * rx - W.vz;
        const sp = Math.hypot(vx, vy, vz), kk = m * Math.min(0.45, dt * f * (2.6 + sp * 2.6) * (W.heft + W.grip));
        B.rb.applyImpulseAtPoint({ x: -vx * kk, y: V * buoyancy - vy * kk, z: -vz * kk }, { x, y, z }, true);
        sim.displace(x, z, s.foot + 0.12, V * 0.4);
        if (f < 1 && sp > 0.12 && this.splats.length < 800) this.splats.push(x + (Math.random() - 0.5) * s.foot, z + (Math.random() - 0.5) * s.foot, 0.03 + s.foot * 0.35, clamp(vy * 0.0015 - sp * 0.0004, -0.004, 0.004));
      }
      B.wet = wet; if (wet > 0) sim.filling.dip(B, dt);
      // The wave gets a fifth of the energy it falls with. The rest goes into spray, or stays with it.
      if (wet > 0 && B.under !== true && lv.y < -1.1 && was < 0.05) this.splashes.push({ x: B.pos.x, z: B.pos.z, y: W.eta > -5 ? W.eta : B.pos.y, power: Math.min(3.4, -lv.y * 0.5), size: B.rad, energy: 0.1 * B.mass * (lv.x ** 2 + lv.y ** 2 + lv.z ** 2) });
      B.rb.setAngularDamping((B.damp ?? 0.3) + wet * 1.6 * (sim.filling.heft + sim.filling.grip));
    }
    for (const B of this.bodies) if (B.rail) { B.rb.setLinvel({ x: B.rb.linvel().x, y: 0, z: 0 }, true); B.rb.setAngvel({ x: 0, y: 0, z: 0 }, true); }   // hands set a velocity outright, which a locked axis does not stop
    this.world.timestep = dt; this.world.step();
    for (const B of this.bodies) {
      this.sync(B);
      if (B.rail) { const [a, b] = B.rail, v = B.rb.linvel().x; if ((B.pos.x < a && v < 0) || (B.pos.x > b && v > 0)) { if (Math.abs(v) > 0.3) this.knocks.push(Math.abs(v)); B.rb.setTranslation({ x: clamp(B.pos.x, a, b), y: B.pos.y, z: B.pos.z }, true); B.rb.setLinvel({ x: v * -0.15, y: 0, z: 0 }, true); } }
      if (B.pos.y < -1 || this.outside(B.pos)) { this.escaped++; B.rb.setTranslation({ x: START.pos[0], y: 1.5, z: START.pos[2] }, true); B.rb.setLinvel({ x: 0, y: 0, z: 0 }, true); }
    }
  }

  // Well past the walls.
  outside({ x, z }) {
    const D = DOMAIN; return x < D.x - 3 || x > DOOR.end + 1.45 || z < D.z - 1 || z > D.z + D.d + 1;
  }

  reset() {
    this.splats.length = this.splashes.length = this.knocks.length = 0; this.escaped = 0;
    for (const B of [...this.bodies]) {
      if (B.spawned) { this.remove(B); continue; }
      turn(B.home.rot);
      B.rb.setTranslation({ x: B.home.pos[0], y: B.home.pos[1], z: B.home.pos[2] }, true); B.rb.setRotation(q, true);
      B.rb.setLinvel({ x: 0, y: 0, z: 0 }, true); B.rb.setAngvel({ x: 0, y: 0, z: 0 }, true); B.wet = 0; B.coat = null; if (B.held) { B.held = false; B.rb.resetForces(true); } this.sync(B);
    }
  }

  ray(o, d, max) {
    const hit = this.world.castRay(new RAPIER.Ray(o, d), max, true, undefined, undefined, undefined, this.playerBody);
    if (!hit) return null;
    const rb = hit.collider.parent();
    return { t: hit.timeOfImpact, body: rb && this.bodies.find((b) => b.rb.handle === rb.handle) };
  }

  // Like ray, but with the point and the way the surface faces there: always towards where the ray came from.
  // Weights without a shape (no collision groups) do not count.
  surface(o, d, max) {
    const solid = (c) => c.collisionGroups() !== 0;
    const hit = this.world.castRayAndGetNormal(new RAPIER.Ray(o, d), max, true, undefined, undefined, undefined, this.playerBody, solid);
    if (!hit) return null;
    const { normal: n, collider } = hit, t = hit.timeOfImpact, rb = collider.parent();
    const normal = new THREE.Vector3(n.x, n.y, n.z); if (normal.lengthSq() < 0.5) return null;   // from inside of it
    if (normal.dot(d) > 0) normal.negate();
    const body = (rb && this.bodies.find((b) => b.rb.handle === rb.handle)) ?? null;
    return { t, point: new THREE.Vector3(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t), normal, body, collider };
  }
}
