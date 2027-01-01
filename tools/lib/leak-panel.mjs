// Does the sandbox for the gaps around the door work: its switches, sliders, scenes and figures? Part of npm run check.
// On its own: node tools/lib/leak-panel.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Findings, OUT } from './util.mjs';
import { openRoom } from './game.mjs';
import { build } from './build.mjs';

const TEST = `(() => {
  const f = flood, T = tool, { game: g } = f, { seams } = g, box = document.querySelector('#leak-panel'), out = [], ok = (v, m) => out.push([!!v, m]);
  const press = (at, code) => at.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
  const by = (t) => [...box.querySelectorAll('button')].find((b) => b.textContent === t), at = (n) => box.querySelector('input[aria-label="' + n + '"]');
  const on = (t) => by(t).getAttribute('aria-pressed') === 'true', slide = (n, v) => { const s = at(n); s.value = v; s.dispatchEvent(new Event('input')); };
  const text = box.querySelector('textarea');
  ok(box && !box.hidden, 'the panel is not open'); ok(['Under', 'Sides', 'Over'].every(on), 'not all gaps are open at the start');
  by('None').click(); ok(!Object.values(seams.open).some(Boolean) && !on('Under'), 'None leaves a gap open');
  by('Leak in').click(); T.go(1); const dry = f.sim.volume; ok(dry < 0.002, 'with all gaps shut ' + dry + ' m3 come in');
  const only = {}; for (const [n, k] of [['Under', 'under'], ['Sides', 'sides']]) {
    by('None').click(); by(n).click(); by('Leak in').click(); T.go(3); only[k] = f.sim.volume;
    ok(seams.open[k] && on(n) && seams.flow[k] > 0 && f.sim.volume > 0.01, n + ' lets nothing in'); ok(Object.entries(seams.flow).every(([q, v]) => q === k || !v), n + ' opens another gap too');
  }
  by('None').click(); by('Over').click(); slide('Stands at', 2.6); by('Leak in').click(); T.go(2); ok(seams.flow.over > 0, 'nothing comes over the door from 2.6 m');
  by('All as it was').click(); ok(!text.value.includes('behind'), 'All as it was leaves settings behind: ' + text.value);
  by('None').click(); by('Under').click(); slide('Under the door', Math.log(30)); by('Leak in').click(); T.go(3); ok(f.sim.volume > only.under * 2, 'a gap of 30 mm lets in no more than one of 8');
  ok(JSON.parse(text.value).set.under === 30, 'the text does not follow the slider: ' + text.value);
  const n = at('Under the door, number'); n.value = '999'; n.dispatchEvent(new Event('change')); ok(box.querySelector('.say.bad'), 'a value out of range is taken');
  text.value = '{"open":["sides"],"set":{"sides":5}}'; text.dispatchEvent(new Event('change')); ok(on('Sides') && !on('Under') && at('At the sides, number').value === '5', 'settings as text do not load');
  by('All as it was').click(); by('All').click(); by('Leak out').click(); T.go(0.5); const full = f.sim.volume; T.go(3); ok(f.sim.volume < full - 0.02 && seams.flow.under < 0, 'Leak out does not empty the room');
  by('Leak in').click(); T.go(2); ok(seams.flow.under > 0, 'after Leak out it does not leak in again');
  f.room.leaks.measure(); ok(/into the room/.test(box.querySelector('.pace').textContent), 'the panel does not say how much comes in: ' + box.querySelector('.pace').textContent);
  const before = f.sim.volume; press(text, 'KeyR'); ok(f.sim.volume >= before, 'typing in the panel resets the room'); ok(box.scrollWidth <= box.clientWidth + 1, 'the panel is wider than its place');
  press(window, 'KeyJ'); ok(box.hidden && !Object.hasOwn(f.sim, 'pack') && !Object.hasOwn(seams, 'step'), 'J does not close the panel, or it still measures'); press(window, 'KeyJ'); ok(!box.hidden, 'J does not open the panel');
  press(window, 'KeyO'); ok(box.hidden && !document.querySelector('#tweak').hidden, 'O does not put the panel for the liquids in its place'); press(window, 'KeyJ'); ok(document.querySelector('#tweak').hidden, 'both panels are open');
  return out;
})()`;

// picture: a file for what the page looks like in the end.
export async function leakPanelWorks(dist, picture = null) {
  const F = new Findings('leak panel'); let page;
  try {
    page = await openRoom(dist, 'lab', { leak: true, width: 1200, height: 800 });
    await page.until(`!document.querySelector('#leak-panel').hidden`);
    for (const [ok, m] of await page.evaluate(TEST)) F.check(ok, m);
    if (picture) { await page.evaluate(`(() => { flood.S.playing = true; document.querySelector('#cover').classList.add('off'); tool.go(1); flood.room.leaks.measure(); flood.pipe.render(0.016); })()`); fs.mkdirSync(path.dirname(picture), { recursive: true }); fs.writeFileSync(picture, await page.screenshot()); }
    F.check(!page.errors.length, `errors in the browser: ${[...new Set(page.errors)].slice(0, 2).join(' | ')}`);
  } catch (e) { F.check(false, e.message.split('\n    at ')[0]); } finally { await page?.close(); }
  return F;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dist = await build(), F = await leakPanelWorks(dist, path.join(OUT, 'leak-panel.png')); console.log(F.fails.length ? F.fails.map((m) => `FAIL  ${m}`).join('\n') : `PASS  ${F.passed} things about the leak panel`); process.exit(F.fails.length ? 1 : 0);
}
