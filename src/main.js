import * as THREE from 'three';
import { ROOM, ROOM_ID, ROOM_NAME, WELL, DOOR, PIPE, DRAIN, FLOOD, menuURL, LAYOUT, TOSS, NAMES, DRIPS, FIXTURES, PROBE, clamp, ceilingAt, inRock } from './config.js';
import { U, floodify } from './shared.js';
import { WaterSim } from './water-sim.js';
import { WaterGPU } from './water-gpu.js';
import { Particles } from './particles.js';
import { Physics } from './physics.js';
import { Player } from './player.js';
import { Pipeline } from './pipeline.js';
import { captureEnvironment } from './kit.js';
import { PROPS } from './props.js';
import { Sound } from './audio.js';
import { TOUCH, LITE, GPU, CAN_LIGHTEN, lighten } from './device.js';
import { Fixtures } from './fixtures.js';
import { Pace } from './pace.js';
import { touchControls } from './touch.js';

const $ = (s) => document.querySelector(s), canvas = $('#view');
const S = { pipe: true, door: false, drain: false, slow: false, tool: 1, playing: false, lmb: false, look: false, noLock: false, touch: TOUCH, ...Object.fromEntries(FIXTURES.map((f) => [f.id, true])) };
const BUILD = { living: () => import('./living.js'), kitchen: () => import('./kitchen.js'), bathroom: () => import('./bathroom.js'), basement: () => import('./basement.js'), sewer: () => import('./sewer.js'), mine: () => import('./mine.js') };
const key = {}, dir = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();

async function boot() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  const ext = renderer.extensions; if (!ext.has('EXT_color_buffer_float') && !ext.has('EXT_color_buffer_half_float')) throw new Error('This device is missing the float textures the water needs. Try a newer phone, or a desktop computer.');
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  THREE.DefaultLoadingManager.onProgress = (_, done, all) => { if (all > 20) $('#status').textContent = `Loading the ${ROOM_NAME.toLowerCase()}… ${Math.round((done / all) * 100)}%`; };
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(72, 1, 0.05, 60);
  scene.add(camera);

  const sim = new WaterSim(); sim.pack();
  const gpu = new WaterGPU(renderer, sim), drops = new Particles(sim), sound = new Sound(), taps = new Fixtures(sim, drops);
  const [phys, room] = await Promise.all([Physics.create(sim), BUILD[ROOM_ID]().then((m) => m.build(scene, renderer))]);
  gpu.update(0.016, []);

  const cube = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const cubeCam = new THREE.CubeCamera(0.05, 60, cube); cubeCam.position.set(...PROBE); scene.add(cubeCam);
  const lamp = room.headlamp, glow = lamp?.intensity; if (lamp) { camera.add(lamp, lamp.target); lamp.intensity = 0; }   // it moves, so it is not part of the room's own light
  captureEnvironment(scene, renderer, cube, cubeCam); if (lamp) lamp.intensity = glow;

  const spawn = (kind, pos, rot = 0, extra = {}) => { const d = PROPS[kind], p = room.prop(d.model); return phys.add(p.mesh, { ...d, half: p.half, pos, rot, name: kind, ...extra }); };
  for (const [k, p, r] of LAYOUT) spawn(k, p, r);
  const player = new Player(phys, sim, camera);
  const pipe = new Pipeline(renderer, scene, camera, sim, drops); pipe.setEnv(cube.texture); if (room.glass) pipe.setGlass(room.glass);

  // hose nozzle in the player's hand
  const nozzle = new THREE.Group(), nm = floodify(new THREE.MeshStandardMaterial({ color: 0xc9a254, metalness: 1, roughness: 0.3 }), { porous: 0 }), hm = floodify(new THREE.MeshStandardMaterial({ color: 0x2f6b46, roughness: 0.6 }), { porous: 0 });
  for (const [r1, r2, l, z, m] of [[0.012, 0.021, 0.13, -0.09, nm], [0.026, 0.026, 0.03, -0.015, nm], [0.021, 0.021, 0.5, 0.25, hm]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, 24), m); c.rotation.x = -Math.PI / 2; c.position.z = z; nozzle.add(c); }
  nozzle.position.set(0.2, -0.17, -0.38); camera.add(nozzle);

  // --- interface
  const TOOLS = ['Hands', 'Hose', 'Splash', 'Toss'], VERBS = ['Grab', 'Spray', 'Splash', 'Toss'], SW = [['F', NAMES.door[0], 'door', NAMES.door[1]], ['P', NAMES.pipe[0], 'pipe', NAMES.pipe[1]], ['G', 'Floor drain', 'drain', 'Drain'], ['T', 'Slow motion', 'slow', 'Slow'], ['R', 'Reset', () => reset(), 'Reset'], ['M', 'Other rooms', () => { location.href = menuURL(); }, 'Rooms']];
  const btn = (box, k, label, fn, short = label) => { const b = document.createElement('button'); b.innerHTML = `<kbd>${k}</kbd><span class="long">${label}</span><span class="short">${short}</span>`; b.onclick = () => { fn(); b.blur(); }; box.append(b); return b; };
  const tb = TOOLS.map((t, i) => btn($('#tools'), i + 1, t, () => pick(i))), sb = SW.map(([k, l, p, s]) => btn($('#switches'), k, l, () => (typeof p === 'string' ? toggle(p) : p()), s));
  const paint = () => { tb.forEach((b, i) => b.setAttribute('aria-pressed', i === S.tool)); sb.forEach((b, i) => typeof SW[i][2] === 'string' && b.setAttribute('aria-pressed', S[SW[i][2]])); nozzle.visible = S.tool === 1; hudT = 0; };
  const pick = (i) => { drop(); S.tool = i; paint(); };
  const toggle = (k) => { S[k] = !S[k]; if (k === 'pipe') setAll(S.pipe); else S.pipe = FIXTURES.length ? FIXTURES.some((f) => S[f.id]) : S.pipe; sound.start(); if (k === 'door') sound.splash(S.door ? 3 : 1.2); paint(); };
  const setAll = (on) => { for (const f of FIXTURES) S[f.id] = on; };   // the switch turns every tap in the room
  const reset = () => {                           // everything as in a room just opened
    drop(); S.pipe = true; setAll(true); S.door = S.drain = S.slow = false;
    doorT = drainT = tossI = cool = 0; valveT = 1;
    sim.reset(); taps.reset(); drops.reset(); phys.reset(); player.reset(); gpu.clear(); paint();
  };
  let hudT = 0, doorT = 0, drainT = 0, valveT = 1, tossI = 0, cool = 0, hover = null;

  // --- hands
  const drop = (fling = 0) => { const h = player.held; if (!h) return; player.held = null; h.rb.setGravityScale(1, true); if (fling) { const v = h.rb.linvel(), s = fling / Math.max(1, Math.sqrt(h.mass / 8)); h.rb.setLinvel({ x: v.x + dir.x * s, y: v.y + dir.y * s + 1, z: v.z + dir.z * s }, true); } };
  let at = null;                                  // a tapped point on screen; otherwise the crosshair
  const facing = () => (at ? dir.set(at.x, at.y, 0.5).unproject(camera).sub(camera.position).normalize() : camera.getWorldDirection(dir));
  const aim = () => {
    facing(); let h = phys.ray(camera.position, dir, 2.8); if (!S.touch || h?.body) return h;
    for (let i = 0; i < 12 && !h?.body; i++) { const a = i * 1.047, r = i < 6 ? 0.06 : 0.12, m = camera.matrixWorld.elements; facing(); tmp.set(m[0], m[1], m[2]).multiplyScalar(Math.cos(a) * r).add(tmp2.set(m[4], m[5], m[6]).multiplyScalar(Math.sin(a) * r)); h = phys.ray(camera.position, dir.add(tmp).normalize(), 2.8); }  // thumbs are less exact than a mouse
    facing(); return h;
  };
  const WHEEL = PIPE && (PIPE.wheel ?? [PIPE.x + 0.1, PIPE.valve, PIPE.z]), gate = NAMES.door[1].toLowerCase();
  const looked = () => {                          // valve, tap, drain or door under the crosshair
    facing(); const near = (x, y, z, r, reach) => { tmp.set(x, y, z).sub(camera.position); const t = tmp.dot(dir); return t > 0 && t < reach && tmp.addScaledVector(dir, -t).length() < r; };
    if (WHEEL && near(...WHEEL, 0.2, 2.6)) return 'pipe';
    for (const f of FIXTURES) for (const s of f.spots) if (near(...s, 2.6)) return f.id;
    if (near(DRAIN.x, 0, DRAIN.z, 0.3, 2.8)) return 'drain';
    if (near(DOOR.x, clamp(camera.position.y, DOOR.y0 + 1, DOOR.y1 - 0.4), (DOOR.z0 + DOOR.z1) / 2, 0.55, 2.6)) return 'door';
    return null;
  };
  const surfacePoint = (max) => {                 // where the view ray meets water or floor
    facing(); const o = {}; tmp2.copy(camera.position);
    for (let t = 0; t < max; t += 0.06) { tmp2.addScaledVector(dir, 0.06); if (tmp2.x < ROOM.x0 + 0.05 || tmp2.x > ROOM.x1 - 0.05 || tmp2.z < ROOM.z0 + 0.05 || tmp2.z > ROOM.z1 - 0.05) return null; sim.sample(tmp2.x, tmp2.z, o); if (o.h > 0.004 && tmp2.y < o.eta) return { x: tmp2.x, y: o.eta, z: tmp2.z, h: o.h }; if (tmp2.y < o.bed) return null; }
    return null;
  };
  const splashAt = (x, y, z, h, power) => {
    const w = clamp(h * 4, 0.25, 1); sim.impulse(x, z, 0.3 + power * 0.16, power * 1.1 * w); drops.crown(x, y, z, power * (0.5 + w * 0.5), (power * 60 * w) | 0);
    for (let i = 0; i < 10; i++) phys.splats.push(x + (Math.random() - 0.5) * 0.4, z + (Math.random() - 0.5) * 0.4, 0.05, -0.003 * power); sound.splash(power);
    for (const B of phys.bodies) { const dx = B.pos.x - x, dz = B.pos.z - z, d = Math.hypot(dx, dz); if (d < 1.1 && Math.abs(B.pos.y - y) < 0.6) { const k = (1.1 - d) * power * Math.min(B.mass, 9) * 0.8 / (d + 0.1); B.rb.applyImpulse({ x: dx * k, y: Math.min(B.mass, 9) * power * 0.5 * (1.1 - d), z: dz * k }, true); } }
  };
  const splashOnce = (reach) => { const p = surfacePoint(reach); if (p) splashAt(p.x, p.y, p.z, p.h, 2); };
  // No room for a thrown thing: rock, or a post or cupboard that nearly reaches the ceiling.
  const full = (x, z) => inRock(x, z) || sim.b[sim.cell(x, z)] > ceilingAt(x, z) - 0.7;
  const blocked = (x, z) => [-0.25, 0.25].some((a) => full(x + a, z) || full(x, z + a));
  const tossOnce = () => {
    const k = TOSS[tossI++ % TOSS.length], o = camera.position, up = WELL && o.y > ROOM.h - 0.3;
    let x, z, reach = 0.8; do { x = clamp(o.x + dir.x * reach, up ? WELL.x0 + 0.5 : ROOM.x0 + 0.5, ROOM.x1 - 0.5); z = clamp(o.z + dir.z * reach, up ? WELL.z0 + 0.5 : ROOM.z0 + 0.5, ROOM.z1 - 0.5); } while (blocked(x, z) && (reach -= 0.2) > 0.1);
    if (full(x, z)) { x = o.x; z = o.z; }           // right up against it: let go of it here
    const p = [x, clamp(o.y + dir.y * 0.8, Math.max(0, sim.b[sim.cell(x, z)]) + 0.3, ceilingAt(x, z) - 0.4), z];
    spawn(k, p, Math.random() * 6, { spawned: true, vel: { x: dir.x * 5, y: dir.y * 5 + 1.6, z: dir.z * 5 } }); const extra = phys.bodies.filter((b) => b.spawned); if (extra.length > (LITE ? 14 : 24)) phys.remove(extra[0]);
  };
  const grab = () => { const h = aim(); if (h?.body) { player.held = h.body; h.body.rb.setGravityScale(0, true); } return !!h?.body; };
  const press = () => {
    sound.start(); const it = looked();
    if (S.tool === 0 && grab()) return;
    if (S.tool !== 1 && it) { toggle(it); S.lmb = false; return; }
    cool = 0;
  };

  // --- input
  addEventListener('keydown', (e) => {
    if (e.repeat || e.metaKey) return; key[e.code] = true; if (!S.playing) { if (e.code === 'Enter' && !$('#play').hidden) play(); return; }
    if (/^Digit[1-4]$/.test(e.code)) pick(+e.code[5] - 1); const m = { KeyF: 'door', KeyP: 'pipe', KeyG: 'drain', KeyT: 'slow' }[e.code]; if (m) toggle(m);
    if (e.code === 'KeyE') { const it = looked(); if (it) toggle(it); } if (e.code === 'KeyL' && !$('#slow').hidden) lighten(); if (e.code === 'KeyR') reset(); if (e.code === 'KeyM') location.href = menuURL(); if (e.code === 'Space') e.preventDefault();
  });
  addEventListener('keyup', (e) => { key[e.code] = false; }); addEventListener('blur', () => { for (const k in key) key[k] = false; S.lmb = false; });
  const lock = async () => { try { await canvas.requestPointerLock(); } catch { S.noLock = !document.pointerLockElement; } };
  const play = () => { S.playing = true; $('#cover').classList.add('off'); $('#hud').hidden = $('#touch').hidden = false; sound.start();
    if (!S.touch) lock(); else if (/Android/.test(navigator.userAgent)) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
  };
  $('#play').onclick = play;
  canvas.addEventListener('mousedown', (e) => { if (!S.playing || S.touch) return; if (!document.pointerLockElement && !S.noLock) { lock(); return; } if (e.button === 0) { S.lmb = true; press(); } else if (e.button === 2) { if (player.held) drop(8); else S.look = true; } });
  addEventListener('mouseup', (e) => { if (S.touch) return; if (e.button === 0) { S.lmb = false; drop(); } else S.look = false; }); addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('mousemove', (e) => { if (!S.playing || !(document.pointerLockElement || S.look)) return; player.yaw -= e.movementX * 0.0021; player.pitch = clamp(player.pitch - e.movementY * 0.0021, -1.54, 1.54); player.look(); });
  addEventListener('wheel', (e) => { if (S.playing) pick((S.tool + (e.deltaY > 0 ? 1 : 3)) % 4); }, { passive: true });


  // --- touch (follows whatever was used last, so a laptop with a touchscreen gets both)
  const setTouch = (on) => { S.touch = on; document.body.classList.toggle('touch', on); };
  addEventListener('pointerdown', (e) => setTouch(e.pointerType !== 'mouse'), true); setTouch(TOUCH);
  touchControls(key, {
    turn: (x, y) => { player.yaw += x; player.pitch = clamp(player.pitch + y, -1.54, 1.54); player.look(); },
    use: (on) => { S.lmb = on && S.tool > 0; if (!on) return; sound.start(); cool = 0; if (S.tool === 0) { if (player.held) { facing(); drop(8); } else grab(); } hudT = 0; },
    tap: (x, y) => {
      sound.start(); at = { x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 }; const it = looked();
      if (it) toggle(it); else if (S.tool === 0) { if (player.held) drop(); else grab(); } else if (S.tool === 2) splashOnce(7); else if (S.tool === 3) tossOnce();
      at = null; hudT = 0;
    },
  });
  $('#prompt').onclick = () => { sound.start(); if (player.held) drop(); else if (hover) toggle(hover); hudT = 0; };
  document.addEventListener('visibilitychange', () => sound.pause(document.hidden));

  const pace = new Pace(Math.min(devicePixelRatio, GPU.weak ? 1 : 1.5), LITE ? 0.55 : 0.7);
  const resize = () => { const quality = pace.quality, w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; renderer.setPixelRatio(1); renderer.setSize(Math.round(w * quality), Math.round(h * quality), false); camera.aspect = w / h;
    const d = Math.PI / 180, half = Math.max(Math.tan(36 * d), Math.min(Math.tan(46 * d), Math.tan(26 * d) / camera.aspect)); camera.fov = (2 * Math.atan(half)) / d;   // upright phones see taller, not narrower
    nozzle.position.x = Math.min(0.2, 0.38 * half * camera.aspect * 0.72); camera.updateProjectionMatrix(); pipe.resize(w * quality, h * quality); };
  addEventListener('resize', resize); resize(); paint();

  const jetO = new THREE.Vector3(...(PIPE ? PIPE.jet?.from ?? [PIPE.x + 0.05, PIPE.burst, PIPE.z] : [])), jetD = new THREE.Vector3(), jetP = new THREE.Vector3(), J = { rise: 0.22, side: 0.12, speed: 6.2, spread: 0.2, flow: 0.16, rate: 3200, size: 0.0095, mouth: 0, mist: 0.3, ...PIPE?.jet }, [ja, jb, jc] = J.dir ?? [1, J.rise, J.side], jetW = {};
  const tick = (dt) => {
    U.uTime.value += dt; cool -= dt;
    doorT = clamp(doorT + (S.door ? dt * 1.5 : -dt * 1.1) * (DOOR.lift ? 0.4 : 1), 0, 1); const e = doorT * doorT * (3 - 2 * doorT);
    if (DOOR.lift) { sim.door = e; room.door.position.y = DOOR.y0 + e * DOOR.lift; phys.door.setTranslation({ x: DOOR.x + 0.04, y: (DOOR.y0 + DOOR.y1) / 2 + e * DOOR.lift, z: (DOOR.z0 + DOOR.z1) / 2 }); }
    else { sim.door = doorT; room.door.rotation.y = -e * DOOR.swing; phys.door.setEnabled(doorT < 0.3); }
    drainT += ((S.drain ? 1 : 0) - drainT) * Math.min(1, dt * 4); sim.drain = drainT > 0.01 ? drainT : 0; valveT += ((S.pipe ? 1 : 0) - valveT) * Math.min(1, dt * 3); taps.step(dt, S, room.turn);
    if (PIPE) room.valve.rotation.z = valveT * 5;
    if (PIPE && valveT > 0.05 && sim.level < FLOOD.pipe) { jetD.set(ja, jb + Math.sin(U.uTime.value * 7) * 0.02, jc + Math.sin(U.uTime.value * 5.3) * 0.03).normalize(); 
      let force = J.speed * valveT; jetP.copy(jetO);
      if (jb > ja) { sim.sample(jetO.x, jetO.z, jetW); const over = clamp(jetW.eta - jetO.y, 0, 2); if (over) { jetP.y += over + 0.02; force *= Math.exp(-over * 1.6); } }   // straight up, it still breaks through the water above it
      drops.jet(jetP, jetD, force, J.spread, J.flow * valveT, dt, J.rate * valveT, J.size, J.mouth, J.mist); }
    camera.updateMatrixWorld(); camera.getWorldDirection(dir);
    if (S.playing && S.lmb) {
      if (S.tool === 1) { nozzle.localToWorld(tmp.set(0, 0, -0.16)); tmp2.copy(camera.position).addScaledVector(dir, 6).sub(tmp).normalize(); drops.jet(tmp, tmp2, 10.5, 0.14, 0.07, dt, 3000, 0.0085, 0, 0.3, 'hose'); }
      if (S.tool === 2 && cool <= 0) { splashOnce(4); cool = 0.28; }
      if (S.tool === 3 && cool <= 0) { cool = 0.35; tossOnce(); }
    }
    if (player.held) { const h = player.held, reach = 0.75 + h.rad; tmp.copy(camera.position).addScaledVector(dir, reach).sub(h.pos); if (tmp.length() > 2.6) drop(); else { const k = Math.min(12, 90 / h.mass + 3); h.rb.setLinvel({ x: tmp.x * k, y: tmp.y * k, z: tmp.z * k }, true); const a = h.rb.angvel(); h.rb.setAngvel({ x: a.x * 0.9, y: a.y * 0.9, z: a.z * 0.9 }, true); } }
    player.step(dt, S.playing ? key : {}); phys.step(dt);
    for (const s of phys.splashes) splashAt(s.x, Math.max(s.y, 0.01), s.z, 0.3, Math.min(3, s.power * (0.5 + s.size))); phys.splashes.length = 0;
    for (const v of phys.knocks) sound.knock(v); phys.knocks.length = 0; room.tick?.(phys);
    for (const [x, z] of DRIPS) if (Math.random() < dt * 0.9) drops.add(x, ROOM.h - 0.1, z, 0, 0, 0, 0.007, 1e-6);
    drops.step(dt, phys.bodies); sim.applyDisplacement(); sim.step(dt); sim.pack(); gpu.update(dt, [drops.splats, phys.splats]);
  };

  // Too slow even with fewer pixels: before play just restart with the lighter picture, later ask first.
  const offer = () => { if (!S.playing) lighten(); else if (!offered) { offered = true; $('#slow').hidden = false; setTimeout(() => { $('#slow').hidden = true; }, 20000); } };
  $('#slow').onclick = lighten;

  let last = performance.now(), bd = 0, offered = false; S.cpu = 0; S.ms = 16;
  const frame = (now) => {
    const ms = now - last, real = Math.min(0.1, ms / 1000); last = now; if (real <= 0) return;
    const t0 = performance.now(); tick(Math.min(1 / 30, real) * (S.slow ? 0.25 : 1)); S.cpu += (performance.now() - t0 - S.cpu) * 0.05; pipe.render(real);
    S.ms += (Math.min(ms, 3000) - S.ms) * 0.05;
    if (!document.hasFocus()) pace.clear(); else if (pace.frame(ms, now)) resize();
    if (pace.stuck && CAN_LIGHTEN) offer();
    sound.under(pipe.under); sound.set('jet', (PIPE ? valveT : taps.loud * 0.7) * 0.22); sound.set('hose', S.lmb && S.tool === 1 ? 0.22 : 0); sound.set('rush', clamp(doorT * 0.9 * (sim.level < 2.1 ? 1 : 0.2), 0, 1)); sound.set('slosh', clamp(sim.activity * 0.7, 0, 0.5)); sound.set('drain', drainT * (sim.volume > 0.05 ? 0.5 : 0));
    if ((hudT -= real) < 0 && S.playing) { hudT = 0.12; bd = sim.meanDepth * 100; $('#level b').textContent = Math.round(bd); hover = S.tool === 1 && S.lmb && !S.touch ? null : looked(); const h = S.tool === 0 && !player.held && (S.touch || !hover) ? aim()?.body : null;
      $('#prompt').textContent = hover ? (S.touch ? '' : 'E: ') + { pipe: S.pipe ? 'Close the valve' : 'Open the valve', drain: S.drain ? 'Plug the drain' : 'Open the drain', door: `${S.door ? 'Close' : 'Open'} the ${gate}`, ...Object.fromEntries(FIXTURES.map((f) => [f.id, f.say[+S[f.id]]])) }[hover] : player.held ? (S.touch ? 'Put down' : 'Right-click to throw') : h && !S.touch ? 'Hold to carry' : '';
      $('#use').textContent = player.held ? 'Throw' : VERBS[S.tool]; $('#use').classList.toggle('idle', S.tool === 0 && !player.held && !h); $('#dive').hidden = !player.swim; $('#up').textContent = player.swim ? 'Up' : 'Jump'; }
  };
  renderer.setAnimationLoop(frame);
  window.flood = { S, key, sim, phys, player, drops, pipe, gpu, camera, renderer, scene, room, tick, toggle, pick, reset, splashAt, frame, quality: () => pace.quality };
  $('#status').textContent = 'No goals and no timer. Flood it, drain it, throw things in it.'; $('#play').hidden = $('#keys').hidden = $('#thumbs').hidden = false; if (!S.touch) $('#play').focus();
}

boot().catch((e) => { console.error(e); $('#status').textContent = e.message; });
