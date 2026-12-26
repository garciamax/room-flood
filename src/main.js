// Starts a room and puts it on the page: graphics, buttons, keys, mouse and touch, and the frame loop.
// What happens in the room is in game.js.
import * as THREE from 'three';
import { ROOM_ID, ROOM_NAME, PIPE, menuURL, NAMES, FIXTURES, PROBE, CELL, clamp } from './config.js';
import { floodify } from './shared.js';
import { WaterSim } from './water-sim.js';
import { WaterGPU } from './water-gpu.js';
import { Physics } from './physics.js';
import { Pipeline } from './pipeline.js';
import { captureEnvironment } from './kit.js';
import { Sound } from './audio.js';
import { TOUCH, LITE, GPU, CAN_LIGHTEN, lighten } from './device.js';
import { Pace } from './pace.js';
import { touchControls } from './touch.js';
import { createGame } from './game.js';

const $ = (s) => document.querySelector(s), canvas = $('#view');

async function boot() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  const ext = renderer.extensions; if (!ext.has('EXT_color_buffer_float') && !ext.has('EXT_color_buffer_half_float')) throw new Error('This device is missing the float textures the water needs. Try a newer phone, or a desktop computer.');
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  THREE.DefaultLoadingManager.onProgress = (_, done, all) => { if (all > 20) $('#status').textContent = `Loading the ${ROOM_NAME.toLowerCase()}… ${Math.round((done / all) * 100)}%`; };
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(72, 1, 0.05, 60);
  scene.add(camera);

  const sim = new WaterSim(); sim.pack();
  const gpu = new WaterGPU(renderer, sim), sound = new Sound();
  const [phys, room] = await Promise.all([Physics.create(sim), (ROOM_ID === 'lab' ? import('./lab/build.js') : import(`./rooms/${ROOM_ID}/build.js`)).then((m) => m.build(scene, renderer))]);
  gpu.update(0.016, []);

  const cube = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const cubeCam = new THREE.CubeCamera(0.05, 60, cube); cubeCam.position.set(...PROBE); scene.add(cubeCam);
  const lamp = room.headlamp, glow = lamp?.intensity; if (lamp) { camera.add(lamp, lamp.target); lamp.intensity = 0; }   // it moves, so it is not part of the room's own light
  captureEnvironment(scene, renderer, cube, cubeCam); if (lamp) lamp.intensity = glow;

  // hose nozzle in the player's hand
  const nozzle = new THREE.Group(), nm = floodify(new THREE.MeshStandardMaterial({ color: 0xc9a254, metalness: 1, roughness: 0.3 }), { porous: 0 }), hm = floodify(new THREE.MeshStandardMaterial({ color: 0x2f6b46, roughness: 0.6 }), { porous: 0 });
  for (const [r1, r2, l, z, m] of [[0.012, 0.021, 0.13, -0.09, nm], [0.026, 0.026, 0.03, -0.015, nm], [0.021, 0.021, 0.5, 0.25, hm]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, 24), m); c.rotation.x = -Math.PI / 2; c.position.z = z; nozzle.add(c); }
  nozzle.position.set(0.2, -0.17, -0.38); camera.add(nozzle);

  const game = createGame({ sim, phys, room, camera, sound, nozzle, changed: () => paint() }), { S, key, now, player, drops, taps, toggle, pick, drop } = game;
  const pipe = new Pipeline(renderer, scene, camera, sim, drops); pipe.setEnv(cube.texture); if (room.glass) pipe.setGlass(room.glass);
  const tick = (dt) => { game.tick(dt); gpu.update(dt, [drops.splats, phys.splats]); };
  const reset = () => { game.reset(); gpu.clear(); };

  // --- interface
  const TOOLS = ['Hands', 'Hose', 'Splash', 'Toss'], VERBS = ['Grab', 'Spray', 'Splash', 'Toss'], SW = [['F', NAMES.door[0], 'door', NAMES.door[1]], ['P', NAMES.pipe[0], 'pipe', NAMES.pipe[1]], ['G', 'Floor drain', 'drain', 'Drain'], ['T', 'Slow motion', 'slow', 'Slow'], ['R', 'Reset', () => reset(), 'Reset'], ['M', 'Other rooms', () => { location.href = menuURL(); }, 'Rooms']];
  const btn = (box, k, label, fn, short = label) => { const b = document.createElement('button'); b.innerHTML = `<kbd>${k}</kbd><span class="long">${label}</span><span class="short">${short}</span>`; b.onclick = () => { fn(); b.blur(); }; box.append(b); return b; };
  const tb = TOOLS.map((t, i) => btn($('#tools'), i + 1, t, () => pick(i))), sb = SW.map(([k, l, p, s]) => btn($('#switches'), k, l, () => (typeof p === 'string' ? toggle(p) : p()), s));
  const paint = () => { tb.forEach((b, i) => b.setAttribute('aria-pressed', i === S.tool)); sb.forEach((b, i) => typeof SW[i][2] === 'string' && b.setAttribute('aria-pressed', S[SW[i][2]])); nozzle.visible = S.tool === 1; hudT = 0; };
  const gate = NAMES.door[1].toLowerCase();
  let hudT = 0, hover = null;

  // --- input
  addEventListener('keydown', (e) => {
    if (e.repeat || e.metaKey) return; key[e.code] = true; if (!S.playing) { if (e.code === 'Enter' && !$('#play').hidden) play(); return; }
    if (/^Digit[1-4]$/.test(e.code)) pick(+e.code[5] - 1); const m = { KeyF: 'door', KeyP: 'pipe', KeyG: 'drain', KeyT: 'slow' }[e.code]; if (m) toggle(m);
    if (e.code === 'KeyE') { const it = game.looked(); if (it) toggle(it); } if (e.code === 'KeyL' && !$('#slow').hidden) lighten(); if (e.code === 'KeyR') reset(); if (e.code === 'KeyM') location.href = menuURL(); if (e.code === 'Space') e.preventDefault();
  });
  addEventListener('keyup', (e) => { key[e.code] = false; }); addEventListener('blur', () => { for (const k in key) key[k] = false; S.lmb = false; });
  const lock = async () => { try { await canvas.requestPointerLock(); } catch { S.noLock = !document.pointerLockElement; } };
  const play = () => { S.playing = true; $('#cover').classList.add('off'); $('#hud').hidden = $('#touch').hidden = false; sound.start();
    if (!S.touch) lock(); else if (/Android/.test(navigator.userAgent)) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
  };
  $('#play').onclick = play;
  canvas.addEventListener('mousedown', (e) => { if (!S.playing || S.touch) return; if (!document.pointerLockElement && !S.noLock) { lock(); return; } if (e.button === 0) { S.lmb = true; game.press(); } else if (e.button === 2) { if (player.held) drop(8); else S.look = true; } });
  addEventListener('mouseup', (e) => { if (S.touch) return; if (e.button === 0) { S.lmb = false; drop(); } else S.look = false; }); addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('mousemove', (e) => { if (!S.playing || !(document.pointerLockElement || S.look)) return; player.yaw -= e.movementX * 0.0021; player.pitch = clamp(player.pitch - e.movementY * 0.0021, -1.54, 1.54); player.look(); });
  addEventListener('wheel', (e) => { if (S.playing) pick((S.tool + (e.deltaY > 0 ? 1 : 3)) % 4); }, { passive: true });


  // --- touch (follows whatever was used last, so a laptop with a touchscreen gets both)
  const setTouch = (on) => { S.touch = on; document.body.classList.toggle('touch', on); };
  addEventListener('pointerdown', (e) => setTouch(e.pointerType !== 'mouse'), true); setTouch(TOUCH);
  touchControls(key, {
    turn: (x, y) => { player.yaw += x; player.pitch = clamp(player.pitch + y, -1.54, 1.54); player.look(); },
    use: (on) => { game.use(on); if (on) hudT = 0; },
    tap: (x, y) => { game.tap((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2); hudT = 0; },
  });
  $('#prompt').onclick = () => { sound.start(); if (player.held) drop(); else if (hover) toggle(hover); hudT = 0; };
  document.addEventListener('visibilitychange', () => sound.pause(document.hidden));

  const pace = new Pace(Math.min(devicePixelRatio, GPU.weak ? 1 : 1.5), LITE ? 0.55 : 0.7);
  const resize = () => { const quality = pace.quality, w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; renderer.setPixelRatio(1); renderer.setSize(Math.round(w * quality), Math.round(h * quality), false); camera.aspect = w / h;
    const d = Math.PI / 180, half = Math.max(Math.tan(36 * d), Math.min(Math.tan(46 * d), Math.tan(26 * d) / camera.aspect)); camera.fov = (2 * Math.atan(half)) / d;   // upright phones see taller, not narrower
    nozzle.position.x = Math.min(0.2, 0.38 * half * camera.aspect * 0.72); camera.updateProjectionMatrix(); pipe.resize(w * quality, h * quality); };
  addEventListener('resize', resize); resize(); paint();

  // Too slow even with fewer pixels: before play just restart with the lighter picture, later ask first.
  const offer = () => { if (!S.playing) lighten(); else if (!offered) { offered = true; $('#slow').hidden = false; setTimeout(() => { $('#slow').hidden = true; }, 20000); } };
  $('#slow').onclick = lighten;

  let last = performance.now(), bd = 0, offered = false; S.cpu = 0; S.ms = 16;
  const frame = (time) => {
    const ms = time - last, real = Math.min(0.1, ms / 1000); last = time; if (real <= 0) return;
    const t0 = performance.now(); tick(Math.min(1 / 30, real) * (S.slow ? 0.25 : 1)); S.cpu += (performance.now() - t0 - S.cpu) * 0.05; pipe.render(real);
    S.ms += (Math.min(ms, 3000) - S.ms) * 0.05;
    if (!document.hasFocus()) pace.clear(); else if (pace.frame(ms, time)) resize();
    if (pace.stuck && CAN_LIGHTEN) offer();
    sound.under(pipe.under); sound.set('jet', (PIPE ? now.valve : taps.loud * 0.7) * 0.22); sound.set('hose', S.lmb && S.tool === 1 ? 0.22 : 0); sound.set('rush', clamp(now.door * 0.9 * (sim.level < 2.1 ? 1 : 0.2), 0, 1)); sound.set('slosh', clamp(sim.activity * 0.7, 0, 0.5)); sound.set('drain', now.drain * (sim.volume > 0.05 ? 0.5 : 0));
    if ((hudT -= real) < 0 && S.playing) { hudT = 0.12; bd = sim.meanDepth * 100; $('#level b').textContent = Math.round(bd); hover = S.tool === 1 && S.lmb && !S.touch ? null : game.looked(); const h = S.tool === 0 && !player.held && (S.touch || !hover) ? game.aim()?.body : null;
      $('#prompt').textContent = hover ? (S.touch ? '' : 'E: ') + { pipe: S.pipe ? 'Close the valve' : 'Open the valve', drain: S.drain ? 'Plug the drain' : 'Open the drain', train: `${S.train ? 'Stop' : 'Start'} the train`, bell: 'Ring the bell', cell: CELL?.say[+S.cell], door: `${S.door ? 'Close' : 'Open'} the ${gate}`, ...Object.fromEntries(FIXTURES.map((f) => [f.id, f.say[+S[f.id]]])) }[hover] : player.held ? (S.touch ? 'Put down' : 'Right-click to throw') : h && !S.touch ? 'Hold to carry' : '';
      $('#use').textContent = player.held ? 'Throw' : VERBS[S.tool]; $('#use').classList.toggle('idle', S.tool === 0 && !player.held && !h); $('#dive').hidden = !player.swim; $('#up').textContent = player.swim ? 'Up' : 'Jump'; }
  };
  renderer.setAnimationLoop(frame);
  window.flood = { S, key, sim, phys, player, drops, pipe, gpu, camera, renderer, scene, room, tick, toggle, pick, reset, splashAt: game.splashAt, frame, game, quality: () => pace.quality };
  $('#status').textContent = 'No goals and no timer. Flood it, drain it, throw things in it.'; $('#play').hidden = $('#keys').hidden = $('#thumbs').hidden = false; if (!S.touch) $('#play').focus();
}

boot().catch((e) => { console.error(e); $('#status').textContent = e.message; });
