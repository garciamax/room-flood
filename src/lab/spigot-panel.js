// The panel of the sandbox for the tap: a slider for every setting in spigot-params.js, presets, scenes to try them
// in, and what the taps really give, live.
//   ?room=lab&tap                   opens it at once
//   ?room=lab&tap={"tap":{...}}     with a preset, as "Copy the text" gives it
// U opens and closes it. Opening it closes the panel for the liquids, and the other way round. Both look the same.
import './panel.css';
import { LIQUIDS } from '../config.js';
import { SPIGOT, SPIGOT_PARAMS, SpigotTweaks } from '../spigot-params.js';
import { SCENES, STARTERS, TapMeter, boost, canRun, playScene } from './spigot-scenes.js';

const STORE = 'flood-taps', ASIDE = 0.2;          // radians
const el = (tag, props = {}, ...inside) => { const e = Object.assign(document.createElement(tag), props); e.append(...inside); return e; };
const short = (v) => Number(v.toPrecision(3));
const button = (label, fn, title = '') => el('button', { type: 'button', textContent: label, onclick: fn, title });
const bar = (...inside) => el('div', { className: 'bar' }, ...inside);

// What the small curves show, from the rows of the meter.
const CURVES = [
  ['Flow asked', 'L/s', (r) => r.flow, 'What all the taps should give now'],
  ['Arrived', '%', (r) => r.gained, 'Liquid in the room and in the air, against what the taps should have given since the start'],
  ['Rises', 'cm/min', (r) => r.rise, 'How fast the room fills, over the last 5 seconds'],
  ['In the air', 'drops', (r) => r.drops, 'All drops, with mist and splashes. There is room for 9000'],
  ['One step', 'ms', (r) => r.ms, 'Water, things and drops, without the picture'],
  ['Lands', 'cm away', (r) => r.lands, 'From the surface the tap is on to where the stream comes down'],
];

// liquids: the other panel.
export function addSpigotPanel(liquids) {
  const asked = new URLSearchParams(location.search).get('tap'), tweaks = new SpigotTweaks();
  let open = false, meter = null, shown = 0, level = 1, scene = null;
  const box = el('aside', { id: 'tap-panel', hidden: true }), say = el('p', { className: 'say', role: 'status' });
  const list = el('div'), text = el('textarea', { rows: 3, spellcheck: false, ariaLabel: 'Preset as text' });
  const names = el('select', { ariaLabel: 'Saved presets' });
  const name = el('input', { placeholder: 'Name', ariaLabel: 'Name of the preset', maxLength: 40 });
  const tell = (m, bad = false) => { say.textContent = m; say.classList.toggle('bad', bad); };

  // --- presets. Kept in this browser; the text goes to other people, and into the address.
  const saved = () => { try { return JSON.parse(localStorage.getItem(STORE)) ?? {}; } catch { return {}; } };
  const store = (all) => {
    try { localStorage.setItem(STORE, JSON.stringify(all)); return true; } catch {
      tell('This browser does not let the page save. Copy the text instead.', true); return false;
    }
  };
  const fillNames = (now = '') => {
    const known = Object.keys(saved()).sort().map((n) => el('option', { value: n, textContent: n }));
    names.replaceChildren(el('option', { value: '', textContent: 'Saved presets' }), ...known); names.value = now;
  };
  const use = (preset) => {
    try { tweaks.apply(preset); } catch (e) { tell(`Not a preset: ${e.message}`, true); return false; }
    draw(); return true;
  };
  const save = () => {
    const n = name.value.trim(); if (!n) { tell('Give the preset a name first.', true); name.focus(); return; }
    if (store({ ...saved(), [n]: tweaks.preset() })) { fillNames(n); tell(`Saved as "${n}" in this browser.`); }
  };
  const forget = () => {
    const all = saved(), n = names.value; if (!n) return;
    delete all[n]; if (store(all)) { fillNames(); tell(`Deleted "${n}".`); }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(text.value); tell('Copied.'); } catch { text.select(); tell('Press Ctrl+C or ⌘C to copy.'); }
  };
  names.onchange = () => {
    const n = names.value, p = saved()[n]; if (p && use(p)) { name.value = n; tell(`Loaded "${n}".`); }
  };
  text.onchange = () => {
    let p; try { p = JSON.parse(text.value); } catch { tell('This is not a complete preset.', true); return; }
    if (use(p)) tell('Loaded from the text.');
  };

  // --- settings
  const write = () => { text.value = JSON.stringify(tweaks.preset()); };
  const row = (p) => {
    const line = el('div', { className: 'row', title: p.hint });
    const mark = () => line.classList.toggle('changed', p.key in tweaks.preset().tap);
    const set = (v) => { try { tweaks.set(p.key, v); tell(''); } catch (e) { tell(e.message, true); } mark(); write(); };
    const back = button('↺', () => { set(tweaks.original(p.key)); show(); }); back.ariaLabel = `${p.name}: as it was`;
    const to = p.log ? Math.log : (v) => v, from = p.log ? Math.exp : (v) => v, tidy = p.whole ? Math.round : short;
    const s = el('input', { type: 'range', min: to(p.min), max: to(p.max), step: 'any', ariaLabel: p.name });
    const n = el('input', { type: 'text', inputMode: 'decimal', ariaLabel: `${p.name}, number` });
    const show = (but) => { const v = SPIGOT[p.key]; if (but !== s) s.value = to(v); n.value = v; };
    s.oninput = () => { set(Math.min(p.max, Math.max(p.min, tidy(from(+s.value))))); show(s); };
    n.onchange = () => { set(n.value.trim() === '' ? NaN : Number(n.value)); show(); };
    line.append(el('span', { textContent: p.name }), s, n, el('small', { textContent: p.unit }), back);
    show(); mark(); return line;
  };
  const draw = () => {
    const groups = new Map(), folded = new Set([...list.querySelectorAll('details:not([open])')].map((e) => e.dataset.group));
    for (const p of SPIGOT_PARAMS) { if (!groups.has(p.group)) groups.set(p.group, []); groups.get(p.group).push(row(p)); }
    list.replaceChildren(...[...groups].map(([g, rows]) => {
      const e = el('details', { open: !folded.has(g) }, el('summary', { textContent: g }), ...rows); e.dataset.group = g; return e;
    }));
    write();
  };

  // --- the liquid, and how far the taps are open
  const pick = el('select', { ariaLabel: 'Liquid' });
  pick.append(...LIQUIDS.map((l, k) => el('option', { value: k, textContent: l.name, disabled: !canRun(k) })));
  pick.onchange = () => { window.flood.game.fill(+pick.value); tell(''); };
  const wide = el('input', { type: 'range', min: 0, max: 100, step: 1, value: 100, ariaLabel: 'Opening of all taps' }), far = el('b');
  const spigots = () => window.flood.game.spigots;
  const turnAll = (k) => { for (const t of spigots().list) spigots().set(t, k ?? t.last); };
  wide.oninput = () => { level = wide.value / 100; far.textContent = `${wide.value} %`; turnAll(level); };
  // They can be turned by hand too.
  const follow = () => {
    const { list: all } = spigots(), { S } = window.flood;
    if (document.activeElement !== pick) pick.value = S.liquid;
    if (all.length && !wide.matches(':active')) wide.value = Math.round((all.reduce((v, t) => v + t.target, 0) / all.length) * 100);
    far.textContent = `${wide.value} %`;
  };

  // --- scenes
  const scenes = SCENES.map((s) => button(s.name, () => play(s)));
  const play = (s) => {
    const f = window.flood; scene = s; level = wide.value / 100 || 1;   // one that is shut shows nothing
    // Where the player sees the surface, as when they put one there by hand.
    const refine = f.view && ((...line) => f.view.refine(...line));
    f.pick(0); let why = playScene(f, s, { open: level, refine }); if (s.deep) meter?.zero();
    // The panel hides the right of the picture: look past the tap, so that it is in the middle of the rest.
    f.player.yaw -= ASIDE; f.player.look();
    if (!canRun(f.S.liquid)) why = `${LIQUIDS[f.S.liquid].name} does not run through a tap`;
    scenes.forEach((b, i) => b.setAttribute('aria-pressed', SCENES[i] === s));
    tell(why && `${s.name}: ${why}.`, !!why); follow();
  };
  const starters = STARTERS.map(({ name: n, tap }) => button(n, () => {
    if (!use({ tap })) return; name.value = n; tell(''); if (scene) play(scene);
  }));

  // --- measurements
  const graphs = CURVES.map(([label, unit, of, title]) => {
    const value = el('b', { textContent: '–' }), c = el('canvas', { width: 260, height: 64 });
    return { unit, of, value, c, box: el('div', { className: 'graph', title }, el('span', { textContent: label }), value, c) };
  });
  const pace = el('p', { className: 'pace' }), lost = el('p', { className: 'pace' });
  const plot = ({ of, unit, value, c }, rows) => {
    const g = c.getContext('2d'), v = rows.map((r) => of(r) ?? 0), top = Math.max(1e-3, ...v), last = rows.length ? of(rows.at(-1)) : null;
    value.textContent = last === null ? '–' : `${short(last)} ${unit}`;
    g.clearRect(0, 0, c.width, c.height); g.strokeStyle = '#3987e5'; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath();
    v.forEach((y, i) => g.lineTo((i / 99) * c.width, c.height - 3 - (Math.max(0, y) / top) * (c.height - 8))); g.stroke();
  };
  const measure = () => {
    follow(); const { rows, mixed } = meter, end = rows.at(-1), f = window.flood; for (const q of graphs) plot(q, rows);
    const n = spigots().list.length, deep = (end?.litres ?? 0) / 10 / meter.floor;
    pace.textContent = `${n} ${n === 1 ? 'tap' : 'taps'}, ${deep.toFixed(1)} cm of it if it lay even on the whole floor. `
      + `${end?.scatter ? `The stream lands ${end.scatter.toFixed(0)} cm to either side of that. ` : ''}`
      + `Fully open, one gives ${Math.round(boost())} times what a real tap of its size does at that speed. Picture ${f.S.ms.toFixed(0)} ms.`;
    const off = Math.abs((end?.gained ?? 100) - 100) > 2 && end.t > 3 && end.flow > 0;
    lost.textContent = mixed ? 'Something else pours too, so "Arrived" is not only the taps. A scene starts anew.'
      : off ? '⚠ The taps give another amount than they should.' : ' ';
    lost.classList.toggle('bad', off && !mixed);
  };

  const show = (on) => {
    const f = window.flood; if (!f || on === open) return; open = on; box.hidden = !on;
    if (!on) { meter.stop(); meter = null; return; }
    liquids.show(false); document.exitPointerLock?.(); meter = new TapMeter(f); draw(); follow();
    const mine = meter, loop = (t) => {
      if (meter !== mine) return; if (t - shown > 200) { shown = t; measure(); } requestAnimationFrame(loop);
    };
    measure(); requestAnimationFrame(loop);
  };

  const reset = button('All as it was', () => { tweaks.reset(); draw(); tell(''); });
  const again = button('Start again', () => play(scene ?? SCENES[0]), 'The same scene from the start');
  box.append(
    el('header', {}, el('h2', { textContent: 'Try out the tap' }), button('Close (U)', () => show(false))),
    bar(pick, again, reset),
    el('label', { className: 'opening' }, el('span', { textContent: 'All taps open' }), wide, far),
    bar(button('Open all', () => turnAll()), button('Shut all', () => { spigots().closeAll(); follow(); })), say,
    el('h3', { textContent: 'Scenes' }), el('div', { className: 'bar many' }, ...scenes),
    el('h3', { textContent: 'To start from' }), el('div', { className: 'bar many' }, ...starters),
    list, el('h3', { textContent: 'Preset' }), bar(name, button('Save', save)), bar(names, button('Delete', forget)), text,
    bar(button('Copy the text', copy)),
    el('footer', { title: 'The last 20 seconds' }, el('div', { className: 'graphs' }, ...graphs.map((q) => q.box)), pace, lost),
  );
  document.body.append(box); fillNames();
  // Typing here must not walk, reset the room or change the tool.
  box.addEventListener('keydown', (e) => { if (e.code === 'Escape') show(false); e.stopPropagation(); });
  box.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
  addEventListener('keydown', (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey) return;
    if (e.code === 'KeyU') show(!open); else if (e.code === 'KeyO') show(false);   // the liquids come instead
  });

  if (asked) {
    let preset = null; try { preset = JSON.parse(asked); } catch { tell('The preset in the address cannot be read.', true); }
    if (preset) use(preset);
  }
  // The game is there once the room around this panel is built.
  const wait = () => { if (window.flood) show(true); else setTimeout(wait, 100); }; wait();
  return { show, tweaks, play, get meter() { return meter; } };
}
