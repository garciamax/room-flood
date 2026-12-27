// The performance monitor: frame rate, where the time of a frame goes, and how much is drawn.
// Off, it does nothing at all. Whether it is on is remembered, because changing rooms loads the page again.
const KEY = 'flood-monitor', EVERY = 250;         // ms between two updates of the figures
const KEEP = 120, TOP = 50;                       // frames in the graph, and the ms at its upper edge
const AWAY = 3000;                                // ms: the tab was in the background, not slow

const ROWS = [
  ['fps', 'Frames per second'], ['frame', 'Frame'], ['worst', 'Slowest'], ['sim', 'Simulation'],
  ['draw', 'Drawing, CPU'], ['gpu', 'Graphics card'], ['size', 'Resolution'], ['calls', 'Draw calls'],
  ['tris', 'Triangles'], ['things', 'Things'], ['drops', 'Drops'],
];
const mean = (a) => a.reduce((p, q) => p + q, 0) / a.length;

export class Monitor {
  // buttons: those that show whether it is on. counts: returns { things, drops }.
  constructor(renderer, box, buttons, counts) {
    Object.assign(this, { renderer, box, buttons, counts, on: false, waiting: [] });
    const gl = this.gl = renderer.getContext();
    this.timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');   // missing in Safari and on many phones
    this.graph = document.createElement('canvas'); this.graph.width = KEEP * 2; this.graph.height = 64;
    const list = document.createElement('dl'); this.cells = {};
    for (const [id, name] of ROWS) {
      if (id === 'gpu' && !this.timer) continue;
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = name; dd.textContent = '–'; list.append(dt, dd); this.cells[id] = dd;
    }
    box.append(this.graph, list);
    let was = null; try { was = localStorage.getItem(KEY); } catch { /* private window */ }
    this.show(was === '1');
  }

  toggle() {
    this.show(!this.on);
    try { localStorage.setItem(KEY, this.on ? '1' : '0'); } catch { /* private window */ }
  }

  show(on) {
    this.on = on; this.box.hidden = !on; this.renderer.info.autoReset = true;
    for (const b of this.buttons) b.setAttribute('aria-pressed', on);
    for (const q of this.waiting.splice(0)) this.gl.deleteQuery(q);
    this.past = []; this.clear();
  }

  clear() { this.sum = 0; this.t = { frame: [], sim: [], draw: [], gpu: [] }; }

  // Around everything a frame does. In between, info adds up all passes instead of only the last.
  begin() {
    if (!this.on) return;
    const { info } = this.renderer, { gl, timer } = this; info.autoReset = false; info.reset();
    this.query = timer && this.waiting.length < 8 ? gl.createQuery() : null;
    if (this.query) gl.beginQuery(timer.TIME_ELAPSED_EXT, this.query);
  }

  // ms: since the frame before. sim, draw: what this one took on the processor.
  end(ms, sim, draw) {
    if (!this.on) return;
    if (this.query) { this.gl.endQuery(this.timer.TIME_ELAPSED_EXT); this.waiting.push(this.query); this.query = null; }
    this.collect();
    if (ms > AWAY) { this.past = []; this.clear(); return; }
    this.t.frame.push(ms); this.t.sim.push(sim); this.t.draw.push(draw);
    this.past.push(ms); if (this.past.length > KEEP) this.past.shift();
    if ((this.sum += ms) >= EVERY) { this.write(); this.clear(); }
  }

  // The graphics card answers a few frames later.
  collect() {
    const { gl, timer, waiting } = this; if (!waiting.length) return;
    const bad = gl.getParameter(timer.GPU_DISJOINT_EXT);
    while (waiting.length && gl.getQueryParameter(waiting[0], gl.QUERY_RESULT_AVAILABLE)) {
      const q = waiting.shift(); if (!bad) this.t.gpu.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
      gl.deleteQuery(q);
    }
  }

  write() {
    const { t, cells, renderer } = this, { calls, triangles } = renderer.info.render, view = renderer.domElement;
    const put = (id, text) => { if (cells[id]) cells[id].textContent = text; }, ms = (v) => `${v.toFixed(1)} ms`;
    const { things, drops } = this.counts();
    put('fps', Math.round(1000 / mean(t.frame))); put('frame', ms(mean(t.frame)));
    put('worst', ms(Math.max(...this.past)));
    put('sim', ms(mean(t.sim))); put('draw', ms(mean(t.draw))); if (t.gpu.length) put('gpu', ms(mean(t.gpu)));
    put('size', `${view.width} × ${view.height}`); put('calls', calls);
    put('tris', triangles < 1e6 ? `${Math.round(triangles / 1000)} k` : `${(triangles / 1e6).toFixed(2)} M`);
    put('things', things); put('drops', drops); this.plot();
  }

  // One bar per frame. The lines are 60 and 30 frames per second.
  plot() {
    const c = this.graph, g = c.getContext('2d'), y = (ms) => c.height * (1 - Math.min(1, ms / TOP));
    g.clearRect(0, 0, c.width, c.height);
    this.past.forEach((ms, i) => {
      g.fillStyle = ms < 21 ? '#7fd6a4' : ms < 36 ? '#ffc857' : '#ff7a66';
      g.fillRect((KEEP - this.past.length + i) * 2, y(ms), 2, c.height);
    });
    g.fillStyle = '#f3f1ea66'; for (const fps of [60, 30]) g.fillRect(0, Math.round(y(1000 / fps)), c.width, 1);
  }
}
