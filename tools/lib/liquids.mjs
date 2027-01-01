// Tries the liquids of src/liquids.js, each on its own: how it moves (tools/liquids-sim.mjs) and how it looks.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, OUT, LAYOUTS, Findings } from './util.mjs';
import { openRoom, savePicture } from './game.mjs';
import { step } from './metrics.mjs';
import { chromeVersion } from './chrome.mjs';
import { needs, reuse } from './reuse.mjs';

export const { LIQUIDS } = await import(path.join(ROOT, 'src/liquids.js'));
export const SHOTS = ['hose', 'puddle', 'bucket', 'change', 'deep', 'under', 'stain', 'wall', 'washed'];

// Rooms that flood with something else. There plain water is one of the liquids to pour.
export const OWN = Object.keys(LAYOUTS).filter((r) => LAYOUTS[r].LIQUID && LAYOUTS[r].LIQUID.id !== 'water');

const passed = (d) => !d.fails.length;
export const liquidMoves = (id, own, s = {}) => reuse(s, {
  kind: 'liquid', args: [id], tools: ['tools/liquids-sim.mjs'], room: own ?? 'lab', liquids: ['water', id],
}, (watch) => pourOut(watch, id, own), { good: passed });
async function pourOut(watch, id, own) {
  const { code, text } = await watch.node([path.join(ROOT, 'tools/liquids-sim.mjs'), id, ...(own ? [own] : [])]);
  try { return JSON.parse(text.trim().split('\n').at(-1)); } catch { return { job: `liquid ${id}${own ? ` in ${own}` : ''}`, passed: 0, notes: {}, fails: [`it stopped (code ${code}): ${text.trim().slice(0, 500)}`] }; }
}

// Runs in the page. Every picture starts where the one before it ended, unless it says fresh.
export const PAGE = `(() => {
  const f = window.flood, T = window.tool, at = (...a) => T.look(...a), L = (window.liq = {});
  L.pour = (s, tool, k) => { f.game.fill(k); f.pick(f.game.usable(tool) ? tool : 4); f.S.lmb = true; T.go(s); f.S.lmb = false; };
  L.all = (k, h) => { const { sim } = f, NX = sim.h.length / (sim.u.length - sim.h.length); f.game.fill(k);
    for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor && sim.b[c] < 1) sim.h[c] = h; };
  L.shot = (name, k) => ({
    hose() { T.fresh(); at(-1.6, 1.6, 2.2, -0.5, -0.4); T.go(0.3); f.pick(1); f.game.fill(k); f.S.lmb = true; T.go(1.6); const p = T.picture(); f.S.lmb = false; return p; },
    puddle() { f.S.lmb = false; T.go(4); f.pick(0); at(-1.2, 1.5, 1.9, -0.45, -0.75); T.go(0.03); return T.picture(); },
    bucket() { T.fresh(); at(0.2, 1.6, 2.2, 0, -0.55); f.pick(4); f.game.fill(k); f.S.lmb = true; T.go(1); const p = T.picture(); f.S.lmb = false; return p; },
    change() { T.fresh(); T.fill(0.5, 0.6); T.go(1); f.pick(0); at(0, 1.7, 2.3, 0, -0.6); f.game.fill(k); T.go(0.25); return T.picture(); },
    deep() { T.fresh(); L.all(k, 0.8); at(0.3, 1.5, 2.2, 0.1, -0.35); T.go(3); return T.picture(); },
    under() { at(0.4, 0.5, 1.9, 0.1, 0.05); T.go(0.1); return T.picture(); },
    stain() { T.fresh(); T.go(0.3); at(-1.6, 1.6, 2.2, -0.5, -0.4); L.pour(2, 1, k); f.toggle('drain'); T.go(12); f.toggle('drain'); f.pick(0); at(0.3, 1.5, 2.4, 0.1, -0.5); T.go(0.03); return T.picture(); },
    wall() { T.fresh(); at(-2.4, 1.6, 0.3, 0.25, 0.02); T.go(0.2); L.pour(1.2, 1, k); T.go(3); f.pick(0); at(-2.2, 1.5, 0.1, 0.35, -0.1); T.go(0.03); return T.picture(); },
    washed() { at(-2.4, 1.6, 0.3, 0.25, 0.02); L.pour(4, 1, 0); T.go(1); f.pick(0); at(-2.2, 1.5, 0.1, 0.35, -0.1); T.go(0.03); return T.picture(); },
  })[name]();
})()`;

// Which pictures there are, and what each depends on: [{ id, how, take, plan }]. To be asked for before the game is
// built, so that a file saved during the build cannot be taken for what was built.
export async function lookPlans(ids, rooms) {
  const page = `${chromeVersion()} ${os.cpus()[0]?.model}`, tools = ['tools/lib/liquids.mjs', 'tools/lib/inpage.js'];
  const list = [
    ...ids.map((id) => ({
      id, take: (dist, saw) => liquidLooks(dist, id, saw),
      how: { kind: 'looks', args: [id], tools, page, room: 'lab', props: ['duck', 'crate'], liquids: ['water', id] },
    })),
    ...rooms.map((r) => ({
      id: `water in ${r}`, take: (dist, saw) => ownLooks(dist, r, saw),
      how: { kind: 'looks', tools, page, room: r, liquids: OTHERS },
    })),
  ];
  for (const l of list) l.plan = await needs(l.how);
  return list;
}
// again: false takes the pictures even if they cannot look different.
export const takeLook = ({ how, take, plan }, dist, s = {}, again = true) => reuse(s, how, async (watch) => {
  const F = await take(dist, (served) => {
    const pub = path.join(ROOT, 'public');
    watch.saw([...served].map((f) => path.join(pub, f)).filter((f) => fs.existsSync(f)));
  });
  return { ...F };
}, { good: passed, plan, again });

// The buttons are laid out the same for every liquid that takes the same tools: one that flows, one of grains.
const LAID_OUT = [LIQUIDS.find((l) => !l.loose), LIQUIDS.find((l) => l.loose)].map((l) => l?.id);
const OTHERS = ['water', 'mud', 'milk'];

// Its own liquid ankle-deep, then others in its place, clean water first. The menu still begins with water.
export async function ownLooks(dist, room, saw = () => {}) {
  const F = new Findings(`looks water in ${room}`); let page;
  try {
    page = await openRoom(dist, room, { width: 720, height: 450 }); await page.evaluate(PAGE);
    const k = await page.evaluate("[...document.querySelector('#liquids').children].findIndex((b) => b.getAttribute('aria-pressed') === 'true')");
    F.check(LIQUIDS[k]?.id === LAYOUTS[room].LIQUID.id, `the menu starts with ${LIQUIDS[k]?.id}, the room floods with ${LAYOUTS[room].LIQUID.id}`);
    for (const [name, b] of [['own', k], ...OTHERS.map((id) => [id, LIQUIDS.findIndex((l) => l.id === id)])]) {
      const p = await step('picture', () => page.evaluate(`(() => { const T = tool, f = flood, [x, , z] = ${JSON.stringify(LAYOUTS[room].START.pos)}; T.fresh(); T.fill(0.3, 0.6); T.go(1);
        T.look(x, 1.6, z, ${LAYOUTS[room].START.yaw}, -0.6); f.pick(1); document.querySelector('#liquids').children[${b}].click(); f.S.lmb = true; T.go(2.5); const p = T.picture(); f.S.lmb = false; return p; })()`), name);
      savePicture(path.join(OUT, 'liquids', `${room}-${name}.png`), p.url);
    }
    trouble(F, page); saw(page.stats.served);
  } catch (e) { F.check(false, e.message.split('\n    at ')[0]); } finally { await page?.close(); }
  return F;
}

export async function liquidLooks(dist, id, saw = () => {}) {
  const k = LIQUIDS.findIndex((l) => l.id === id), F = new Findings(`looks ${id}`); let page;
  try {
    page = await openRoom(dist, 'lab', { props: ['duck', 'crate'], width: 720, height: 450 }); await page.evaluate(PAGE);
    for (const name of SHOTS) {
      const p = await step('picture', () => page.evaluate(`liq.shot('${name}', ${k})`), name); savePicture(path.join(OUT, 'liquids', `${id}-${name}.png`), p.url);
      F.check(p.mean > 0.004 && p.mean < 0.97, `the picture "${name}" is blank (brightness ${p.mean.toFixed(3)})`);
    }
    // The buttons: there whatever the hands hold, and Q goes on to the next.
    const w = await page.evaluate(`(() => { const box = document.querySelector('#liquids'), now = document.querySelector('#now'), S = flood.S, q = () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyQ' }));
      T = tool; T.fresh(); S.playing = true; document.querySelector('#hud').hidden = false; for (const i of [0, 1, 3]) { flood.pick(i); if (!now.getClientRects().length) return 'the liquid does not show with tool ' + i; }
      box.children[${k}].click(); if (S.liquid !== ${k}) return 'its button does not choose it'; q(); if (S.liquid !== ${(k + 1) % LIQUIDS.length}) return 'Q does not go on to the next'; return T.screen(); })()`);
    F.check(!w, w);
    // The names need room beside the switches, on every width of a computer screen.
    const sizes = (list) => (LAID_OUT.includes(id) ? list : []);
    for (const [x, y] of sizes([[720, 480], [900, 600], [1001, 700], [1280, 720], [1366, 768], [1440, 900], [1920, 1080]])) {
      await page.resize(x, y); const bad = await page.evaluate('tool.screen()'); F.check(!bad, bad);
    }
    trouble(F, page); saw(page.stats.served); await page.close();
    page = await openRoom(dist, 'lab', { props: ['duck', 'crate'], lite: 1, width: 390, height: 780, mobile: true }); await page.evaluate(PAGE);
    const p = await step('picture', () => page.evaluate(`(() => { liq.shot('hose', ${k}); return tool.picture(); })()`), 'phone'); savePicture(path.join(OUT, 'liquids', `${id}-phone.png`), p.url);
    await page.evaluate(`document.querySelector('#hud').hidden = document.querySelector('#touch').hidden = false; flood.pick(1); flood.game.fill(${k})`);
    for (const [x, y] of sizes([[390, 780], [360, 640], [780, 390]])) { await page.resize(x, y); const bad = await page.evaluate('tool.screen()'); F.check(!bad, bad); }
    trouble(F, page); saw(page.stats.served);
  } catch (e) { F.check(false, e.message.split('\n    at ')[0]); } finally { await page?.close(); }
  return F;
}
const trouble = (F, page) => { F.check(!page.errors.length, `errors in the browser: ${[...new Set(page.errors)].slice(0, 2).join(' | ')}`); };

// One row for each liquid: .check/liquids.png
export async function liquidSheet(d, ids, rooms) {
  const own = rooms.map((r) => ['own', 'water', 'mud', 'milk'].map((n) => [`${r}: ${n}`, `liquids/${r}-${n}.png`]));
  await d.sheet('liquids.png', [...ids.map((id) => SHOTS.map((n) => [`${id}: ${n}`, `liquids/${id}-${n}.png`])), ...own], 360, 225);
}
