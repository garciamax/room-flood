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
    delete f.player.step; Object.assign(f.S, { playing: true, noLock: true, lmb: false, look: false, touch: false }); for (const k in f.key) f.key[k] = false;
    Object.assign(f.player, { yaw: T.start.yaw, pitch: T.start.pitch }); f.player.look(); f.gpu.stepM.uniforms.uTime.value = 0; f.pick(0); window.seed(s); f.game.fill(0); f.reset();
    f.view?.step(f.S.tool);                        // the taps that were there are gone from the picture too
    if (f.sim.filling) f.sim.filling.t = 1;         // not still fading from what was there before
    for (const b of f.phys.bodies) b.skin?.colour.value.set(0, 0, 0, 0);
    f.gpu.tint(); f.gpu.dry = false; f.room.ring?.(0); if (f.room.valve) f.room.valve.rotation.z = 0;
    f.pipe.was = f.pipe.under = false; f.pipe.mirrorY = 0; f.pipe.finalM.uniforms.uDrip.value = 0;
    f.pipe.cu.uFrame.value = 0;                     // the grain of the picture moves with every frame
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
    // The cost is that of a frame in which something moved, so that the shadows are drawn and counted too.
    if (f.pipe.shadows) f.pipe.shadows.n = -1;
    i.autoReset = false; i.reset(); f.pipe.render(DT); i.autoReset = true;
    const cost = { triangles: i.render.triangles, calls: i.render.calls };
    const url = f.renderer.domElement.toDataURL('image/png'), c = document.createElement('canvas'); c.width = 64; c.height = 40;
    const g = c.getContext('2d'); g.drawImage(f.renderer.domElement, 0, 0, 64, 40); const d = g.getImageData(0, 0, 64, 40).data, l = [];
    for (let i = 0; i < d.length; i += 4) l.push((d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255);
    const mean = l.reduce((a, b) => a + b) / l.length; return { url, cost, mean, spread: Math.sqrt(l.reduce((a, b) => a + (b - mean) ** 2, 0) / l.length) };
  };
  // One moment of a flood, taken out of the game and put back into another version of it. That version then draws
  // the same water, however differently it would have moved it: what is left to compare is how the water looks.
  const LAYERS = ['h', 'u', 'w', 'foam', 'wet', 'disp'], LEVELS = ['door', 'drain', 'level', 'meanDepth', 'volume', 'activity'];
  const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k]]));
  const text = (a) => {
    const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = '';
    for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
    return btoa(s);
  };
  const floats = (t) => new Float32Array(Uint8Array.from(atob(t), (c) => c.charCodeAt(0)).buffer);
  T.eye = () => { const { position: p, rotation: r } = window.flood.camera; return [p.x, p.y, p.z, r.y, r.x]; };
  // Where everything stands before anything moves. A thawed moment has its things where the other version had them, so
  // a thing that was put elsewhere does not show there.
  const near = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-4);
  T.plan = () => {
    const { phys, sim, player } = window.flood, flat = (r) => (Array.isArray(r) ? [...r] : [r ?? 0]);
    T.fresh(); const p = player.rb.translation(); let floor = 0; sim.b.forEach((v, i) => { floor += v * ((i % 997) + 1); });
    return { things: phys.bodies.map((b) => [b.name, [...b.home.pos, ...flat(b.home.rot)]]), player: [p.x, p.y, p.z, player.yaw, player.pitch], floor: [floor / 1e6] };
  };
  T.replaced = (was) => {
    const now = T.plan(), out = [];
    now.things.forEach(([name, at], i) => { const q = was.things[i]; if (!q || q[0] !== name || !near(q[1], at)) out.push(name); });
    if (now.things.length < was.things.length) out.push('something is gone');
    if (!near(was.player, now.player)) out.push('the player'); if (!near(was.floor, now.floor)) out.push('the floor under the water');
    return [...new Set(out)];
  };
  T.freeze = () => {
    const { sim, drops, phys, game, S, gpu } = window.flood, { train, bell, hooks, cell, taps, now } = game;
    return {
      time: gpu.stepM.uniforms.uTime.value, now: { ...now }, on: T.switches(), open: [...taps.open],
      eye: T.eye(),
      layers: Object.fromEntries(LAYERS.map((k) => [k, text(sim[k])])), levels: pick(sim, LEVELS),
      cups: sim.cups.map((u) => pick(u, ['sunk', 'spill', 'wet'])),
      drops: text(drops.d.slice(0, drops.n * 10)),
      bodies: phys.bodies.map((b) => [b.name, b.pos.toArray(), b.quat.toArray(), b.wet]),
      train: train && { s: train.s, on: train.cars.map((c) => c.on) }, lean: bell?.lean, hooks: hooks?.list.map((h) => !!h.joint), cell: cell?.angle, tool: S.tool,
    };
  };
  // Returns why it cannot be done: a room with other things in it, or of another size, has no place for this moment.
  T.thaw = (m) => {
    T.fresh(); const f = window.flood, { sim, drops, phys, game, gpu, S } = f, { train, bell, hooks, cell, taps, now } = game;
    const layers = Object.entries(m.layers).map(([k, t]) => [k, floats(t)]), clock = gpu.stepM.uniforms.uTime;
    if (layers.some(([k, a]) => a.length !== sim[k].length) || m.cups.length !== sim.cups.length) return 'the room has another size';
    if (m.bodies.map((b) => b[0]).join() !== phys.bodies.map((b) => b.name).join()) return 'there are other things in the room';
    const put = () => {
      for (const [k, a] of layers) sim[k].set(a);
      Object.assign(sim, m.levels); m.cups.forEach((u, i) => Object.assign(sim.cups[i], u));
      const d = floats(m.drops); drops.d.set(d); drops.n = d.length / 10;
      m.bodies.forEach(([, p, q, wet], i) => {
        const b = phys.bodies[i], still = { x: 0, y: 0, z: 0 };
        b.rb.setTranslation({ x: p[0], y: p[1], z: p[2] }, true); b.rb.setRotation({ x: q[0], y: q[1], z: q[2], w: q[3] }, true);
        b.rb.setLinvel(still, true); b.rb.setAngvel(still, true); b.wet = wet; phys.sync(b);
      });
    };
    Object.assign(S, m.on, { tool: m.tool }); Object.assign(now, m.now); taps.open = [...m.open]; clock.value = m.time;
    if (train) { train.s = m.train.s; train.cars.forEach((c, i) => { c.on = m.train.on[i]; }); }
    if (bell) bell.lean = m.lean;
    if (hooks) m.hooks?.forEach((on, i) => { if (!on) hooks.off(hooks.list[i]); });
    if (cell && m.cell) { cell.locked = false; cell.angle = m.cell; }
    // A step of next to no time puts gates, taps and wheels where they belong. Then everything goes back in its place.
    put(); T.look(...m.eye); game.tick(1e-6); put(); drops.splats.length = phys.splats.length = 0; sim.pack();
    // The finest ripples live on the graphics card. They grow anew, the same way every time, with some rain on them.
    gpu.clear(); clock.value = m.time - 1; window.seed(11);
    const { x0, x1, z0, z1 } = T.rules.room, R = Math.random;
    for (let i = 0; i < 45; i++) {
      clock.value += DT; const rain = [];
      for (let k = 0; k < 12; k++) rain.push(x0 + R() * (x1 - x0), z0 + R() * (z1 - z0), 0.03, -0.003);
      gpu.update(DT, [rain]);
    }
    clock.value = m.time; return null;
  };
  // Draws the moment that is there now, and later the same one again. Returns the percent of pixels that differ by more
  // than 2 of 255 steps: what was played in between has left something behind that T.fresh does not clear.
  let marked = null;
  const redraw = async () => {
    const why = T.thaw(marked.moment); if (why) throw new Error(why);
    const i = new Image(); i.src = T.picture().url; await i.decode();
    const g = new OffscreenCanvas(i.width, i.height).getContext('2d'); g.drawImage(i, 0, 0);
    return g.getImageData(0, 0, i.width, i.height).data;
  };
  T.mark = async () => { marked = { moment: T.freeze() }; marked.was = await redraw(); };
  T.marked = async () => {
    const { was } = marked, now = await redraw(); let n = 0;
    for (let i = 0; i < was.length; i += 4) if ([0, 1, 2].some((k) => Math.abs(was[i + k] - now[i + k]) > 2)) n++;
    return (n / (was.length / 4)) * 100;
  };
  T.sizes = () => Object.fromEntries(window.flood.phys.bodies.map((b) => [b.name, b.half.toArray().map((v) => Math.round(v * 1e4) / 1e4)]));
  // Can everything the room lets you throw be built here?
  T.toss = (names) => names.map((name) => { try { const p = window.flood.room.prop(name); p.mesh.removeFromParent(); return [name, p.half.toArray().map((v) => Math.round(v * 1e4) / 1e4)]; } catch (e) { return [name, null, e.message]; } });
  // Half sizes plus triangle and mesh counts for each prop, so authors know budgets before placing dozens.
  T.measure = (names) => names.map((name) => {
    try {
      const p = window.flood.room.prop(name); let tris = 0, meshes = 0;
      p.mesh.traverse((o) => { if (o.isMesh && o.parent?.name !== 'shapes') { meshes++; tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; } });
      p.mesh.removeFromParent();
      return [name, p.half.toArray().map((v) => Math.round(v * 1e4) / 1e4), Math.round(tris), meshes];
    } catch (e) { return [name, null, 0, 0, e.message]; }
  });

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
    return T.monitor(() => { for (let i = 0; i < 30; i++) f.frame((now += 20)); });
  };
  // The performance monitor: I shows and hides it, its figures are right, and it covers no button.
  T.monitor = (run) => {
    const box = document.querySelector('#monitor'), { info } = window.flood.renderer;
    const press = () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyI' }));
    if (!box.hidden) return 'the performance monitor is on from the start';
    const plain = T.screen(); if (plain) return plain;
    press(); if (box.hidden) return 'I does not show the performance monitor'; run();
    const rows = Object.fromEntries([...box.querySelectorAll('dt')].map((e) => [e.textContent, e.nextSibling.textContent]));
    const fps = Number(rows['Frames per second']), calls = Number(rows['Draw calls']);
    if (fps !== 50) return `the performance monitor says ${fps} frames per second, not 50`;
    if (!(calls > 10)) return `the performance monitor says ${calls} draw calls`;
    const bad = T.screen(); press();
    return bad ?? (box.hidden && info.autoReset ? null : 'I does not turn the performance monitor off');
  };
  // Everything in the menu, by key and by button.
  T.menu = () => {
    const f = window.flood, { S } = f, $ = (s) => document.querySelector(s), panel = $('#panel'), { seams } = f.game; T.fresh(); S.playing = true; S.touch = false;
    const key = (code, type = 'keydown') => window.dispatchEvent(new KeyboardEvent(type, { code, cancelable: true })), by = (box, n) => $(box).children[n];
    const on = (b) => b.getAttribute('aria-pressed') === 'true', seen = (e) => e.getClientRects().length > 0;
    if (!panel.hidden) return 'it is open from the start'; if (!seen($('#sources')) || !seen($('#now'))) return 'the switches or the liquid do not show';
    for (const [n, k, id] of [[0, 'KeyF', 'door'], [1, 'KeyK', 'gaps'], [2, 'KeyP', 'pipe'], [3, 'KeyG', 'drain']]) {
      key(k); if (!S[id] || !on(by('#sources', n))) return `${k} does not turn on ${id}`; by('#sources', n).click(); if (S[id] || on(by('#sources', n))) return `its button does not turn off ${id}`;
    }
    key('KeyK'); if (!Object.values(seams.open).every(Boolean)) return 'the leaky door leaves a gap shut';
    f.reset(); if (S.gaps || on(by('#sources', 1))) return 'a reset leaves the door leaking';
    key('Tab'); key('Tab', 'keyup'); if (panel.hidden) return 'Tab does not open it'; if (!panel.contains($('#sources'))) return 'the switches are not in it';
    const l = $('#liquids').children; l[1].click(); if (!on(l[1]) || on(l[0]) || $('#now span').textContent !== l[1].textContent) return 'a liquid cannot be chosen'; l[0].click();
    by('#more', 0).click(); if (!S.slow) return 'slow motion cannot be turned on'; by('#more', 0).click(); if (panel.hidden) return 'it closes by itself';
    key('Escape'); if (!panel.hidden) return 'Esc does not close it'; if (panel.contains($('#sources'))) return 'the switches stay in it'; T.fresh(); return null;
  };
  // Buttons that are cut off or lie on top of each other.
  T.screen = () => {
    const list = [...document.querySelectorAll('#hud button, #touch button, #level, #monitor')].filter((b) => b.getClientRects().length && b.textContent.trim()).map((b) => [b.textContent.trim().slice(0, 20), b.getBoundingClientRect(), getComputedStyle(b).borderRadius === '50%', b.id === 'monitor']);
    const out = list.find(([, r]) => r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1); if (out) return `"${out[0]}" is partly off the screen at ${innerWidth}x${innerHeight}`;
    const round = (p, q) => Math.hypot(p.x + p.width / 2 - q.x - q.width / 2, p.y + p.height / 2 - q.y - q.height / 2) > (p.width + q.width) / 2;
    for (const [i, [a, p, c]] of list.entries()) for (const [b, q, d] of list.slice(i + 1)) if (!(c && d && round(p, q)) && Math.min(p.right, q.right) - Math.max(p.left, q.left) > 2 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 2) return `"${a}" and "${b}" overlap at ${innerWidth}x${innerHeight}`;
    const tall = list.find(([, r, c, m]) => !c && !m && r.height > 90);
    if (tall) return `"${tall[0]}" is ${Math.round(tall[1].height)} px tall at ${innerWidth}x${innerHeight}`;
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
    const { list = [], aim, most } = window.flood.game.spigots ?? {};
    for (const { pos: p, open, target } of list) {
      const at = `the tap at ${p.toArray().map((v) => v.toFixed(2)).join(', ')}`;
      if (![p.x, p.y, p.z].every(Number.isFinite) || !(open >= 0 && open <= 1 && target >= 0 && target <= 1)) return `${at} has invalid numbers`;
      if (p.x < R.x0 - 0.5 || p.x > end + 0.5 || p.z < R.z0 - 0.5 || p.z > R.z1 + 0.5 || p.y < -0.5 || p.y > top + 0.5) return `${at} is outside the room`;
    }
    if (list.length > most) return `${list.length} taps are placed, ${most} are the most`;
    if (aim && S.tool !== 5) return 'the place for a tap shows without one in hand';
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
    const acts = [['door', () => key('keydown', 'KeyF'), 2], ['gaps', () => key('keydown', 'KeyK'), 2], ['pipe', () => key('keydown', 'KeyP'), 2], ['drain', () => key('keydown', 'KeyG'), 2], ['use', () => key('keydown', 'KeyE'), 2], ['slow', () => key('keydown', 'KeyT'), 1], ['reset', () => key('keydown', 'KeyR'), 0.4],
      ['tool', () => key('keydown', `Digit${1 + ((R() * 6) | 0)}`), 5], ['liquid', () => key('keydown', 'KeyQ'), 3], ['press', () => mouse(view, 'mousedown'), 6], ['release', () => mouse(window, 'mouseup'), 4], ['throw', () => mouse(view, 'mousedown', 2), 2],
      ['put a tap', () => { key('keydown', 'Digit6'); mouse(view, 'mousedown'); mouse(window, 'mouseup'); }, 5],
      ['unscrew', () => key('keydown', 'KeyX'), 1], ['turn the tap', () => key('keydown', R() < 0.6 ? 'Minus' : 'Equal'), 1],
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
    if (f.game.spigots.list.length) return { wrong: `reset leaves ${f.game.spigots.list.length} taps in the room` };
    f.tick(DT); if (f.view.shown.size) return { wrong: `${f.view.shown.size} taps stay in the picture after a reset` };
    return null;
  };
  T.switches = () => { const { S } = window.flood; return Object.fromEntries(['pipe', 'door', 'gaps', 'drain', 'slow', ...['train', 'cell'].filter((k) => k in S), ...T.rules.taps].map((k) => [k, S[k]])); };
})();
