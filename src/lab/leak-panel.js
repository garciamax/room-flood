// The panel of the sandbox for the gaps around the shut door: a switch for each gap, a slider for every setting in
// seams-params.js, and how much really comes through, live.
//   ?room=lab&leak                                                 opens it at once, with all gaps open
//   ?room=lab&leak={"open":["under"],"set":{"under":15}}           as "Copy the text" gives it
// J opens and closes it. Opening it closes the panel for the liquids, and the other way round.
import './panel.css';
import { DOOR, DX, FLOOD, LIQUIDS, NX } from '../config.js';
import { BEHIND, GAPS, SEAM_PARAMS, SeamTweaks } from '../seams-params.js';

const NAMES = { under: 'Under', sides: 'Sides', over: 'Over' }, EVERY = 0.2, KEEP = 100;
const el = (tag, props = {}, ...inside) => { const e = Object.assign(document.createElement(tag), props); e.append(...inside); return e; };
const short = (v) => Number(v.toPrecision(3));
const button = (label, fn, title = '') => el('button', { type: 'button', textContent: label, onclick: fn, title });
const bar = (...inside) => el('div', { className: 'bar' }, ...inside);

// What the small curves show.
const CURVES = [
  ['Under', 'L/s', (r) => r.under], ['Sides', 'L/s', (r) => r.sides], ['Over', 'L/s', (r) => r.over],
  ['In the room', 'cm', (r) => r.deep], ['In the air', 'drops', (r) => r.drops], ['One step', 'ms', (r) => r.ms],
];
// Where one sees all of the door from, past the panel. VIEWS: x, z, and what they look at.
const VIEWS = {
  'Whole door': [1.3, 1.1, [4, 0.85, 1.75]], 'Foot of the door': [2.9, 1.5, [3.95, 0.1, 2]],
  'Side of the door': [3.1, 2, [3.95, 1, 2.45]],
};

// liquids: the other panel.
export function addLeakPanel(liquids) {
  const asked = new URLSearchParams(location.search).get('leak');
  let open = false, tweaks = null, rows = [], t = 0, next = 0, ms = 0, shown = 0, floor = 1, undo = null;
  const box = el('aside', { id: 'leak-panel', hidden: true }), say = el('p', { className: 'say', role: 'status' });
  const list = el('div'), text = el('textarea', { rows: 3, spellcheck: false, ariaLabel: 'Settings as text' });
  const tell = (m, bad = false) => { say.textContent = m; say.classList.toggle('bad', bad); };
  const game = () => window.flood.game, seams = () => game().seams;

  // --- switches
  const flip = (g, on = !seams().open[g]) => { seams().open[g] = on; follow(); write(); };
  const gaps = GAPS.map((g) => button(NAMES[g], () => flip(g)));
  const all = (on) => { for (const g of GAPS) flip(g, on); };
  const door = button('Door', () => { game().toggle('door'); follow(); }, 'Opens and shuts the door itself (F)');
  const drain = button('Drain', () => { game().toggle('drain'); follow(); }, 'The drain in the floor (G)');
  const pick = el('select', { ariaLabel: 'Liquid' });
  pick.append(...LIQUIDS.map((l, k) => el('option', { value: k, textContent: l.name, disabled: l.loose > 0 })));
  pick.onchange = () => { game().fill(+pick.value); follow(); };
  const press = (b, on) => b.setAttribute('aria-pressed', !!on);
  const follow = () => {
    const { S } = game(), { loose } = LIQUIDS[S.liquid]; GAPS.forEach((g, i) => press(gaps[i], seams().open[g]));
    press(door, S.door); press(drain, S.drain); if (document.activeElement !== pick) pick.value = S.liquid;
    const why = loose ? `${LIQUIDS[S.liquid].name} does not run through a gap.`
      : S.door ? 'The door is open, so nothing leaks around it.'
        : seams().open.over && FLOOD.behind <= DOOR.y1 ? `Nothing comes over the door: behind it stands less than ${DOOR.y1} m.` : '';
    if (!say.classList.contains('bad')) tell(why);
  };

  // --- settings
  const write = () => { text.value = JSON.stringify(tweaks.preset()); };
  const row = (p) => {
    const line = el('div', { className: 'row', title: p.hint });
    const mark = () => line.classList.toggle('changed', tweaks.read(p.key) !== tweaks.original(p.key));
    const set = (v) => { try { tweaks.set(p.key, v); tell(''); } catch (e) { tell(e.message, true); } mark(); write(); };
    const back = button('↺', () => { set(tweaks.original(p.key)); show(); }); back.ariaLabel = `${p.name}: as it was`;
    const to = p.log ? Math.log : (v) => v, from = p.log ? Math.exp : (v) => v;
    const s = el('input', { type: 'range', min: to(p.min), max: to(p.max), step: 'any', ariaLabel: p.name });
    const n = el('input', { type: 'text', inputMode: 'decimal', ariaLabel: `${p.name}, number` });
    const show = (but) => { const v = tweaks.read(p.key); if (but !== s) s.value = to(v); n.value = v; };
    s.oninput = () => { set(Math.min(p.max, Math.max(p.min, short(from(+s.value))))); show(s); };
    n.onchange = () => { set(n.value.trim() === '' ? NaN : Number(n.value)); show(); };
    line.append(el('span', { textContent: p.name }), s, n, el('small', { textContent: p.unit }), back);
    show(); mark(); return line;
  };
  const LEVEL = {
    ...BEHIND, key: 'behind', group: 'Behind the door', name: 'Stands at', unit: 'm',
    hint: 'How high it stands behind the door. Lower than in the room, and the room leaks out',
  };
  const draw = () => {
    const groups = new Map();
    for (const p of [LEVEL, ...SEAM_PARAMS]) { if (!groups.has(p.group)) groups.set(p.group, []); groups.get(p.group).push(row(p)); }
    list.replaceChildren(...[...groups].map(([g, r]) => el('details', { open: true }, el('summary', { textContent: g }), ...r)));
    write();
  };
  const use = (preset) => {
    try { tweaks.apply(preset); } catch (e) { tell(`Not the text of settings: ${e.message}`, true); return false; }
    tell(''); draw(); follow(); return true;
  };
  text.onchange = () => { let p; try { p = JSON.parse(text.value); } catch { tell('This text is not complete.', true); return; } use(p); };
  const copy = async () => {
    try { await navigator.clipboard.writeText(text.value); tell('Copied.'); } catch { text.select(); tell('Press Ctrl+C or ⌘C to copy.'); }
  };

  // --- trying it out
  const stand = ([x, z, at]) => {
    const { player } = game(), dx = at[0] - x, dz = at[2] - z, dy = at[1] - 1.6;
    player.rb.setTranslation({ x, y: 0.88, z }, true);
    player.yaw = Math.atan2(-dx, -dz); player.pitch = Math.asin(dy / Math.hypot(dx, dy, dz)); player.look();
  };
  // The room as new, with the same gaps open. deep: metres of liquid in it, and hardly any behind the door.
  const again = (deep = 0) => {
    const p = tweaks.preset(), f = window.flood; f.reset(); f.pick(0);
    if (deep) p.set.behind = BEHIND.min; else if (p.set.behind === BEHIND.min) delete p.set.behind;
    use(p); const { sim } = f;
    if (deep) for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor) sim.h[c] = Math.max(0, deep - sim.b[c]);
    stand(VIEWS['Whole door']);
  };

  // --- measurements. The game runs as it does without them.
  const graphs = CURVES.map(([label, unit, of]) => {
    const value = el('b', { textContent: '–' }), c = el('canvas', { width: 260, height: 64 });
    return { unit, of, value, c, box: el('div', { className: 'graph' }, el('span', { textContent: label }), value, c) };
  });
  const pace = el('p', { className: 'pace' });
  const watch = () => {
    const { game: g } = window.flood, { sim, drops } = g, was = sim.pack; let from = 0;
    const began = g.seams.step; g.seams.step = function (dt, ear) { from = performance.now(); t += dt; return began.call(this, dt, ear); };
    sim.pack = function () {
      was.call(this); ms += (performance.now() - from - ms) * 0.1; if (t < next) return; next = t + EVERY;
      const { under, sides, over } = g.seams.flow; let v = 0;
      for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor) v += sim.h[c];
      rows.push({ t, under: under * 1000, sides: sides * 1000, over: over * 1000, deep: (v * DX * DX * 100) / floor, drops: drops.n, ms });
      if (rows.length > KEEP) rows.shift();
    };
    return () => { delete sim.pack; delete g.seams.step; };
  };
  const plot = ({ of, unit, value, c }) => {
    const g = c.getContext('2d'), v = rows.map(of), top = Math.max(1e-3, ...v.map(Math.abs));
    value.textContent = v.length ? `${short(v.at(-1))} ${unit}` : '–';
    g.clearRect(0, 0, c.width, c.height); g.strokeStyle = '#3987e5'; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath();
    v.forEach((y, i) => g.lineTo((i / (KEEP - 1)) * c.width, c.height - 3 - (Math.abs(y) / top) * (c.height - 8))); g.stroke();
  };
  const measure = () => {
    follow(); for (const q of graphs) plot(q); const a = rows.at(-26) ?? rows[0], e = rows.at(-1); if (!e) return;
    const rise = e.t > a.t ? ((e.deep - a.deep) / (e.t - a.t)) * 60 : 0, sum = e.under + e.sides + e.over;
    pace.textContent = `${Math.abs(sum) < 0.005 ? 'Nothing comes through' : `${short(Math.abs(sum))} L/s ${sum < 0 ? 'out of' : 'into'} the room`}. `
      + `The room ${rise < 0 ? 'falls' : 'rises'} ${Math.abs(rise).toFixed(1)} cm a minute.`;
  };

  const show = (on) => {
    const f = window.flood; if (!f || on === open) return; open = on; box.hidden = !on;
    if (!on) { undo(); undo = null; return; }
    liquids.show(false); document.exitPointerLock?.(); tweaks ??= new SeamTweaks(seams()); rows = []; t = next = 0;
    const { sim } = f; floor = 0; for (let c = 0; c < sim.b.length; c++) if (c % NX < sim.iDoor && sim.b[c] < 0.5) floor += DX * DX;
    undo = watch(); draw(); follow(); const mine = undo;
    const loop = (now) => { if (undo !== mine) return; if (now - shown > 200) { shown = now; measure(); } requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  };

  box.append(
    el('header', {}, el('h2', { textContent: 'Leaks around the door' }), button('Close (J)', () => show(false))),
    el('h3', { textContent: 'Gaps' }), el('div', { className: 'bar many' }, ...gaps, button('All', () => all(true)), button('None', () => all(false))), say,
    bar(pick, door, drain),
    el('h3', { textContent: 'Try it' }),
    el('div', { className: 'bar many' }, button('Leak in', () => again(), 'The room as new and dry'), button('Leak out', () => again(1), 'A metre in the room, and nothing behind the door')),
    el('div', { className: 'bar many' }, ...Object.entries(VIEWS).map(([n, v]) => button(n, () => stand(v)))),
    list, el('h3', { textContent: 'Settings as text' }), text,
    bar(button('Copy the text', copy), button('All as it was', () => { tweaks.reset(); tell(''); draw(); })),
    el('footer', { title: 'The last 20 seconds' }, el('div', { className: 'graphs' }, ...graphs.map((q) => q.box)), pace),
  );
  for (const b of [door, drain]) b.className = 'switch';
  document.body.append(box);
  // Typing here must not walk, reset the room or change the tool.
  box.addEventListener('keydown', (e) => { if (e.code === 'Escape') show(false); e.stopPropagation(); });
  box.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
  addEventListener('keydown', (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey) return;
    if (e.code === 'KeyJ') show(!open); else if (e.code === 'KeyO' || e.code === 'KeyU') show(false);
  });

  // The game is there once the room around this panel is built.
  const start = () => {
    if (!window.flood) { setTimeout(start, 100); return; }
    show(true); let p = null; if (asked) try { p = JSON.parse(asked); } catch { tell('The settings in the address cannot be read.', true); }
    if (!asked || p) use(p ?? { open: GAPS }); stand(VIEWS['Whole door']);
  };
  start(); return { show, measure };
}
