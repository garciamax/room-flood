// Taps the player puts on walls, floors, ceilings and things. One on a thing goes where that goes.
// It knows nothing of the page or the graphics card. As long as there is none, nothing here runs.
import * as THREE from 'three';
import {
  ROOM, DOOR, WINDOW, FLOOD, BELL, HELM, BASINS, CUPBOARDS, DX, NX, DOMAIN, clamp, ceilingAt, inRock,
} from './config.js';
import { LITE } from './device.js';
import { SPIGOT, OUTLET, OUT_DIR, BORE, AXIS } from './spigot-params.js';

export const REACH = 2.8;                         // how far away one can be put
const APART = 0.12, EDGE = 0.021;                 // metres between two, and from a drop to a wall
const HIDDEN = 0.32;                             // so far in front of a tap may the shape of what it sits on reach
const COLLAR = 0.0154;                            // its radius
const STEEP = 0.5;                                // a normal that points up or down more than this: it needs a pipe
const WAYS = [0, 1, -1, 2].map((k) => k * Math.PI / 2);     // straight on, else to a side, else back
const LONG = [1, 0.7, 0.45, 0.25], SHORT = 0.15;  // the pipe, or as much of it as there is room for. Metres
const SHUT = 0.002;                               // so nearly shut it is shut
const FASTEST = 12;                               // m/s; a thing that is faster was put somewhere else
const G = 9.81, UP = new THREE.Vector3(0, 1, 0);
const WHY = {
  door: 'Not on the door', moves: 'It would not hold on that', glass: 'Not on the glass', sky: 'Nothing here to hold it',
  near: 'Too close to another tap', out: 'Outside the room', room: 'No room for the spout here',
};
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4();
const v = new THREE.Vector3(), w = new THREE.Vector3(), at = new THREE.Vector3();
const rnd = (s) => (Math.random() - 0.5) * 2 * s;
const lite = LITE ? { taps: 0.5, rate: 0.6, size: 1.15 } : { taps: 1, rate: 1, size: 1 };

// May a drop be here? Inside the room or the open passage, above the floor, and in nothing solid.
function free(sim, x, y, z) {
  const passage = sim.door > 0.5 && z > DOOR.z0 + EDGE && z < DOOR.z1 - EDGE && y > DOOR.y0 && y < DOOR.y1;
  if (x < ROOM.x0 + EDGE || x > (passage ? DOOR.end : ROOM.x1) - EDGE) return false;
  if (z < ROOM.z0 + EDGE || z > ROOM.z1 - EDGE) return false;
  if (x < ROOM.x1 ? y > ceilingAt(x, z) - EDGE || inRock(x, z) : y > DOOR.y1 - EDGE) return false;
  if (y < sim.b[sim.cell(x, z)]) return false;
  return !CUPBOARDS.some(([a, b, c, d, e, f]) => x > a && x < b && y > c && y < d && z > e && z < f);
}

export class Spigots {
  constructor(sim, drops, phys) { Object.assign(this, { sim, drops, phys }); this.reset(); }

  reset() { this.list = []; this.aim = null; this.at = null; this.loud = 0; this.made = 0; }

  // Where the mouth is, and which way it pours, for a place in the room.
  mouth(pos, quat, out) { return out.set(...OUTLET).multiplyScalar(SPIGOT.scale).applyQuaternion(quat).add(pos); }

  // --- where one can go
  // Upright, and straight out of what faces z.
  pose(z) {
    Z.copy(z); Y.copy(UP).addScaledVector(Z, -Y.dot(Z)).normalize(); X.crossVectors(Y, Z);
    return new THREE.Quaternion().setFromRotationMatrix(M.makeBasis(X, Y, Z));
  }

  // On a wall it sticks out of the wall, level. Everywhere else a pipe stands on the floor or hangs from the ceiling, and the
  // tap sticks out of its end, level, away from the player: or where there is room for it.
  settle(hit, point, n, dir) {
    if (Math.abs(n.y) < STEEP) {
      // Level too where the wall leans, and then so far in that the collar leaves no gap.
      const flat = Math.hypot(n.x, n.z), z = new THREE.Vector3(n.x / flat, 0, n.z / flat), quat = this.pose(z);
      const pos = point.clone().addScaledVector(z, (-COLLAR * SPIGOT.scale * Math.abs(n.y)) / flat);
      return { pos, quat, pipe: null, why: this.refuse(hit, pos, quat, n) };
    }
    const hang = n.y < 0, yaw = Math.atan2(dir.x, dir.z); let first = null;
    for (const part of LONG) for (const way of WAYS) {
      const length = Math.max(SHORT, SPIGOT.pipe * part), z = new THREE.Vector3(Math.sin(yaw + way), 0, Math.cos(yaw + way));
      const quat = this.pose(z), pos = point.clone().addScaledVector(z, AXIS * SPIGOT.scale);
      pos.y += hang ? -length : length;
      // foot: the way the surface faces, as the tap sees it.
      const pipe = { length, hang, foot: n.clone().applyQuaternion(quat.clone().invert()) };
      const why = this.refuse(hit, pos, quat, n, pipe), one = { pos, quat, pipe, why };
      if (!why) return one; first ??= one;
    }
    return first;
  }

  // Why not here, in words, or ''. hit: what the ray met, pos: where the tap goes.
  refuse(hit, pos, quat, n, pipe = null) {
    const { sim, phys } = this, { body, collider } = hit, H = WINDOW;
    if (collider.handle === phys.door.handle) return WHY.door;
    // Whatever moves and is no prop: the door of a cell. A bell and a helm hang on axles.
    if (collider.parent() && !body) return WHY.door;
    if (body && [BELL?.prop, HELM?.prop].includes(body.name)) return WHY.moves;
    if (!body && H) for (const p of [hit.point, pos]) {
      if (p.x < H.x0 || p.x > H.x1) continue;
      // Panes stand in the wall at z0. The other kind is a grate or the open sky, but for one that is a real ceiling.
      if (!H.bars) { if (p.y > H.y0 && p.y < H.y1 && p.z < H.z + 0.03) return WHY.glass; }
      else if (H.sky && p.z > H.z0 && p.z < H.z1 && p.y > H.y - 0.03) return WHY.sky;
    }
    const near = APART * SPIGOT.scale;
    if (this.list.some((t) => t.pos.distanceTo(pos) < near)) return WHY.near;
    this.mouth(pos, quat, at);
    if (at.x < ROOM.x0 || at.x > ROOM.x1 - EDGE || at.z < ROOM.z0 || at.z > ROOM.z1) return WHY.out;
    if (!free(sim, at.x, at.y - 0.01, at.z)) return WHY.room;
    // Nothing between the surface, the end of the barrel and the mouth.
    const out = Z.set(0, 0, 1).applyQuaternion(quat);
    if (pipe) {
      w.copy(pos).addScaledVector(out, -AXIS * SPIGOT.scale); v.copy(hit.point).addScaledVector(n, 0.012);
      if (!free(sim, w.x, w.y + 0.085 * SPIGOT.scale, w.z) || this.blocked(v, w, collider)) return WHY.room;
      v.copy(w);
    } else v.copy(pos).addScaledVector(n, 0.012);
    w.copy(pos).addScaledVector(out, OUTLET[2] * SPIGOT.scale);
    return this.blocked(v, w, collider) || this.blocked(w, at, collider) ? WHY.room : '';
  }

  blocked(a, b, but) {
    const d = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }, { world, R, playerBody } = this.phys;
    return !!world.castRay(new R.Ray(a, d), 1, true, undefined, undefined, but, playerBody);
  }

  // Fills aim. refine(origin, dir, hit) may know better where the surface is that one sees. It says false when there is
  // none, only a shape that things bump into: the tap would hang in the air.
  look(origin, dir, max = REACH, refine = null) {
    const hit = this.phys.surface(origin, dir, max); if (!hit) return (this.aim = null);
    const found = refine ? refine(origin, dir, hit) : null, seen = found || hit;
    const pos = new THREE.Vector3().copy(seen.point), n = new THREE.Vector3().copy(seen.normal).normalize();
    if (n.dot(dir) > 0) n.negate();
    const to = this.settle(hit, pos, n, dir), why = to.why || (found === false ? WHY.sky : '');
    return (this.aim = { ...to, body: hit.body, ok: !why, why });
  }

  // --- what the player does with them
  // At the place last aimed at. It opens by itself.
  place() {
    const { aim } = this; if (!aim?.ok) return null;
    const { pos, quat, body, pipe } = aim, local = { pos: pos.clone(), quat: quat.clone() };
    if (body) { local.pos.sub(body.pos).applyQuaternion(body.inv); local.quat.premultiply(body.inv); }
    const t = {
      id: ++this.made, pos: pos.clone(), quat: quat.clone(), body: body ?? null, local, pipe, open: 0, target: 1, last: 1,
      owed: 0, part: 0, flow: 0, under: false, was: this.mouth(pos, quat, new THREE.Vector3()),
    };
    this.list.push(t); while (this.list.length > this.most) this.remove(this.list[0]);
    this.aim = null; return t;
  }

  get most() { return Math.max(1, Math.floor(SPIGOT.maxTaps * lite.taps)); }

  remove(t) {
    const i = this.list.indexOf(t); if (i < 0) return false;
    this.list.splice(i, 1); if (this.at === t) this.at = null; return true;
  }

  set(t, k) { t.target = k < 0.04 ? 0 : Math.min(1, Math.round(k * 100) / 100); if (t.target) t.last = t.target; }

  toggle(t) { this.set(t, t.target ? 0 : t.last); }

  turn(t, by) { this.set(t, t.target + by); }

  cycle(t) { this.set(t, t.target > 0.5 ? 0.5 : t.target > 0.2 ? 0.2 : t.target ? 0 : 1); }

  closeAll() { for (const t of this.list) t.target = 0; }

  // The tap in the crosshair. slack: how far beside it one may look.
  under(origin, dir, reach = REACH, slack = 0.085) {
    let best = null, off = slack * SPIGOT.scale, far = 0;
    for (const t of this.list) {
      const near = (y, z, wide) => {
        v.set(0, y, z).applyQuaternion(t.quat).add(t.pos).sub(origin);
        const along = v.dot(dir); if (along < 0 || along > reach) return;
        const d = v.addScaledVector(dir, -along).length() * wide; if (d < off) { best = t; off = d; far = along; }
      };
      near(0.015 * SPIGOT.scale, 0.05 * SPIGOT.scale, 1);
      // Its pipe counts too, but is thinner.
      if (t.pipe) for (let y = 0.06; y < t.pipe.length; y += 0.04) near(t.pipe.hang ? y : -y, -AXIS * SPIGOT.scale, 2);
    }
    if (!best) return null;
    const hit = this.phys.ray(origin, dir, far); // something in front of it?
    return hit && hit.t < far - HIDDEN && !(hit.body && hit.body === best.body) ? null : best;
  }

  // --- one step, after the physics and before the drops. ear: where the player hears from
  step(dt, ear) {
    this.loud = 0; if (!this.list.length) return;
    const { sim, phys } = this, dry = sim.level >= FLOOD.pipe || sim.filling.loose > 0;
    this.list = this.list.filter((t) => !t.body || phys.bodies.includes(t.body));
    if (this.at && !this.list.includes(this.at)) this.at = null;
    const thick = 1 + (sim.filling.vis / 3) * SPIGOT.viscDrag; let all = 0;
    for (const t of this.list) {
      if (t.body) this.follow(t);
      t.open += (t.target - t.open) * Math.min(1, dt * SPIGOT.ease);
      if (Math.abs(t.target - t.open) < SHUT) t.open = t.target;
      t.share = dry ? 0 : t.open ** SPIGOT.gamma; t.flow = (SPIGOT.flow * t.share) / thick; t.owed += t.flow * dt;
      // A thin stream has fewer drops, but not as few as it has less water, or it would fall apart.
      t.rate = SPIGOT.rate * lite.rate * Math.sqrt(t.share); all += t.rate;
    }
    const few = Math.min(1, (SPIGOT.budget * lite.rate) / Math.max(1, all));
    for (const t of this.list) this.pour(t, dt, few, ear);
    this.loud = Math.min(1, this.loud);
  }

  follow(t) {
    const { pos, quat } = t.body;
    t.pos.copy(t.local.pos).applyQuaternion(quat).add(pos); t.quat.copy(t.local.quat).premultiply(quat);
  }

  pour(t, dt, few, ear) {
    const { sim } = this, m = this.mouth(t.pos, t.quat, at), { was } = t;
    // How the mouth moves, by where it went.
    const go = w.copy(m).sub(was).divideScalar(dt); was.copy(m); if (go.length() > FASTEST) go.set(0, 0, 0);
    const c = sim.cell(m.x, m.z), top = sim.b[c] + sim.h[c];
    t.under = m.y < top || !free(sim, m.x, m.y, m.z);
    if (t.flow > 0 && ear) this.loud += (t.share * (t.under ? 0.4 : 1)) / (1 + ear.distanceToSquared(m) / 2.5);
    if (sim.filling.loose) t.owed = 0;             // grains do not run through a tap
    if (t.owed <= 0 || sim.level >= FLOOD.pipe) return;
    if (t.under) this.well(t, m, top); else this.spray(t, m, go, dt, few);
  }

  // Under water it pours straight into it. So does one that a thing has pressed into a wall or the floor.
  well(t, m, top) {
    const { sim, drops } = this; let { x, z } = m;
    const far = sim.door > 0.5 && z > DOOR.z0 && z < DOOR.z1 ? DOOR.end : ROOM.x1;
    x = clamp(x, ROOM.x0 + EDGE, far - EDGE); z = clamp(z, ROOM.z0 + EDGE, ROOM.z1 - EDGE);
    let c = sim.cell(x, z);
    const below = sim.cup[c] && m.y < BASINS[sim.cup[c] - 1].floor - 0.03;
    if (below) {                                  // under a bath or sink: on the floor beside it, not into it
      c = sim.under[c]; x = DOMAIN.x + ((c % NX) + 0.5) * DX; z = DOMAIN.z + (((c / NX) | 0) + 0.5) * DX;
    } else if (t.body && sim.b[c] > m.y + 0.03) { x = t.body.pos.x; z = t.body.pos.z; }   // inside furniture or rock
    v.set(...OUT_DIR).normalize().applyQuaternion(t.quat);
    const s = this.speed(t) * 0.5;
    sim.addWater(x, z, t.owed, v.x * s, v.z * s, 0.01); t.owed = 0;
    const deep = top - m.y; if (deep < 0 || deep > 1 || !t.flow) return;
    const a = 0.004 * t.share * Math.exp(-deep * 4);
    for (let i = 0; i < 2 && drops.splats.length < 1500; i++) drops.splats.push(x + rnd(0.05), z + rnd(0.05), 0.04, rnd(a));
  }

  speed(t) { return SPIGOT.speed * (0.45 + 0.55 * Math.sqrt(t.share)) * this.sim.filling.jet.speed; }

  // Drops leave all through the step: each starts so that after the step it is where it would be by then.
  // What is owed waits until one leaves, so that nothing is lost.
  spray(t, m, go, dt, few) {
    const { sim, drops } = this, { jet: Q } = sim.filling, want = t.rate * few * dt + t.part;
    let n = want | 0; t.part = want - n; if (!n && !t.flow) n = 1;   // just shut: the last drop
    if (!n) return;
    const vol = t.owed / n, k = Math.sqrt(t.share), speed = this.speed(t), spread = SPIGOT.spread * Q.spread;
    const size = SPIGOT.size * Q.size * lite.size * (0.45 + 0.55 * k) * Math.min(1.6, few ** (-1 / 3));
    const bore = BORE * SPIGOT.scale * (0.4 + 0.6 * k), mist = SPIGOT.mist * Q.mist; t.owed = 0;
    const d = v.set(...OUT_DIR).normalize().applyQuaternion(t.quat);
    X.set(1, 0, 0).applyQuaternion(t.quat); Y.crossVectors(d, X);
    // Big drops of something thick hang below the mouth, not round it.
    const low = size * 0.7; if (free(sim, m.x + d.x * low, m.y + d.y * low, m.z + d.z * low)) m.addScaledVector(d, low);
    for (let i = 0; i < n; i++) {
      const s = speed * (0.96 + Math.random() * 0.08), old = Math.random() * dt, back = dt - old;
      const a = Math.random() * 6.283, r = bore * Math.sqrt(Math.random()), p = Math.cos(a) * r, q = Math.sin(a) * r;
      const vx = d.x * s + rnd(spread), vy = d.y * s + rnd(spread), vz = d.z * s + rnd(spread);
      let mx = m.x + X.x * p + Y.x * q, my = m.y + X.y * p + Y.y * q, mz = m.z + X.z * p + Y.z * q;
      if (!free(sim, mx, my, mz)) { mx = m.x; my = m.y; mz = m.z; }
      let x = mx - vx * back - go.x * dt, z = mz - vz * back - go.z * dt;
      let y = my - vy * back - go.y * dt + G * old * (dt - old / 2);
      if (!free(sim, x, y, z)) { x = mx; y = my; z = mz; }
      const big = size * (0.6 + Math.random() * 0.7);
      this.add(t, x, y, z, vx + go.x, vy + go.y + G * back, vz + go.z, big, vol);
      if (Math.random() >= mist) continue;
      const f = spread * 3 + 0.05, tiny = 0.01 + Math.random() * 0.015;
      this.add(t, mx, my, mz, vx + go.x + rnd(f), vy + go.y + rnd(f), vz + go.z + rnd(f), tiny, 0, 0.8, 1);
    }
  }

  // Its drops do not push the thing it sits on. A full list takes no drop: the water is then in the room already.
  add(t, x, y, z, vx, vy, vz, size, vol, mist = 0, life = 4) {
    const { drops } = this, i = drops.n; drops.add(x, y, z, vx, vy, vz, size, vol, mist, life);
    if (t.body && drops.n > i) drops.host[i] = t.body;
  }
}
