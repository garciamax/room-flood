// The panel of the lab: a slider for every setting in params.js, presets, and what recorder.js measures, live.
//   ?room=lab&tweak                   opens it at once
//   ?room=lab&tweak={"liquid":...}    with a preset, as `npm run try` prints it
// O opens and closes it. It is for the desktop; without it the lab is as it was.
import './panel.css';
import { Color } from 'three';
import { START } from '../config.js';
import { paramsOf, read } from './params.js';
import { Recorder } from './recorder.js';

const STORE = 'flood-liquids', POUR = 3;          // seconds
const el = (tag, props = {}, ...inside) => { const e = Object.assign(document.createElement(tag), props); e.append(...inside); return e; };
const css = (v) => `#${new Color(...v.map((c) => Math.min(1, c))).getHexString()}`;
const light = (hex) => { const c = new Color(hex); return [c.r, c.g, c.b].map((v) => Number(v.toFixed(4))); };
const short = (v) => Number(v.toPrecision(3));

// What the small curves show, from the rows of the recorder.
const CURVES = [
  ['Wet area', 'm²', (r) => r.area], ['Depth', 'cm', (r) => r.depth], ['Motion', 'J', (r) => r.energy], ['Foam', 'm²', (r) => r.foam],
  ['Amount', 'l', (r) => r.litres], ['Highest', 'cm', (r) => r.high],
  ['under', '%', (r) => r.things[0]?.under, true], ['speed', 'm/s', (r) => r.things[0]?.speed, true],
];

export function addPanel(tweaks) {
  const asked = new URLSearchParams(location.search).get('tweak');
  let id = 'slime', open = false, recorder = null, pouring = 0, rows = [], shown = 0;
  const box = el('aside', { id: 'tweak', hidden: true }), say = el('p', { className: 'say', role: 'status' });
  const pick = el('select', { ariaLabel: 'Liquid' }), list = el('div'), text = el('textarea', { rows: 4, spellcheck: false, ariaLabel: 'Preset as text' });
  const names = el('select', { ariaLabel: 'Saved presets' }), name = el('input', { placeholder: 'Name', ariaLabel: 'Name of the preset', maxLength: 40 });
  const button = (label, fn) => el('button', { type: 'button', textContent: label, onclick: fn });
  const tell = (m, bad = false) => { say.textContent = m; say.classList.toggle('bad', bad); };

  // --- presets. Kept in this browser; the text goes to other people, and to `npm run try -- --preset`.
  const saved = () => { try { return JSON.parse(localStorage.getItem(STORE)) ?? {}; } catch { return {}; } };
  const store = (all) => { try { localStorage.setItem(STORE, JSON.stringify(all)); return true; } catch { tell('This browser does not let the page save. Copy the text instead.', true); return false; } };
  const fillNames = (now = '') => {
    names.replaceChildren(el('option', { value: '', textContent: 'Saved presets' }), ...Object.keys(saved()).sort().map((n) => el('option', { value: n, textContent: n }))); names.value = now;
  };
  const use = (preset) => {
    try { tweaks.apply(preset); } catch (e) { tell(`Not a preset: ${e.message}`, true); return false; }
    id = preset.liquid; draw(); choose(); return true;
  };
  const save = () => {
    const n = name.value.trim(); if (!n) { tell('Give the preset a name first.', true); name.focus(); return; }
    if (store({ ...saved(), [n]: tweaks.preset(id) })) { fillNames(n); tell(`Saved as "${n}" in this browser.`); }
  };
  const forget = () => { const all = saved(), n = names.value; if (!n) return; delete all[n]; if (store(all)) { fillNames(); tell(`Deleted "${n}".`); } };
  const copy = async () => {
    try { await navigator.clipboard.writeText(text.value); tell('Copied.'); } catch { text.select(); tell('Press Ctrl+C or ⌘C to copy.'); }
  };
  names.onchange = () => { const p = saved()[names.value]; if (p && use(p)) { name.value = names.value; tell(`Loaded "${names.value}".`); } };
  text.onchange = () => { let p; try { p = JSON.parse(text.value); } catch { tell('This is not a complete preset.', true); return; } if (use(p)) tell('Loaded from the text.'); };

  // --- settings
  const row = (p) => {
    const l = tweaks.liquid(id), line = el('div', { className: 'row', title: p.hint }), back = button('↺', () => { set(tweaks.original(id, p.key)); show(); });
    back.ariaLabel = `${p.name}: as it was`;
    const put = (v) => { try { tweaks.set(id, p.key, v); tell(''); return true; } catch (e) { tell(e.message, true); return false; } };
    const set = (v) => { const ok = put(v); line.classList.toggle('changed', p.key in tweaks.preset(id).set); write(); return ok; };
    let show;
    if (p.type) {
      const c = el('input', { type: 'color', ariaLabel: p.name }); show = () => { const v = read(l, p.key); c.value = p.type === 'css' ? v : css(v); };
      c.oninput = () => set(p.type === 'css' ? c.value : light(c.value)); line.append(el('span', { textContent: p.name }), c, back);
    } else {
      const to = p.log ? Math.log : (v) => v, from = p.log ? Math.exp : (v) => v;
      const s = el('input', { type: 'range', min: to(p.min), max: to(p.max), step: 'any', ariaLabel: p.name }), n = el('input', { type: 'text', inputMode: 'decimal', ariaLabel: `${p.name}, number` });
      show = (but) => { const v = read(l, p.key); if (but !== s) s.value = to(v); n.value = v; };
      s.oninput = () => { set(Math.min(p.max, Math.max(p.min, short(from(+s.value))))); show(s); };
      n.onchange = () => { set(n.value.trim() === '' ? NaN : Number(n.value)); show(); };
      line.append(el('span', { textContent: p.name }), s, n, el('small', { textContent: p.unit }), back);
    }
    show(); line.classList.toggle('changed', p.key in tweaks.preset(id).set); return line;
  };
  const write = () => { text.value = JSON.stringify(tweaks.preset(id)); };
  const draw = () => {
    pick.value = id; const groups = new Map(), folded = new Set([...list.querySelectorAll('details:not([open])')].map((d) => d.dataset.group));
    for (const p of paramsOf(tweaks.liquid(id))) { if (!groups.has(p.group)) groups.set(p.group, []); groups.get(p.group).push(row(p)); }
    list.replaceChildren(...[...groups].map(([g, r]) => { const d = el('details', { open: !folded.has(g) }, el('summary', { textContent: g }), ...r); d.dataset.group = g; return d; })); write();
  };
  // The room is full of what the panel shows.
  const choose = () => { const f = window.flood; if (f) f.game.fill(tweaks.liquids.findIndex((l) => l.id === id)); };
  pick.append(...tweaks.liquids.map((l) => el('option', { value: l.id, textContent: l.name })));
  pick.onchange = () => { id = pick.value; tell(''); draw(); choose(); };

  // --- trying it out: the room as new, and the hose for three seconds, always from the same spot
  const again = () => {
    const f = window.flood; if (!f.S.playing) { tell('Press Play first.', true); return; }
    f.reset(); f.pick(1); choose(); f.player.yaw = START.yaw + 0.2; f.player.pitch = -0.6; f.player.look(); pouring = POUR; tell('');
  };
  const hold = () => {
    const { S } = window.flood; if (!(pouring > 0)) return;
    if (S.tool !== 1) { pouring = 0; S.lmb = false; return; }
    pouring -= recorder.dt ?? 0; S.lmb = pouring > 0;
  };

  // --- measurements
  const graphs = CURVES.map(([label, unit, of, thing]) => {
    const value = el('b', { textContent: '–' }), title = el('span', { textContent: label }), c = el('canvas', { width: 260, height: 64 });
    return { label, unit, of, thing, value, title, c, box: el('div', { className: 'graph' }, title, value, c) };
  });
  const pace = el('p', { className: 'pace' }), lost = el('p', { className: 'pace' });
  const plot = ({ of, c, value, unit, thing, title, label }) => {
    const g = c.getContext('2d'), v = rows.map((r) => of(r) ?? 0), top = Math.max(1e-3, ...v), n = recorder.keep, last = rows.at(-1);
    g.clearRect(0, 0, c.width, c.height); if (thing) title.textContent = last?.things[0] ? `${last.things[0].name}, ${label}` : label;
    value.textContent = v.length ? `${short(v.at(-1))} ${unit}` : '–'; g.strokeStyle = '#3987e5'; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath();
    v.forEach((q, i) => g.lineTo((i / (n - 1)) * c.width, c.height - 3 - (q / top) * (c.height - 8))); g.stroke();
  };
  const measure = () => {
    rows = recorder.rows; for (const q of graphs) plot(q);
    const { all, water, stains, things, drops } = recorder.pace(120), ms = (p) => p.usual.toFixed(1), end = rows.at(-1);
    pace.textContent = `One step takes ${ms(all)} ms, at worst ${all.slow.toFixed(1)}: water ${ms(water)}, stains ${ms(stains)}, things ${ms(things)}, drops ${ms(drops)}. Picture ${window.flood.S.ms.toFixed(0)} ms, sharpness ${Math.round(window.flood.quality() * 100)} %.`;
    const off = Math.abs(end?.lost ?? 0); lost.textContent = off > 1 ? `⚠ ${off.toFixed(1)} % of the liquid ${end.lost > 0 ? 'got lost' : 'came from nowhere'}.` : 'No liquid gets lost.'; lost.classList.toggle('bad', off > 1);
  };

  const show = (on) => {
    const f = window.flood; if (!f || on === open) return; open = on; box.hidden = !on;
    if (!on) { recorder.stop(); recorder = null; if (pouring > 0) f.S.lmb = false; pouring = 0; return; }
    document.exitPointerLock?.(); recorder = new Recorder(f, { keep: 200 }); draw(); choose();
    const mine = recorder; const loop = (t) => { if (recorder !== mine) return; hold(); if (t - shown > 200) { shown = t; measure(); } requestAnimationFrame(loop); };
    measure(); requestAnimationFrame(loop);
  };

  box.append(
    el('header', {}, el('h2', { textContent: 'Tweak a liquid' }), button('Close (O)', () => show(false))),
    el('div', { className: 'bar' }, pick, button('Pour again', again), button('All as it was', () => { tweaks.reset(id); draw(); tell(''); })), say,
    list, el('h3', { textContent: 'Preset' }), el('div', { className: 'bar' }, name, button('Save', save)), el('div', { className: 'bar' }, names, button('Delete', forget)), text,
    el('div', { className: 'bar' }, button('Copy the text', copy)),
    el('footer', { title: 'The last 20 seconds' }, el('div', { className: 'graphs' }, ...graphs.map((q) => q.box)), pace, lost),
  );
  document.body.append(box); fillNames();
  // Typing here must not walk, reset the room or change the tool.
  box.addEventListener('keydown', (e) => { if (e.code === 'Escape') show(false); e.stopPropagation(); });
  box.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
  addEventListener('keydown', (e) => { if (e.code === 'KeyO' && !e.repeat && !e.metaKey && !e.ctrlKey) show(!open); });

  if (asked !== null) {
    let preset = null; if (asked) try { preset = JSON.parse(asked); } catch { tell('The preset in the address cannot be read.', true); }
    if (preset) use(preset);
    // The game is there once the room around this panel is built.
    const wait = () => { if (window.flood) show(true); else setTimeout(wait, 100); }; wait();
  }
  return { show, get recorder() { return recorder; } };
}
