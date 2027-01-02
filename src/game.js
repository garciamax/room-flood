// The game without its picture: the switches, the player's hands, throwing, pipes and taps, and one step
// of everything. It knows nothing of the page or the graphics card, so the checks can run it on their own.
import * as THREE from 'three';
import { ROOM, WELL, DOOR, PIPE, DRAIN, FLOOD, LAYOUT, TOSS, DRIPS, FIXTURES, TRAIN, BELL, HELM, HOOKS, SLINGS, CELL, LIQUIDS, clamp, ceilingAt, inRock } from './config.js';
import { U } from './shared.js';
import { LITE } from './device.js';
import { PROPS } from './props.js';
import { Particles } from './particles.js';
import { Player } from './player.js';
import { Fixtures } from './fixtures.js';
import { Spigots, REACH } from './spigots.js';
import { Seams } from './seams.js';
import { GAPS } from './seams-params.js';
import { Train } from './train.js';
import { Bell } from './bell.js';
import { Helm } from './helm.js';
import { Hooks } from './hooks.js';
import { Slings } from './slings.js';
import { Cell } from './cell.js';

const dir = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), tmp3 = new THREE.Vector3();

// room: what a room's build() returns. nozzle/bucket: handheld tools under the camera.
// changed: called when a switch or the tool changes.
// refine: where the surface really is that the player sees, for the taps they place; see spigots.js.
export function createGame({ sim, phys, room, camera, sound, nozzle, bucket, changed = () => {}, refine = null }) {
  const S = {
    pipe: false, door: false, drain: false, slow: false, tool: 1, liquid: 0,
    playing: false, lmb: false, look: false, noLock: false, touch: false,
    ...Object.fromEntries(FIXTURES.map((f) => [f.id, false])),
    ...(TRAIN && { train: true }),
    ...(CELL && { cell: false }),
  };
  const key = {}, drops = new Particles(sim), taps = new Fixtures(sim, drops);
  const spigots = new Spigots(sim, drops, phys), seams = new Seams(sim, drops);
  // One switch for all the gaps around the door. The sandbox has one for each.
  Object.defineProperty(S, 'gaps', {
    enumerable: true, get: () => GAPS.some((g) => seams.open[g]), set: (on) => { for (const g of GAPS) seams.open[g] = on; },
  });
  const now = { door: 0, drain: 0, valve: 0, bucket: 0 };      // how far each is open or tilted, 0 to 1
  let tossed = 0, cool = 0;

  const spawn = (kind, pos, rot = 0, extra = {}) => {
    const d = PROPS[kind], p = room.prop(kind);
    return phys.add(p.mesh, { ...d, half: p.half, pos, rot, name: kind, ...extra });
  };
  for (const [k, p, r] of LAYOUT) spawn(k, p, r);
  const player = new Player(phys, sim, camera);
  const train = TRAIN && new Train(TRAIN, phys.bodies.filter((b) => PROPS[b.name].rides));
  const bell = BELL && new Bell(BELL, phys.bodies.find((b) => b.name === BELL.prop), phys);
  const helm = HELM && new Helm(phys.bodies.find((b) => b.name === HELM.prop), phys);
  const hooks = HOOKS.length ? new Hooks(HOOKS, phys) : null;
  const slings = SLINGS.length ? new Slings(SLINGS, phys) : null;
  const cell = CELL && new Cell(CELL, phys);

  // --- switches
  const setAll = (on) => { for (const f of FIXTURES) S[f.id] = on; };   // the switch turns every tap in the room
  // Earth and snow come out of the bucket only: no hose, nothing to splash, and all that pours or drains is shut.
  const SOURCES = ['pipe', 'door', 'gaps', 'drain', ...FIXTURES.map((f) => f.id)], BUCKET = 4, TAP = 5;
  const usable = (i) => !sim.filling.loose || (i !== 1 && i !== 2 && i !== TAP);
  const shut = (k) => sim.filling.loose > 0 && (k === 'spigot' || SOURCES.includes(k));
  const pick = (i) => { if (!usable(i)) return; drop(); S.tool = i; if (i !== 4) { now.bucket = 0; bucket?.pose(0); } changed(); };
  // One liquid for the whole room and all that pours into it. It stays chosen through a reset.
  const fill = (i) => { S.liquid = (i + LIQUIDS.length) % LIQUIDS.length; sim.filling.pick(S.liquid);
    if (sim.filling.loose) { for (const k of SOURCES) S[k] = false; spigots.closeAll(); if (!usable(S.tool)) { pick(BUCKET); return; } }
    changed();
  };
  // Turns, shuts or takes away one of the taps the player placed.
  const work = (how, t, by) => {
    spigots[how](t, by); if (how !== 'turn') sound.knock(how === 'remove' ? 0.18 : 0.08);
    changed(); return true;
  };
  const toggle = (k) => {
    if (k === 'bell') { sound.start(); bell.pull(); return; }   // no switch: every time is one pull
    if (k === 'helm') { sound.start(); facing(); helm.pull(camera.position, dir); sound.knock(0.15); return; }
    if (shut(k)) return;
    if (k === 'spigot') { sound.start(); if (spigots.at) work('toggle', spigots.at); return; }
    S[k] = !S[k];
    if (k === 'pipe') setAll(S.pipe); else if (FIXTURES.length) S.pipe = FIXTURES.some((f) => S[f.id]);
    sound.start(); if (k === 'door') sound.splash(S.door ? 3 : 1.2);
    if (k === 'cell') sound.knock(0.5);           // the bolt
    changed();
  };
  const reset = () => {                           // everything as in a room just opened
    drop(); S.pipe = false; setAll(false); S.door = S.drain = S.slow = false;
    now.door = now.drain = now.valve = now.bucket = tossed = cool = 0; bucket?.pose(0);
    sim.reset(); taps.reset(); spigots.reset(); seams.reset(); drops.reset(); phys.reset(); player.reset();
    if (train) { S.train = true; train.reset(); }
    bell?.reset(); helm?.reset(); hooks?.reset();
    if (cell) { S.cell = false; cell.reset(); room.cell?.(0); }
    changed();
  };

  // --- what the player looks at
  let at = null;                                  // a tapped point on screen; otherwise the crosshair
  const facing = () => (at ? dir.set(at.x, at.y, 0.5).unproject(camera).sub(camera.position).normalize() : camera.getWorldDirection(dir));
  const aim = () => {
    facing(); let h = phys.ray(camera.position, dir, 2.8); if (!S.touch || h?.body) return h;
    for (let i = 0; i < 12 && !h?.body; i++) {      // thumbs are less exact than a mouse
      const a = i * 1.047, r = i < 6 ? 0.06 : 0.12, m = camera.matrixWorld.elements; facing();
      tmp.set(m[0], m[1], m[2]).multiplyScalar(Math.cos(a) * r).add(tmp2.set(m[4], m[5], m[6]).multiplyScalar(Math.sin(a) * r));
      h = phys.ray(camera.position, dir.add(tmp).normalize(), 2.8);
    }
    facing(); return h;
  };
  const WHEEL = PIPE && (PIPE.wheel ?? [PIPE.x + 0.1, PIPE.valve, PIPE.z]);
  const near = (x, y, z, r, reach) => {
    tmp.set(x, y, z).sub(camera.position); const t = tmp.dot(dir);
    return t > 0 && t < reach && tmp.addScaledVector(dir, -t).length() < r;
  };
  const hangs = bell && bell.kind === 'door';      // too small to be led about by hand: whoever reaches for it rings it
  const onRope = () => {                          // where the view passes a rope that hangs straight down
    if (!BELL.rope) return false;
    const [x, z, y0, y1] = BELL.rope, o = camera.position, flat = dir.x ** 2 + dir.z ** 2 + 1e-6;
    const t = ((x - o.x) * dir.x + (z - o.z) * dir.z) / flat;
    return near(x, clamp(o.y + dir.y * t, y0, y1), z, 0.16, 2.6);
  };
  const looked = () => { const it = facingAt(); return shut(it) ? null : it; };
  // The tap the player placed that they look at. Whoever only looks past one further off means the thing itself.
  const spigot = () => {
    if (!spigots.list.length) return (spigots.at = null);
    facing(); return (spigots.at = spigots.under(camera.position, dir, REACH, S.touch ? 0.12 : undefined));
  };
  const facingAt = () => {                        // valve, tap, train, bell, cell door, drain or door under the crosshair
    if (spigot()) return 'spigot';
    facing();
    if (WHEEL && near(...WHEEL, 0.2, 2.6)) return 'pipe';
    for (const f of FIXTURES) for (const s of f.spots) if (near(...s, 2.6)) return f.id;
    if (train?.ready && near(...train.engine.pos.toArray(), 0.2, 2.6)) return 'train';
    if (bell && (onRope() || near(...bell.body.pos.toArray(), hangs ? 0.18 : 0.5, 2.6))) return 'bell';
    if (helm && near(...helm.home.toArray(), 0.6, 2.6)) return 'helm';
    if (near(DRAIN.x, 0, DRAIN.z, 0.3, 2.8)) return 'drain';
    if (cell && near(...cell.spot(camera.position.y), 0.4, 2.6)) return 'cell';
    if (near(DOOR.x, clamp(camera.position.y, DOOR.y0 + 1, DOOR.y1 - 0.4), (DOOR.z0 + DOOR.z1) / 2, 0.55, 2.6)) return 'door';
    return null;
  };
  const surfacePoint = (max) => {                 // where the view ray meets water or floor
    facing(); const o = {}, p = tmp2.copy(camera.position);
    for (let t = 0; t < max; t += 0.06) {
      p.addScaledVector(dir, 0.06);
      if (p.x < ROOM.x0 + 0.05 || p.x > ROOM.x1 - 0.05 || p.z < ROOM.z0 + 0.05 || p.z > ROOM.z1 - 0.05) return null;
      sim.sample(p.x, p.z, o);
      if (o.h > 0.004 && p.y < o.eta) return { x: p.x, y: o.eta, z: p.z, h: o.h };
      if (p.y < o.bed) return null;
    }
    return null;
  };

  // --- hands
  const drop = (fling = 0) => {
    const h = player.held; if (!h) return; player.held = null; h.rb.setGravityScale(1, true); if (!fling) return;
    const v = h.rb.linvel(), s = fling / Math.max(1, Math.sqrt(h.mass / 8));
    h.rb.setLinvel({ x: v.x + dir.x * s, y: v.y + dir.y * s + 1, z: v.z + dir.z * s }, true);
  };
  const fixed = (b) => !!b && ((hangs && b === bell.body) || b === helm?.body);   // these stay where they are
  const grab = () => { const h = aim(); if (fixed(h?.body)) return false; if (h?.body) { player.held = h.body; h.body.rb.setGravityScale(0, true); } return !!h?.body; };
  const carry = () => {
    const h = player.held; if (!h) return;
    tmp.copy(camera.position).addScaledVector(dir, 0.75 + h.rad).sub(h.pos); if (tmp.length() > 2.6) { drop(); return; }
    const k = Math.min(12, 90 / h.mass + 3); h.rb.setLinvel({ x: tmp.x * k, y: tmp.y * k, z: tmp.z * k }, true);
    const a = h.rb.angvel(); h.rb.setAngvel({ x: a.x * 0.9, y: a.y * 0.9, z: a.z * 0.9 }, true);
  };

  // --- splashing and throwing
  // energy: the most the wave may get, when a thing fell in. With more than it had itself, the wave throws it out
  // again, and it leaps for ever.
  const splashAt = (x, y, z, h, power, energy = Infinity) => {
    if (sim.filling.loose) { drops.crown(x, y, z, power * 0.35, (power * 12) | 0); sound.knock(power * 0.2); return; }   // a few grains fly up
    const w = clamp(h * 4, 0.25, 1); sim.impulse(x, z, 0.3 + power * 0.16, power * 1.1 * w, energy);
    drops.crown(x, y, z, power * (0.5 + w * 0.5), (power * 60 * w) | 0);
    for (let i = 0; i < 10; i++) phys.splats.push(x + (Math.random() - 0.5) * 0.4, z + (Math.random() - 0.5) * 0.4, 0.05, -0.003 * power);
    const { heft } = sim.filling; sound.splash(power * heft);
    for (const B of phys.bodies) {
      const dx = B.pos.x - x, dz = B.pos.z - z, d = Math.hypot(dx, dz), m = Math.min(B.mass, 9); if (d >= 1.1 || Math.abs(B.pos.y - y) >= 0.6) continue;
      const k = heft * (1.1 - d) * power * m * 0.8 / (d + 0.1); B.rb.applyImpulse({ x: dx * k, y: heft * m * power * 0.5 * (1.1 - d), z: dz * k }, true);
    }
  };
  const splashOnce = (reach) => { const p = surfacePoint(reach); if (p) splashAt(p.x, p.y, p.z, p.h, 2); };
  // No room for a thrown thing: rock, or a post or cupboard that nearly reaches the ceiling.
  const full = (x, z) => inRock(x, z) || sim.b[sim.cell(x, z)] > ceilingAt(x, z) - 0.7;
  const blocked = (x, z) => [-0.25, 0.25].some((a) => full(x + a, z) || full(x, z + a));
  const tossOnce = () => {
    const kind = TOSS[tossed++ % TOSS.length], o = camera.position, up = WELL && o.y > ROOM.h - 0.3, from = up ? WELL : ROOM;
    let x, z, reach = 0.8;
    do {
      x = clamp(o.x + dir.x * reach, from.x0 + 0.5, ROOM.x1 - 0.5); z = clamp(o.z + dir.z * reach, from.z0 + 0.5, ROOM.z1 - 0.5);
    } while (blocked(x, z) && (reach -= 0.2) > 0.1);
    if (full(x, z)) { x = o.x; z = o.z; }           // right up against it: let go of it here
    const y = clamp(o.y + dir.y * 0.8, Math.max(0, sim.b[sim.cell(x, z)]) + 0.3, ceilingAt(x, z) - 0.4);
    spawn(kind, [x, y, z], Math.random() * 6, { spawned: true, vel: { x: dir.x * 5, y: dir.y * 5 + 1.6, z: dir.z * 5 } });
    const extra = phys.bodies.filter((b) => b.spawned); if (extra.length > (LITE ? 14 : 24)) phys.remove(extra[0]);
  };

  // --- placing taps
  const aimTap = () => { facing(); if (spigot()) spigots.aim = null; else spigots.look(camera.position, dir, REACH, refine); };
  const placeTap = () => { aimTap(); if (!spigots.place()) return false; sound.knock(0.18); changed(); return true; };
  const unscrew = () => { const t = spigot(); return !!t && work('remove', t); };
  const turn = (by) => { const t = !sim.filling.loose && spigot(); return !!t && work('turn', t, by); };

  // --- what a click, the round button and a tap on the screen do
  const press = () => {
    sound.start();
    if (S.tool === TAP) { S.lmb = false; if (spigot()) work('toggle', spigots.at); else placeTap(); return; }
    const it = looked();
    if (S.tool === 0 && grab()) return;
    if (S.tool !== 1 && S.tool !== 4 && it) { toggle(it); S.lmb = false; return; }
    cool = 0;
  };
  const use = (on) => {
    S.lmb = on && S.tool > 0 && S.tool !== TAP; if (!on) return; sound.start(); cool = 0;
    if (S.tool === TAP) { if (!unscrew()) placeTap(); return; }
    if (S.tool !== 0) return;
    if (player.held) { facing(); drop(8); } else if (!grab()) { const it = looked(); if (it === 'helm' || (hangs && it === 'bell')) toggle(it); }
  };
  const tap = (x, y) => {                          // from -1 to 1 across the screen, y up
    sound.start(); at = { x, y }; const it = looked();
    if (it === 'spigot' && S.tool === TAP) work('cycle', spigots.at);
    else if (it) toggle(it); else if (S.tool === 0) { if (player.held) drop(); else grab(); } else if (S.tool === 2) splashOnce(7); else if (S.tool === 3) tossOnce(); else if (S.tool === TAP) placeTap();
    at = null;
  };
  const useTool = (dt) => {
    if (S.tool === 1) {
      nozzle.localToWorld(tmp.set(0, 0, -0.16)); tmp2.copy(camera.position).addScaledVector(dir, 6).sub(tmp).normalize();
      drops.jet(tmp, tmp2, 10.5 * sim.filling.jet.speed, 0.14, 0.07, dt, 3000, 0.0085, 0, 0.3, 'hose');
    }
    if (S.tool === 2 && cool <= 0) { splashOnce(4); cool = 0.28; }
    if (S.tool === 3 && cool <= 0) { cool = 0.35; tossOnce(); }
    if (S.tool === 4 && now.bucket > 0.15) {
      const k = clamp((now.bucket - 0.15) / 0.85, 0, 1);
      if (bucket) bucket.lip.getWorldPosition(tmp);
      else tmp.copy(camera.position).addScaledVector(dir, 0.5).addScaledVector(camera.up, -0.15);
      tmp2.copy(camera.position).addScaledVector(dir, 2.6).sub(tmp);
      tmp2.y += 0.18; tmp2.normalize();
      const m = camera.matrixWorld.elements;
      tmp3.set(m[0], m[1], m[2]).normalize();
      drops.pour(tmp, tmp2, tmp3, 0.11, 2.8 * (0.7 + 0.3 * k), 0.22, (sim.filling.loose ? 0.35 : 0.16) * k, dt, 2600 * k, 0.015, 0.14, 'bucket');
    }
  };

  // --- door and pipe
  const swing = (dt) => {
    now.door = clamp(now.door + (S.door ? dt * 1.5 : -dt * 1.1) * (DOOR.lift ? 0.4 : 1), 0, 1); const e = now.door * now.door * (3 - 2 * now.door);
    if (DOOR.lift) {
      sim.door = e; room.door.position.y = DOOR.y0 + e * DOOR.lift;
      phys.door.setTranslation({ x: DOOR.x + 0.04, y: (DOOR.y0 + DOOR.y1) / 2 + e * DOOR.lift, z: (DOOR.z0 + DOOR.z1) / 2 });
    } else { sim.door = now.door; room.door.rotation.y = -e * DOOR.swing; phys.door.setEnabled(now.door < 0.3); }
  };
  const J = { rise: 0.22, side: 0.12, speed: 6.2, spread: 0.2, flow: 0.16, rate: 3200, size: 0.0095, mouth: 0, mist: 0.3, ...PIPE?.jet };
  const [jx, jy, jz] = J.dir ?? [1, J.rise, J.side], jetFrom = J.from ?? (PIPE ? [PIPE.x + 0.05, PIPE.burst, PIPE.z] : []);
  const jetD = new THREE.Vector3(), jetP = new THREE.Vector3(), jetW = {};
  // Sprinklers: the pipe ends in many heads under the ceiling, and they share its flow. Those under water stop.
  const R = { out: 2.6, down: 1.2, flow: 0.2, rate: 6000, size: 0.0072, ...PIPE?.rain };
  const rain = (dt) => {
    const dry = PIPE.heads.filter(([, y]) => y > sim.level + 0.05), share = now.valve / PIPE.heads.length;
    dry.forEach((p, i) => drops.umbrella(p, { ...R, flow: R.flow * share, rate: R.rate * share }, dt, `head${i}`));
  };
  const pour = (dt) => {
    if (!PIPE) return; room.valve.rotation.z = now.valve * 5; if (now.valve <= 0.05 || sim.level >= FLOOD.pipe) return;
    if (PIPE.heads) { rain(dt); return; }
    const t = U.uTime.value; jetD.set(jx, jy + Math.sin(t * 7) * 0.02, jz + Math.sin(t * 5.3) * 0.03).normalize();
    let force = J.speed * now.valve; jetP.set(...jetFrom);
    if (jy > jx) {                                  // straight up, it still breaks through the water above it
      sim.sample(jetP.x, jetP.z, jetW); const over = clamp(jetW.eta - jetP.y, 0, 2);
      if (over) { jetP.y += over + 0.02; force *= Math.exp(-over * 1.6); }
    }
    drops.jet(jetP, jetD, force, J.spread, J.flow * now.valve, dt, J.rate * now.valve, J.size, J.mouth, J.mist);
  };

  // --- one step of everything
  const tick = (dt) => {
    U.uTime.value += dt; cool -= dt; swing(dt);
    now.drain += ((S.drain ? 1 : 0) - now.drain) * Math.min(1, dt * 4); sim.drain = now.drain > 0.01 ? now.drain : 0;
    now.valve += ((S.pipe ? 1 : 0) - now.valve) * Math.min(1, dt * 3); taps.step(dt, S, room.turn); pour(dt);
    const pouring = S.playing && S.lmb && S.tool === 4;
    now.bucket += ((pouring ? 1 : 0) - now.bucket) * Math.min(1, dt * 10);
    if (now.bucket < 0.001 && !pouring) now.bucket = 0;
    bucket?.pose(now.bucket);
    camera.updateMatrixWorld(); camera.getWorldDirection(dir);
    if (S.playing && S.lmb) useTool(dt);
    carry(); player.step(dt, S.playing ? key : {}); train?.step(dt, S.train, player.held, sim.filling.loose ? 0 : sim.filling.heft);
    cell?.push(dt, S.cell); phys.step(dt);
    if (cell) { const thud = cell.settle(S.cell); if (thud) phys.knocks.push(thud); room.cell?.(cell.angle); }
    if (bell) { bell.step(dt, player.held); room.ring?.(bell.angle); for (const s of bell.strikes) sound.bell(s.power, s.wet, bell.kind); }
    helm?.step(); hooks?.step(dt, player.held);
    if (slings) { slings.step(); room.slings?.(slings.list); }
    for (const s of phys.splashes) splashAt(s.x, Math.max(s.y, 0.01), s.z, 0.3, Math.min(3, s.power * (0.5 + s.size)), s.energy);
    for (const v of phys.knocks) sound.knock(v);
    phys.splashes.length = phys.knocks.length = 0;
    for (const b of phys.bodies) PROPS[b.name].moved?.(b);
    if (S.tool === TAP) aimTap(); else spigots.aim = null;
    spigots.step(dt, camera.position); seams.step(dt, camera.position);
    if (!sim.filling.loose) for (const [x, z] of DRIPS) if (Math.random() < dt * 0.9) drops.add(x, ROOM.h - 0.1, z, 0, 0, 0, 0.007, 1e-6);
    drops.step(dt, phys.bodies); sim.applyDisplacement(); sim.step(dt); sim.pack();
  };

  return { S, key, now, sim, phys, room, player, drops, taps, spigots, seams, train, bell, helm, hooks, slings, cell, tick, toggle, pick, usable, shut, fill, reset, drop, press, use, tap, aim, looked, unscrew, turn, splashAt };
}
