// Starts a room and puts it on the page: graphics, buttons, keys, mouse and touch, and the frame loop.
// What happens in the room is in game.js.
import * as THREE from 'three';
import { ROOM_ID, ROOM_NAME, PIPE, menuURL, NAMES, FIXTURES, PROBE, CELL, LIQUIDS, clamp } from './config.js';
import { LIQUIDS as MENU } from './liquids.js';
import { floodify } from './shared.js';
import { WaterSim } from './water-sim.js';
import { WaterGPU } from './water-gpu.js';
import { Physics } from './physics.js';
import { Pipeline } from './pipeline.js';
import { captureEnvironment } from './kit.js';
import { Sound } from './audio.js';
import { TOUCH, LITE, GPU, CAN_LIGHTEN, lighten } from './device.js';
import { Pace } from './pace.js';
import { Monitor } from './monitor.js';
import { touchControls } from './touch.js';
import { createGame } from './game.js';
import { coatThings } from './coat.js';
import { SpigotView } from './spigot-view.js';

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

  // endless water bucket in the player's hand
  const bucket = new THREE.Group(), bucketBody = new THREE.Group();
  const bm = floodify(new THREE.MeshStandardMaterial({ color: 0x9aa4ac, metalness: 0.78, roughness: 0.34 }), { porous: 0 });
  const bw = floodify(new THREE.MeshStandardMaterial({ color: 0x163842, roughness: 0.04, metalness: 0.28 }), { porous: 0 });
  const bg = floodify(new THREE.MeshStandardMaterial({ color: 0x9c6b3e, roughness: 0.72 }), { porous: 0 });
  const prof = [
    [0, -0.1], [0.072, -0.1], [0.074, -0.094], [0.073, -0.088],
    [0.081, -0.025], [0.083, -0.02], [0.082, -0.015],
    [0.091, 0.045], [0.093, 0.05], [0.092, 0.055],
    [0.098, 0.094], [0.103, 0.098], [0.102, 0.103], [0.096, 0.103], [0.093, 0.098],
    [0.091, 0.085], [0.068, -0.092], [0, -0.092],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  bucketBody.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 32), bm));
  const surface = new THREE.Mesh(new THREE.CircleGeometry(0.089, 24), bw);
  surface.rotation.x = -Math.PI / 2; surface.position.y = 0.074; bucketBody.add(surface);
  for (const s of [-1, 1]) {
    const lug = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.022, 0.016), bm);
    lug.position.set(s * 0.099, 0.088, 0); bucketBody.add(lug);
  }
  const bail = new THREE.Group(); bail.position.set(0, 0.09, 0); bail.rotation.x = 1.95;
  bail.add(new THREE.Mesh(new THREE.TorusGeometry(0.104, 0.0036, 8, 24, Math.PI), bm));
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.062, 12), bg);
  grip.rotation.z = Math.PI / 2; grip.position.y = 0.104; bail.add(grip);
  bucketBody.add(bail);
  const bucketLip = new THREE.Object3D(); bucketLip.position.set(-0.045, 0.098, -0.087); bucketBody.add(bucketLip);
  bucket.add(bucketBody); bucket.position.set(0.25, -0.22, -0.46); camera.add(bucket);
  const bucketCtl = {
    lip: bucketLip,
    pose(k) {
      const e = k * k * (3 - 2 * k);
      bucketBody.position.set(-0.04 * e, 0.05 * e, -0.04 * e);
      bucketBody.rotation.set(0.16 - 1.02 * e, 0, 0.06 + 0.52 * e);
      surface.position.y = 0.074 + 0.014 * e;
      surface.scale.setScalar(1 + 0.025 * e);
    },
  };
  bucketCtl.pose(0);

  const game = createGame({ sim, phys, room, camera, sound, nozzle, bucket: bucketCtl, changed: () => paint(), refine: (...line) => view.refine(...line) }), { S, key, now, player, drops, taps, toggle, pick, fill, drop } = game;
  const view = new SpigotView(scene, camera, game.spigots, room, renderer);
  const pipe = new Pipeline(renderer, scene, camera, sim, drops); pipe.setEnv(cube.texture); if (room.glass) pipe.setGlass(room.glass);
  const tick = (dt) => {
    game.tick(dt); view.step(S.tool); coatThings(phys.bodies);
    gpu.update(dt, [drops.splats, phys.splats]);
  };
  const reset = () => { game.reset(); gpu.clear(); };

  // --- interface
  const TOOLS = ['Hands', 'Hose', 'Splash', 'Toss', 'Bucket', 'Tap'], VERBS = ['Grab', 'Spray', 'Splash', 'Toss', 'Pour', 'Place'],
    SW = [['F', NAMES.door[0], 'door', NAMES.door[1]], ['P', NAMES.pipe[0], 'pipe', NAMES.pipe[1]], ['G', 'Floor drain', 'drain', 'Drain'], ['T', 'Slow motion', 'slow', 'Slow'], ['R', 'Reset', () => reset(), 'Reset'], ['M', 'Other rooms', () => { location.href = menuURL(); }, 'Rooms'],
    ['I', 'Performance', () => monitor.toggle(), 'Stats']];
  const btn = (box, k, label, fn, short = label) => { const b = document.createElement('button'); b.innerHTML = `<kbd>${k}</kbd><span class="long">${label}</span><span class="short">${short}</span>`; b.onclick = () => { fn(); b.blur(); }; box.append(b); return b; };
  const tb = TOOLS.map((t, i) => btn($('#tools'), i + 1, t, () => pick(i))), sb = SW.map(([k, l, p, s]) => btn($('#switches'), k, l, () => (typeof p === 'string' ? toggle(p) : p()), s));
  // On a phone the row of switches is full, so there it has a button of its own.
  sb.at(-1).id = 'perf'; $('#stats').onclick = () => monitor.toggle();
  const monitor = new Monitor(renderer, $('#monitor'), [sb.at(-1), $('#stats')], () => ({ things: phys.bodies.length, drops: drops.n }));
  // Always in the order of liquids.js, water first, whatever the room floods with.
  const menu = MENU.map((m) => LIQUIDS.findIndex((l) => l.id === m.id));
  const lb = menu.map((i) => {
    const l = LIQUIDS[i];
    const b = document.createElement('button'); b.innerHTML = `<i style="background:${l.swatch}"></i><span>${l.name}</span>`;
    b.setAttribute('aria-label', l.name); b.onclick = () => { fill(i); b.blur(); }; $('#liquids').append(b); return b;
  });
  const paint = () => {
    lb.forEach((b, i) => b.setAttribute('aria-pressed', menu[i] === S.liquid));
    const L = LIQUIDS[S.liquid], plain = L.id === 'water'; bw.color.set(plain ? 0x163842 : L.swatch); bw.metalness = plain ? 0.28 : 0;
    tb.forEach((b, i) => { b.disabled = !game.usable(i); b.setAttribute('aria-pressed', i === S.tool); });
    sb.forEach((b, i) => { b.disabled = game.shut(SW[i][2]); }); sb.forEach((b, i) => typeof SW[i][2] === 'string' && b.setAttribute('aria-pressed', S[SW[i][2]])); nozzle.visible = S.tool === 1; bucket.visible = S.tool === 4; hudT = 0; };
  const gate = NAMES.door[1].toLowerCase();
  let hudT = 0, hover = null;

  // --- input
  const TURN = { Minus: -0.1, NumpadSubtract: -0.1, Equal: 0.1, NumpadAdd: 0.1 };
  addEventListener('keydown', (e) => {
    if (S.playing && TURN[e.code] && !e.metaKey && !e.ctrlKey) { game.turn(TURN[e.code]); return; }   // held down, it goes on
    if (e.repeat || e.metaKey) return; key[e.code] = true; if (!S.playing) { if (e.code === 'Enter' && !$('#play').hidden) play(); return; }
    if (e.code === 'KeyQ') fill(menu.at((menu.indexOf(S.liquid) + (e.shiftKey ? -1 : 1)) % menu.length));
    if (/^Digit[1-6]$/.test(e.code)) pick(+e.code[5] - 1); const m = { KeyF: 'door', KeyP: 'pipe', KeyG: 'drain', KeyT: 'slow' }[e.code]; if (m) toggle(m);
    if (e.code === 'KeyX') game.unscrew();
    if (e.code === 'KeyE') { const it = game.looked(); if (it) toggle(it); } if (e.code === 'KeyL' && !$('#slow').hidden) lighten(); if (e.code === 'KeyR') reset(); if (e.code === 'KeyI') monitor.toggle(); if (e.code === 'KeyM') location.href = menuURL(); if (e.code === 'Space') e.preventDefault();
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
  // With Shift the wheel turns the tap one looks at. A Mac then scrolls sideways. A trackpad sends many small
  // moves, a mouse wheel few large ones: those all count, of the small ones no more than some 14 a second.
  let turned = 0;
  addEventListener('wheel', (e) => {
    if (!S.playing) return; const by = e.deltaY || e.deltaX; let i = S.tool; if (!by) return;
    if (e.shiftKey && game.turn(0)) {
      if (Math.abs(by) < 40 && e.timeStamp - turned < 70) return;
      turned = e.timeStamp; game.turn(by < 0 ? 0.1 : -0.1); return;
    }
    do i = (i + (by > 0 ? 1 : TOOLS.length - 1)) % TOOLS.length; while (!game.usable(i));
    pick(i);
  }, { passive: true });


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
    nozzle.position.x = Math.min(0.2, 0.38 * half * camera.aspect * 0.72);
    bucket.position.x = Math.min(0.25, 0.46 * half * camera.aspect * 0.68);
    camera.updateProjectionMatrix(); pipe.resize(w * quality, h * quality); };
  addEventListener('resize', resize); resize(); paint();

  // Too slow even with fewer pixels: before play just restart with the lighter picture, later ask first.
  const offer = () => { if (!S.playing) lighten(); else if (!offered) { offered = true; $('#slow').hidden = false; setTimeout(() => { $('#slow').hidden = true; }, 20000); } };
  $('#slow').onclick = lighten;

  let last = performance.now(), bd = 0, offered = false; S.cpu = 0; S.ms = 16;
  const frame = (time) => {
    const ms = time - last, real = Math.min(0.1, ms / 1000); last = time; if (real <= 0) return;
    monitor.begin();
    const t0 = performance.now(); tick(Math.min(1 / 30, real) * (S.slow ? 0.25 : 1));
    const t1 = performance.now(); S.cpu += (t1 - t0 - S.cpu) * 0.05; pipe.render(real);
    monitor.end(ms, t1 - t0, performance.now() - t1);
    S.ms += (Math.min(ms, 3000) - S.ms) * 0.05;
    if (!document.hasFocus()) pace.clear(); else if (pace.frame(ms, time)) resize();
    if (pace.stuck && CAN_LIGHTEN) offer();
    sound.under(pipe.under); sound.set('jet', (PIPE ? now.valve : taps.loud * 0.7) * 0.22); sound.set('tap', game.spigots.loud * 0.2); sound.set('leak', game.seams.loud * 0.2); sound.set('hose', S.lmb && S.tool === 1 ? 0.22 : 0); sound.set('pour', S.lmb && S.tool === 4 && now.bucket > 0.15 ? 0.28 * now.bucket : 0); sound.set('rush', clamp(now.door * 0.9 * (sim.level < 2.1 ? 1 : 0.2), 0, 1)); sound.set('slosh', clamp(sim.activity * 0.7, 0, 0.5)); sound.set('drain', now.drain * (sim.volume > 0.05 ? 0.5 : 0));
    if ((hudT -= real) < 0 && S.playing) { hudT = 0.12; bd = sim.meanDepth * 100; $('#level b').textContent = Math.round(bd); hover = (S.tool === 1 || S.tool === 4) && S.lmb && !S.touch ? null : game.looked(); const h = S.tool === 0 && !player.held && (S.touch || !hover) ? game.aim()?.body : null;
      const tap = hover === 'spigot' && game.spigots.at, { aim } = game.spigots, bad = !!aim && !aim.ok;
      const says = hover && { pipe: S.pipe ? 'Close the valve' : 'Open the valve', drain: S.drain ? 'Plug the drain' : 'Open the drain',
        train: `${S.train ? 'Stop' : 'Start'} the train`, bell: 'Ring the bell', helm: 'Spin the wheel', cell: CELL?.say[+S.cell],
        door: `${S.door ? 'Close' : 'Open'} the ${gate}`, ...Object.fromEntries(FIXTURES.map((f) => [f.id, f.say[+S[f.id]]])),
        spigot: tap && `${tap.target ? 'Close' : 'Open'} the tap (${Math.round(tap.target * 100)} %)` }[hover];
      const act = says ? (S.touch ? '' : 'E: ') + says : player.held ? (S.touch ? 'Put down' : 'Right-click to throw') : h && !S.touch ? 'Hold to carry' : '';
      $('#prompt').textContent = [act, bad && aim.why].filter(Boolean).join(' · ');
      $('#use').textContent = player.held ? 'Throw' : tap && S.tool === 5 ? 'Remove' : VERBS[S.tool];
      $('#use').classList.toggle('idle', S.tool === 0 ? !player.held && !h : S.tool === 5 && !tap && !aim?.ok); $('#dive').hidden = !player.swim; $('#up').textContent = player.swim ? 'Up' : 'Jump'; }
  };
  renderer.setAnimationLoop(frame);
  window.flood = { S, key, sim, phys, player, drops, pipe, gpu, camera, renderer, scene, room, tick, toggle, pick, reset, splashAt: game.splashAt, frame, game, view, quality: () => pace.quality };
  $('#status').textContent = 'No goals and no timer. Flood it, drain it, throw things in it.'; $('#play').hidden = $('#keys').hidden = $('#thumbs').hidden = false; if (!S.touch) $('#play').focus();
}

boot().catch((e) => { console.error(e); $('#status').textContent = e.message; });
