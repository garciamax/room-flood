// Runs inside the page, after inpage.js, for `npm run perf`.
(() => {
  const P = (window.perf = {}), f = window.flood, gl = f.renderer.getContext();
  let clock = performance.now() + 1e6;
  // Waits until the graphics card has drawn this target. Reading any other one would not wait for it.
  const bytes = new Uint8Array(4), floats = new Float32Array(4);
  const wait = (target = null) => {
    const r = f.renderer, was = r.getRenderTarget(), whole = target && target.texture.type !== 1009;
    r.setRenderTarget(target); if (target) r.state.bindFramebuffer(gl.FRAMEBUFFER, r.properties.get(target).__webglFramebuffer);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, whole ? gl.FLOAT : gl.UNSIGNED_BYTE, whole ? floats : bytes); r.setRenderTarget(was);
  };
  const mid = (a) => a.sort((p, q) => p - q)[a.length >> 1];

  // What the performance monitor says after two seconds of frames.
  P.monitor = async () => {
    const box = document.querySelector('#monitor'), press = () => document.querySelector('#perf').click(); if (box.hidden) press();
    for (let i = 0; i < 90; i++) { f.frame((clock += 20)); await new Promise((r) => setTimeout(r, 12)); }
    const rows = Object.fromEntries([...box.querySelectorAll('dt')].map((e) => [e.textContent, e.nextSibling.textContent]));
    press(); delete rows['Frames per second']; delete rows.Frame; delete rows.Slowest; return rows;   // the clock here is not real
  };

  // Milliseconds per stage. Waiting after each one costs time of its own, so the sum is more than a frame takes.
  P.stages = (n) => {
    const { pipe, gpu, game, sim, phys, drops, renderer: r } = f, t = {}, undo = [];
    let now = null;
    const add = (k, ms) => { (now[k] ??= 0); now[k] += ms; };
    const wrap = (o, name, label, gpuToo, into) => {
      const own = Object.hasOwn(o, name), was = o[name];
      o[name] = function (...a) {
        const k = typeof label === 'function' ? label(...a) : label; if (!k) return was.apply(this, a);
        const t0 = performance.now(), out = was.apply(this, a), t1 = performance.now();
        if (gpuToo) { wait(into?.(...a) ?? r.getRenderTarget()); add(`${k} (cpu)`, t1 - t0); add(k, performance.now() - t0); } else add(k, t1 - t0);
        return out;
      };
      undo.push(() => { if (own) o[name] = was; else delete o[name]; });
    };
    const passes = Object.entries(pipe).filter(([, m]) => m?.isMaterial).map(([k, m]) => [m, k.replace(/M$/, '')]);
    wrap(phys, 'step', 'sim things'); wrap(drops, 'step', 'sim drops'); wrap(sim, 'step', 'sim water'); wrap(sim, 'pack', 'sim pack');
    wrap(gpu, 'update', 'water maps', true, () => gpu.caustic); wrap(pipe, 'renderMirror', 'mirror', true, () => pipe.refl);
    wrap(pipe, 'pass', (m) => { const k = passes.find(([q]) => q === m)?.[1]; return `pass ${k === 'down' || k === 'up' ? 'bloom' : k}`; }, true, (m, to) => to);
    wrap(r, 'render', (s) => (s === pipe.wScene ? 'water surface' : s === pipe.dScene ? 'droplets' : s === f.scene && r.getRenderTarget() === pipe.A ? 'room' : null), true);
    for (let i = 0; i < n; i++) {
      now = {}; const t0 = performance.now(); game.tick(1 / 60); add('sim all', performance.now() - t0);
      gpu.update(1 / 60, [drops.splats, phys.splats]); pipe.render(1 / 60); for (const [k, v] of Object.entries(now)) (t[k] ??= []).push(v);
    }
    for (const u of undo) u();
    // And whole frames, without waiting in between.
    const whole = []; wait();
    for (let i = 0; i < n; i++) { const t0 = performance.now(); f.tick(1 / 60); pipe.render(1 / 60); wait(); whole.push(performance.now() - t0); }
    return { 'WHOLE FRAME': mid(whole), ...Object.fromEntries(Object.entries(t).map(([k, v]) => [k, mid(v)])) };
  };
})();
