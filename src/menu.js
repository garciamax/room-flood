// What lies over the picture: the tools, the liquid in the room, the switches, and the panel with everything else.
// Yellow is what was chosen, a blue switch is what is on.
//
// With a mouse the tools, the liquid and the switches for the water always show, and Tab opens the panel: held, it
// closes when let go; pressed shortly, it stays. On a phone there is room for the tools and three buttons, and each of
// those opens its part of the panel from below.
import { LIQUIDS, NAMES } from './config.js';
import { LIQUIDS as MENU } from './liquids.js';

const $ = (s) => document.querySelector(s), HOLD = 350;   // ms: longer, and Tab was held
const TOOLS = ['Hands', 'Hose', 'Splash', 'Toss', 'Bucket', 'Tap'];

// reset, rooms, stats: what these buttons do. lock: takes the mouse back into the game.
export function createMenu({ game, reset, rooms, stats, lock }) {
  const { S, toggle, pick, fill } = game, panel = $('#panel'), sources = $('#sources');
  const button = (box, k, label, fn) => {
    const b = document.createElement('button'), kbd = document.createElement('kbd'), span = document.createElement('span');
    kbd.textContent = k; span.textContent = label; b.append(kbd, span);
    b.onclick = () => { fn(); b.blur(); }; box.append(b); return b;
  };
  const tools = TOOLS.map((t, i) => button($('#tools'), i + 1, t, () => pick(i)));
  const gate = NAMES.door[1].toLowerCase();
  const water = [['F', NAMES.door[0], 'door'], ['K', `Leaky ${gate}`, 'gaps'], ['P', NAMES.pipe[0], 'pipe'], ['G', 'Floor drain', 'drain']];
  const switches = new Map(water.map(([k, label, id]) => [id, button(sources, k, label, () => toggle(id))]));
  const more = $('#more');
  switches.set('slow', button(more, 'T', 'Slow motion', () => toggle('slow')));
  const perf = button(more, 'I', 'Performance', () => { stats(); leave(); }); perf.id = 'perf';
  for (const b of [...switches.values(), perf]) b.classList.add('switch');
  button(more, 'M', 'Other rooms', rooms);
  button(more, 'R', 'Reset the room', () => { reset(); leave(); }).id = 'reset';
  // Always in the order of liquids.js, water first, whatever the room floods with.
  const order = MENU.map((m) => LIQUIDS.findIndex((l) => l.id === m.id));
  const liquids = order.map((i) => {
    const l = LIQUIDS[i], b = document.createElement('button');
    b.innerHTML = `<i style="background:${l.swatch}"></i><span>${l.name}</span>`;
    b.onclick = () => { fill(i); b.blur(); leave(); }; $('#liquids').append(b); return b;
  });

  // --- the panel. part: which one shows on a phone
  let part = null, held = null, locked = false;
  const openers = { liquid: $('#now'), water: $('#flows'), more: $('#menu') };
  const place = () => {                           // with a mouse the switches show beside the picture too
    const home = S.touch || part ? $('#water') : $('#hud'); if (sources.parentNode !== home) home.append(sources);
  };
  const show = (which) => {
    if (which && !part) {
      locked = !!document.pointerLockElement; S.lmb = false; if (locked) document.exitPointerLock();
    }
    part = which; held = null; panel.hidden = !part; panel.dataset.part = part ?? '';
    document.body.classList.toggle('menu', !!part); place(); paint();
  };
  const close = (back = true) => { if (!part) return; show(null); if (back && locked) lock(); locked = false; };
  // On a phone the panel hides half the room, so it goes as soon as something was chosen.
  const leave = () => { if (S.touch) close(); };
  for (const [name, b] of Object.entries(openers)) {
    b.onclick = () => { if (part === name || (part && !S.touch)) close(); else show(name); b.blur(); };
  }

  addEventListener('keydown', (e) => {
    if (!S.playing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Escape') { close(false); return; }   // after Esc the browser keeps the mouse free
    if (e.code !== 'Tab') return; e.preventDefault(); if (e.repeat) return;
    if (part) close(); else { show('more'); held = e.timeStamp; }
  });
  addEventListener('keyup', (e) => {
    if (e.code !== 'Tab' || held === null) return;
    if (e.timeStamp - held > HOLD) close(); held = null;
  });
  addEventListener('blur', () => { held = null; });
  // A click or tap beside the panel only closes it. With a mouse it also goes back into the game.
  const beside = (e) => part && !panel.contains(e.target) && !e.target.closest?.('#hud button, aside');
  addEventListener('pointerdown', (e) => {
    if (!beside(e)) return; e.stopPropagation(); e.preventDefault();   // so no mousedown follows
    close(false); if (e.pointerType === 'mouse') lock();
  }, true);
  panel.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });

  const paint = () => {
    const press = (b, on) => b.setAttribute('aria-pressed', !!on), l = LIQUIDS[S.liquid];
    liquids.forEach((b, i) => press(b, order[i] === S.liquid));
    tools.forEach((b, i) => { b.disabled = !game.usable(i); press(b, i === S.tool); });
    for (const [id, b] of switches) { b.disabled = game.shut(id); press(b, S[id]); }
    $('#now i').style.background = l.swatch; $('#now span').textContent = l.name;
    const on = water.filter(([, , id]) => S[id]).length; $('#flows b').textContent = on || '';
    $('#menu').classList.toggle('slow', S.slow);
    for (const [name, b] of Object.entries(openers)) b.setAttribute('aria-expanded', part === name);
  };
  $('#flows span').textContent = `${NAMES.door[1]}, ${NAMES.pipe[1].toLowerCase()}`;
  const next = (by) => fill(order.at((order.indexOf(S.liquid) + by) % order.length));
  return { paint, place, next, close, perf, gate, get open() { return !!part; } };
}
