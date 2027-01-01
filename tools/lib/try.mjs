// Runs experiments with a liquid (tools/try-sim.mjs), compares two sets of them, and draws how they went.
import path from 'node:path';
import { ROOT, OUT, Findings, run } from './util.mjs';
import { openRoom, savePicture } from './game.mjs';
import { LIQUIDS, PAGE } from './liquids.mjs';
import { step } from './metrics.mjs';

export async function trySim(job) {
  const { code, text } = await run(process.execPath, [path.join(ROOT, 'tools/try-sim.mjs'), JSON.stringify(job)], { timeout: 300000 });
  try { return JSON.parse(text.trim().split('\n').at(-1)); } catch { throw new Error(`the experiment stopped (code ${code}): ${text.trim().slice(0, 500)}`); }
}

const mean = (a) => a.reduce((p, q) => p + q, 0) / a.length;
const spread = (a) => { const m = mean(a); return a.length > 1 ? a.reduce((p, q) => p + (q - m) ** 2, 0) / (a.length - 1) : 0; };
// One number out of several runs. null when most of them never came to it.
const middle = (runs, k) => { const l = runs.map((r) => r.summary.numbers[k]).filter((v) => v !== null); return l.length * 2 > runs.length ? { mean: mean(l), var: spread(l) / l.length } : null; };

// A difference smaller than this is nothing a person would see, however sure it is.
const LEAST = [[/wet area|foam/, 0.1], [/depth|highest/, 0.05], [/litres/, 1], [/motion/, 1], [/after/, 0.15], [/roughness|drifts|fastest/, 0.02], [/under/, 1], [/tilt/, 1]];
const usual = (k) => LEAST.find(([name]) => name.test(k))[1];

// [name, before, now, what to make of it]. was: runs with the settings of src/liquids.js, or null.
// least: how big a difference has to be, for each name.
export function table(was, now, least = usual) {
  const rows = Object.keys(now[0].summary.numbers).map((k) => {
    const a = was && middle(was, k), b = middle(now, k); if (!was) return [k, undefined, b?.mean ?? null, ''];
    if (!a || !b) return [k, a?.mean ?? null, b?.mean ?? null, a || b ? 'only one of them' : ''];
    const gap = Math.abs(b.mean - a.mean), size = Math.max(Math.abs(a.mean), Math.abs(b.mean));
    const real = gap > 2.5 * Math.sqrt(a.var + b.var) && gap > 0.03 * size && gap > least(k);
    return [k, a.mean, b.mean, real ? 'CHANGED' : ''];
  });
  return rows.filter(([, a, b]) => a || b || a === 0 || b === 0);   // without what never happened
}

// --- pictures. The same moments with both, one below the other.
const SHOTS = ['hose', 'puddle', 'bucket', 'deep'];
export async function tryPictures(dist, { liquid, set, prop }, both) {
  const k = LIQUIDS.findIndex((l) => l.id === liquid), rows = [], page = await openRoom(dist, 'lab', { props: [prop], width: 720, height: 450 });
  try {
    await page.evaluate(PAGE);
    for (const [name, s] of both ? [['before', {}], ['now', set]] : [['now', set]]) {
      await page.evaluate(`flood.room.tweaks.apply(${JSON.stringify({ liquid, set: s })})`); const row = [];
      for (const shot of SHOTS) {
        const p = await step('picture', () => page.evaluate(`liq.shot('${shot}', ${k})`), shot, { side: name }), file = `try/${name}-${shot}.png`;
        savePicture(path.join(OUT, file), p.url); row.push([`${liquid}, ${shot}: ${name}`, file]);
      }
      rows.push(row);
    }
    if (page.errors.length) throw new Error(`errors in the browser: ${page.errors[0]}`);
  } finally { await page.close(); }
  return rows;
}

// --- curves: the middle of all runs as a line, and from the lowest to the highest as a band.
const CURVES = {
  pour: [['wet area, m²', (r) => r.area], ['motion of the liquid, J', (r) => r.energy], ['foam, m²', (r) => r.foam], ['thing: way from its place, m', (r) => r.things[0]?.drift]],
  float: [['thing: height of its middle, m', (r) => r.things[0]?.y], ['thing: under the surface, %', (r) => r.things[0]?.under], ['thing: tilt, degrees', (r) => r.things[0]?.tilt], ['motion of the liquid, J', (r) => r.energy]],
};
const W = 540, H = 338, L = 58, R = 74, T = 46, B = 34, INK = '#ffffff', DIM = '#c3c2b7', GRID = '#383835';
const COLOR = { before: '#d95926', now: '#3987e5' };

export function curves(scene, prop, was, now) {
  return CURVES[scene].map(([title, of]) => {
    const name = title.replace('thing', prop), sets = [...(was ? [['before', was]] : []), ['now', now]];
    return [`${scene}: ${name}`, `data:image/svg+xml,${encodeURIComponent(chart(name, of, sets))}`];
  });
}

function chart(title, of, sets) {
  const lines = sets.map(([name, runs]) => {
    const n = Math.min(...runs.map((r) => r.rows.length));
    return { name, at: Array.from({ length: n }, (_, i) => { const v = runs.map((r) => of(r.rows[i]) ?? 0); return { t: runs[0].rows[i].t, m: mean(v), lo: Math.min(...v), hi: Math.max(...v) }; }) };
  });
  const top = nice(Math.max(1e-3, ...lines.flatMap((l) => l.at.map((p) => p.hi)))), end = lines[0].at.at(-1).t;
  const x = (t) => (L + (t / end) * (W - L - R)).toFixed(1), y = (v) => (H - B - (v / top) * (H - T - B)).toFixed(1);
  const text = (px, py, s, fill, more = '') => `<text x="${px}" y="${py}" fill="${fill}" ${more}>${s}</text>`;
  let g = `<rect width="${W}" height="${H}" fill="#1a1a19"/>${text(16, 26, title, INK, 'font-size="16"')}`;
  for (const f of [0, 0.5, 1]) g += `<path d="M${L} ${y(top * f)}H${W - R}" stroke="${GRID}"/>${text(L - 8, +y(top * f) + 4, tidy(top * f), DIM, 'text-anchor="end"')}`;
  for (const f of [0, 0.5, 1]) g += text(x(end * f), H - 12, `${tidy(end * f)} s`, DIM, 'text-anchor="middle"');
  for (const { name, at } of lines) {
    const up = at.map((p) => `${x(p.t)} ${y(p.hi)}`), down = [...at].reverse().map((p) => `${x(p.t)} ${y(p.lo)}`);
    g += `<path d="M${[...up, ...down].join('L')}Z" fill="${COLOR[name]}" opacity=".18"/>`;
  }
  for (const { name, at } of lines) g += `<path d="M${at.map((p) => `${x(p.t)} ${y(p.m)}`).join('L')}" fill="none" stroke="${COLOR[name]}" stroke-width="2" stroke-linejoin="round"/>`;
  // Names at the ends of the lines, pushed apart when they would touch.
  const ends = lines.map((l) => ({ name: l.name, y: +y(l.at.at(-1).m) })).sort((a, b) => a.y - b.y);
  if (ends.length > 1 && ends[1].y - ends[0].y < 16) { const m = Math.min((ends[0].y + ends[1].y) / 2, H - B - 8); ends[0].y = m - 8; ends[1].y = m + 8; }
  for (const e of ends) g += `<circle cx="${W - R + 10}" cy="${e.y}" r="4" fill="${COLOR[e.name]}"/>${text(W - R + 18, e.y + 4, e.name, INK)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="system-ui,sans-serif" font-size="13">${g}</svg>`;
}
const nice = (v) => { const p = 10 ** Math.floor(Math.log10(v)); return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].find((m) => m * p >= v) * p; };
export const tidy = (v) => (Math.abs(v) < 0.0005 ? '0' : Math.abs(v) >= 100 ? v.toFixed(0) : String(Number(v.toPrecision(Math.abs(v) < 0.01 ? 1 : 3))));

// --- does the panel work, and does the recorder tell the truth? Part of npm run check.
// A second of mud, and one number for where it lies then: how far it has run from the middle, in all.
const POUR = `window.pour = () => { const f = flood, T = tool, { sim } = f, NX = sim.h.length / (sim.u.length - sim.h.length); T.fresh(5); T.look(0, 1.6, 2.4, 0, -0.75);
  f.game.fill(f.room.tweaks.liquids.findIndex((l) => l.id === 'mud')); f.pick(1); f.S.lmb = true; T.go(1); f.S.lmb = false; T.go(1);
  let v = 0; sim.h.forEach((h, c) => { if (c % NX < sim.iDoor) v += h * Math.hypot((c % NX) - 80, ((c / NX) | 0) - 74); }); return v; }`;

export async function panelWorks(dist) {
  const F = new Findings('tweak panel'); let page;
  try {
    page = await openRoom(dist, 'lab', { props: ['crate'], width: 1200, height: 800 });
    // The same pour with the panel shut and open. Only a page loaded anew starts exactly the same.
    await page.evaluate(POUR); const shut = await page.evaluate('pour()'); await page.again(); await page.evaluate(POUR);
    const open = await page.evaluate('flood.room.panel.show(true); pour()'); F.check(open === shut, `the water moves differently while it is measured: ${shut}, then ${open}`);
    await page.again(); await page.evaluate(POUR);
    const found = await page.evaluate(`(() => {
      const f = flood, T = tool, { tweaks, panel } = f.room, box = document.querySelector('#tweak'), out = [], ok = (v, m) => out.push([!!v, m]);
      const near = (a, b) => Math.abs(a - b) < 0.01 * Math.abs(b);
      const mud = tweaks.liquid('mud'), was = mud.visc, beer = tweaks.liquid('beer'), all = JSON.stringify(tweaks.liquids);
      ok(box.hidden && !Object.hasOwn(f.sim, 'step'), 'the panel is open, or measures, before anyone asked for it');
      const plain = pour(), press = (at, code) => at.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
      press(window, 'KeyO'); ok(!box.hidden, 'O does not open the panel'); pour();
      const R = panel.recorder; ok(R.rows.length >= 14 && R.rows.at(-1).area > 0.3, 'nothing was recorded'); ok(Math.abs(R.rows.at(-1).lost) < 0.1, 'the recorder misses liquid that is there: ' + R.rows.at(-1).lost);
      for (let c = 0; c < f.sim.h.length; c++) f.sim.h[c] *= 0.95; T.go(0.2); ok(R.rows.at(-1).lost > 1, 'the recorder does not notice that liquid got lost');
      const pick = box.querySelector('select'); pick.value = 'mud'; pick.dispatchEvent(new Event('change')); ok(tweaks.liquids[f.S.liquid].id === 'mud', 'the room is not full of what the panel shows');
      const at = (name) => box.querySelector('input[aria-label="' + name + '"]'), s = at('Thickness'); s.value = s.max; s.dispatchEvent(new Event('input'));
      ok(mud.visc === 0.3, 'the slider changes nothing: ' + mud.visc); const thick = pour(); ok(!near(thick, plain), 'another thickness flows the same');
      const j = at('Stream speed'); j.value = 0.5; j.dispatchEvent(new Event('input')); tweaks.set('beer', 'jet.speed', 0.4); ok(tweaks.liquid('water').jet.speed === 1, 'a change to beer changes water too');
      const text = box.querySelector('textarea'); ok(text.value.includes('"visc":0.3'), 'the text of the preset does not follow the sliders');
      const n = at('Thickness, number'); n.value = '99'; n.dispatchEvent(new Event('change')); ok(mud.visc === 0.3 && box.querySelector('.say.bad'), 'a value out of range is taken');
      text.value = '{"liquid":"mud","set":{"dens":2}}'; text.dispatchEvent(new Event('change')); ok(mud.dens === 2 && mud.visc === was, 'a preset as text does not load');
      const water = f.sim.volume; press(text, 'KeyR'); ok(f.sim.volume === water, 'typing in the panel resets the room');
      tweaks.reset('mud'); tweaks.reset('beer'); ok(JSON.stringify(tweaks.liquids) === all, 'a reset does not bring everything back'); const last = pour(); ok(near(last, plain), 'after a reset it still flows differently: ' + plain + ', then ' + last);
      const wide = box.scrollWidth > box.clientWidth + 1; ok(!wide, 'the panel is wider than its place');
      press(window, 'KeyO'); ok(box.hidden && !['step', 'pack', 'addWater', 'reset'].some((k) => Object.hasOwn(f.sim, k)), 'the recorder stays behind when the panel closes');
      return out;
    })()`);
    for (const [ok, m] of found) F.check(ok, m);
    F.check(!page.errors.length, `errors in the browser: ${[...new Set(page.errors)].slice(0, 2).join(' | ')}`);
  } catch (e) { F.check(false, e.message.split('\n    at ')[0]); } finally { await page?.close(); }
  return F;
}
