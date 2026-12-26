// Runs inside the page, before the game. Time only moves when a tool says so and chance is
// seeded, so the same build gives the same water and the same picture every time.
(() => {
  window.seed = (s) => { Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  window.requestAnimationFrame = () => 0;
  window.seed(1);
  const DT = 1 / 45, T = (window.tool = {});

  // A clean start, the same whatever ran before.
  T.fresh = (s = 7) => {
    const f = window.flood; document.querySelector('#cover').style.display = 'none';
    delete f.player.step; Object.assign(f.S, { playing: true, noLock: true, lmb: false, look: false }); for (const k in f.key) f.key[k] = false;
    Object.assign(f.player, { yaw: T.start.yaw, pitch: T.start.pitch }); f.player.look(); f.gpu.stepM.uniforms.uTime.value = 0; f.pick(0); window.seed(s); f.reset();
  };
  T.go = (seconds) => { for (let i = Math.round(seconds / DT); i > 0; i--) window.flood.tick(DT); };
  T.look = (x, y, z, yaw, pitch) => { const f = window.flood; f.player.step = () => { f.camera.position.set(x, y, z); f.camera.rotation.set(pitch, yaw, 0, 'YXZ'); }; f.player.step(); };
  // Raises the water evenly, much faster than the door would.
  T.fill = (level, seconds) => {
    const { sim } = window.flood, n = Math.round(seconds / DT), NX = sim.h.length / (sim.u.length - sim.h.length);
    for (let k = 1; k <= n; k++) { for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor && sim.b[c] < 5) sim.h[c] = Math.max(sim.h[c], (level * k) / n - sim.b[c]); window.flood.tick(DT); }
  };
  T.picture = () => {
    const f = window.flood, i = f.renderer.info; f.camera.updateMatrixWorld();
    // Brightness, reflection height and drips on the lens settle over a second or two of play. Let them.
    for (let k = 0; k < 3; k++) f.pipe.render(1);
    i.autoReset = false; i.reset(); f.pipe.render(DT); i.autoReset = true;
    const cost = { triangles: i.render.triangles, calls: i.render.calls };
    const url = f.renderer.domElement.toDataURL('image/png'), c = document.createElement('canvas'); c.width = 64; c.height = 40;
    const g = c.getContext('2d'); g.drawImage(f.renderer.domElement, 0, 0, 64, 40); const d = g.getImageData(0, 0, 64, 40).data, l = [];
    for (let i = 0; i < d.length; i += 4) l.push((d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255);
    const mean = l.reduce((a, b) => a + b) / l.length; return { url, cost, mean, spread: Math.sqrt(l.reduce((a, b) => a + (b - mean) ** 2, 0) / l.length) };
  };
  T.sizes = () => Object.fromEntries(window.flood.phys.bodies.map((b) => [b.name, b.half.toArray().map((v) => Math.round(v * 1e4) / 1e4)]));
  // Can everything the room lets you throw be built here?
  T.toss = (names) => names.map((name) => { try { const p = window.flood.room.prop(name); p.mesh.removeFromParent(); return [name, p.half.toArray().map((v) => Math.round(v * 1e4) / 1e4)]; } catch (e) { return [name, null, e.message]; } });

  // The middle of the solid part. Leaves and handles are only looks and may poke into a wall.
  T.middle = (b) => { const c = b.pos.clone().set(0, 0, 0), p = b.pos.clone(); for (const s of b.samples) c.addScaledVector(p.set(s.x, s.y, s.z), s.f); return c.applyQuaternion(b.quat).add(b.pos); };

  // The highest the ceiling gets at this spot.
  T.roof = (x, z) => { const { well: W, room: R, top } = T.rules; return W && !(x > W.x0 - 0.3 && z > W.z0 - 0.3) ? R.h : top; };

  // The loop the player really gets: the Play button, frames, slow motion, and the figures on screen.
  T.frames = () => {
    const f = window.flood, $ = (s) => document.querySelector(s), clock = f.gpu.stepM.uniforms.uTime; T.fresh(); f.S.playing = false; $('#cover').style.display = '';
    $('#play').click(); if (!f.S.playing || $('#hud').hidden || !$('#cover').classList.contains('off')) return 'the Play button does not start the game';
    let now = performance.now() + 1000; const run = (n) => { const t = clock.value; for (let i = 0; i < n; i++) f.frame((now += 20)); return clock.value - t; };
    run(3); const normal = run(50); f.toggle('slow'); const slow = run(50); f.toggle('slow');
    if (Math.abs(normal - 1) > 0.05) return `one second of frames moves the game by ${normal.toFixed(2)} s`; if (Math.abs(slow - 0.25) > 0.02) return `slow motion runs at ${slow.toFixed(2)} of normal speed, not 0.25`;
    f.toggle('door'); run(150); const shown = Number($('#level b').textContent), real = f.sim.meanDepth * 100; if (!(shown > 0) || Math.abs(shown - real) > 6) return `the screen says ${$('#level b').textContent} cm, the water is ${real.toFixed(0)} cm deep`;
    return T.screen();
  };
  // Buttons that are cut off or lie on top of each other.
  T.screen = () => {
    const list = [...document.querySelectorAll('#hud button, #touch button, #level')].filter((b) => b.getClientRects().length && b.textContent.trim()).map((b) => [b.textContent.trim().slice(0, 20), b.getBoundingClientRect(), getComputedStyle(b).borderRadius === '50%']);
    const out = list.find(([, r]) => r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1); if (out) return `"${out[0]}" is partly off the screen at ${innerWidth}x${innerHeight}`;
    const round = (p, q) => Math.hypot(p.x + p.width / 2 - q.x - q.width / 2, p.y + p.height / 2 - q.y - q.height / 2) > (p.width + q.width) / 2;
    for (const [i, [a, p, c]] of list.entries()) for (const [b, q, d] of list.slice(i + 1)) if (!(c && d && round(p, q)) && Math.min(p.right, q.right) - Math.max(p.left, q.left) > 2 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 2) return `"${a}" and "${b}" overlap at ${innerWidth}x${innerHeight}`;
    return null;
  };
  T.mouse = (el, type, button = 0) => (typeof el === 'string' ? document.querySelector(el) : el).dispatchEvent(new MouseEvent(type, { button, bubbles: true }));

  // What must hold at any moment, whatever the player does.
  T.wrong = () => {
    const { sim, phys, player, S, drops } = window.flood, { room: R, end, top, max, taps } = T.rules;
    let low = 0; for (const v of sim.h) { if (!Number.isFinite(v)) return 'the water has invalid numbers'; if (v < low) low = v; }
    if (low < 0) return `negative water depth ${low}`;
    if (sim.level > max + 0.08) return `water level ${sim.level.toFixed(2)} is above the maximum of ${max}`;
    if (drops.n > 9000) return `too many drops: ${drops.n}`;
    for (const b of phys.bodies) {
      if (![b.pos.x, b.pos.y, b.pos.z].every(Number.isFinite)) return `${b.name} has an invalid position`;
      T.last = b; const { x, y, z } = T.middle(b), at = `${b.name} at ${[x, y, z].map((v) => v.toFixed(2)).join(', ')}`;
      const { x: vx, y: vy, z: vz } = b.rb.linvel(), fast = Math.hypot(vx, vy, vz);
      if (!(fast < 25)) return `${at} flies at ${fast.toPrecision(3)} m/s`;
      if (x < R.x0 - 0.05 || x > end + 0.05 || z < R.z0 - 0.05 || z > R.z1 + 0.05) return `${at} left the room`;
      if (y < -0.1 || y > T.roof(x, z) + 0.05) return `${at} is outside the floor or the ceiling`;
      if (x > R.x1 + 0.1 && (z < T.rules.door[0] - 0.05 || z > T.rules.door[1] + 0.05)) return `${at} is inside the wall beside the door`;
    }
    if (phys.escaped) return `${phys.escaped} objects fell out of the world and were put back`;
    const p = player.rb.translation(); if (![p.x, p.y, p.z].every(Number.isFinite) || p.x < R.x0 || p.x > end || p.z < R.z0 || p.z > R.z1 || p.y < 0 || p.y > top) return `the player is outside the room at ${[p.x, p.y, p.z].map((v) => v.toFixed(2)).join(', ')}`;
    if (taps.length && S.pipe !== taps.some((t) => S[t])) return 'the switch for all taps disagrees with the taps';
    return null;
  };
  // Where every thing was during the last second, to see how one got to a place where it must not be.
  const PAST = 30, trail = new Map();
  const follow = (t) => {
    const f = window.flood, p = f.player.rb.translation(), n = (v) => +v.toFixed(2);
    for (const b of f.phys.bodies) {
      const list = trail.get(b) ?? []; trail.set(b, list); if (list.length >= PAST) list.shift();
      const v = b.rb.linvel(), how = [b.spawned && 'thrown', f.player.held === b && 'held'].filter(Boolean).join(' ');
      list.push([t.toFixed(2), b.pos.toArray().map(n), [v.x, v.y, v.z].map(n), how, [p.x, p.y, p.z].map(n)]);
    }
  };
  // Plays at random through the real keyboard and mouse handlers.
  T.play = (s, seconds) => {
    const f = window.flood; T.fresh(s); const rest = f.sim.h.slice(), was = JSON.stringify(T.switches()), log = [], R = (trail.clear(), Math.random), view = document.querySelector('#view');
    const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code })), { mouse } = T;
    const acts = [['door', () => key('keydown', 'KeyF'), 2], ['pipe', () => key('keydown', 'KeyP'), 2], ['drain', () => key('keydown', 'KeyG'), 2], ['use', () => key('keydown', 'KeyE'), 2], ['slow', () => key('keydown', 'KeyT'), 1], ['reset', () => key('keydown', 'KeyR'), 0.4],
      ['tool', () => key('keydown', `Digit${1 + ((R() * 4) | 0)}`), 4], ['press', () => mouse(view, 'mousedown'), 6], ['release', () => mouse(window, 'mouseup'), 4], ['throw', () => mouse(view, 'mousedown', 2), 2],
      ['turn', () => { f.player.yaw += (R() - 0.5) * 3; f.player.pitch = (R() - 0.6) * 1.6; f.player.look(); }, 8], ...['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space', 'KeyC', 'ShiftLeft'].map((k) => [k, () => key(f.key[k] ? 'keyup' : 'keydown', k), 2])];
    const total = acts.reduce((a, b) => a + b[2], 0); f.S.touch = false;
    for (let i = 0, n = Math.round(seconds / DT); i < n; i++) {
      if (i % 12 === 0) { let r = R() * total; const a = acts.find((q) => (r -= q[2]) < 0) ?? acts[0]; log.push(`${(i * DT).toFixed(1)}s ${a[0]}`); a[1](); }
      f.tick(DT); follow(i * DT);
      if (i % 5 === 0) { const w = T.wrong(); if (w) return { wrong: w, at: +(i * DT).toFixed(2), last: log.slice(-6), trail: trail.get(T.last) }; }
    }
    mouse(window, 'mouseup'); for (const k in f.key) f.key[k] = false; f.S.lmb = false; f.reset();
    if (f.sim.h.some((v, c) => Math.abs(v - rest[c]) > 1e-6)) return { wrong: 'reset does not bring the water back' };
    if (JSON.stringify(T.switches()) !== was) return { wrong: `reset leaves the switches at ${JSON.stringify(T.switches())}, they start at ${was}` };
    const off = f.phys.bodies.find((b) => b.spawned || Math.hypot(...b.home.pos.map((v, k) => v - b.pos.getComponent(k))) > 1e-3); if (off) return { wrong: `reset does not put ${off.name} back` };
    return null;
  };
  T.switches = () => { const { S } = window.flood; return Object.fromEntries(['pipe', 'door', 'drain', 'slow', ...['train', 'cell'].filter((k) => k in S), ...T.rules.taps].map((k) => [k, S[k]])); };
})();
