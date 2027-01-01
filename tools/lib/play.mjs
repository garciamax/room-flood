// What check.mjs does with one room in the browser.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, LAYOUTS, OUT, Findings, round } from './util.mjs';
import { openRoom, savePicture } from './game.mjs';
import { openPage, serve, chromeVersion } from './chrome.mjs';
import { readSizes } from './build.mjs';
import { step } from './metrics.mjs';
import { needs, reuse } from './reuse.mjs';
import { STRICT } from './compare.mjs';

export const VIEWS = ['start', 'north', 'east', 'south', 'west', 'flood', 'full', 'under'];
export const still = (view) => `${view}-still`;                   // the same moment, drawn by two versions
const SIDES = ['north', 'west', 'south', 'east'];

// The same eight pictures of every room: dry from five sides, the first wave, full, and from under water.
// moments: collects what they show, for stills. Looking round takes no time, so four of them only have another eye.
export async function pictures(page, L, save, F, moments) {
  const [x, y, z] = L.PROBE ?? [0, 1.4, 0.2], up = Math.min(L.FLOOD.door, L.FLOOD.max - 0.1), look = (h, yaw, pitch = -0.12) => `tool.look(${x}, ${h}, ${z}, ${yaw}, ${pitch});`;
  const shots = { start: 'tool.fresh(); tool.go(1);', north: look(y, 0), west: look(y, Math.PI / 2), south: look(y, Math.PI), east: look(y, -Math.PI / 2),
    flood: 'tool.fresh(); flood.S.door = true; tool.go(6);', full: `tool.fill(${up}, 2); tool.go(2); ${look(Math.min(up + 0.4, (L.WINDOW.bars ? L.WINDOW.top : L.ROOM.h) - 0.2), 0.6, -0.25)}`, under: `${look(Math.min(0.9, up / 2), -1.2, 0.1)} tool.go(0.1);` };
  const most = { triangles: 0, calls: 0 }; if (moments) moments.plan = await page.evaluate('tool.plan()');
  for (const [name, js] of Object.entries(shots)) {
    const p = await step('picture', () => page.evaluate(`(() => { ${js} return tool.picture(); })()`), name); save(name, p.url);
    if (moments) moments[name] = await page.evaluate(SIDES.includes(name) ? '({ eye: tool.eye() })' : 'tool.freeze()');
    F?.check(p.spread > 0.008 && p.mean > 0.004 && p.mean < 0.97, `the picture "${name}" is blank (brightness ${p.mean.toFixed(3)}, contrast ${p.spread.toFixed(3)})`);
    for (const k in most) most[k] = Math.max(most[k], p.cost[k]);
  }
  return most;
}

// Draws moments from another version. Returns those that do not fit into this one: { view: why }.
export const stills = (page, moments, save) => step('stills', async () => {
  const odd = {}; let why = null;
  const { plan, ...views } = moments, put = await page.evaluate(`tool.replaced(${JSON.stringify(plan)})`);
  if (put.length) odd.plan = put.slice(0, 4).join(', ');
  for (const [view, m] of Object.entries(views)) {
    if (m.layers) why = await page.evaluate(`tool.thaw(${JSON.stringify(m)})`); else if (!why) await page.evaluate(`tool.look(${m.eye})`);
    if (why) odd[view] = why; else save(still(view), (await page.evaluate('tool.picture()')).url);
  }
  return odd;
});

const brief = (e) => e.message.split('\n    at ')[0];                // the stack points into the bundle, which helps nobody
const trouble = (F, page) => { F.check(!page.errors.length, `errors in the browser: ${[...new Set(page.errors.map((m) => m.split('\n    at ')[0]))].slice(0, 3).join(' | ')}`); F.check(!page.stats?.missing.length, `files that could not be loaded: ${[...new Set(page.stats?.missing)].join(', ')}`); };

// The full game: pictures, cost, props, random play, and (when given base moments) thawed stills on the same page.
export async function playRoom(dist, room, { seeds = [1, 2], seconds = 14, getMoments, saw } = {}) {
  const F = new Findings(`play ${room}`), L = LAYOUTS[room]; let page;
  try {
    page = await openRoom(dist, room); const mb = page.stats.bytes / 1e6;
    const cost = await pictures(page, L, (n, url) => savePicture(path.join(OUT, 'now', `${room}-${n}.png`), url), F);
    await step('mark', () => page.evaluate('tool.mark()'));
    F.note('triangles', cost.triangles); F.note('draw calls', cost.calls); F.note('download MB', round(mb, 1));
    const known = readSizes(), same = (a, b) => a && b.every((v, i) => Math.abs(v - a[i]) < 0.003), sizes = Object.entries(await step('sizes', () => page.evaluate('tool.sizes()'))).filter(([n, h]) => !same(known[n], h)).map(([n]) => n);
    F.check(!sizes.length, `the size of ${sizes.join(', ')} changed: npm run prop-sizes`);
    for (const [n, half, why] of await step('toss', () => page.evaluate(`tool.toss(${JSON.stringify(L.TOSS)})`))) F.check(half, `throwing "${n}" would fail: ${why}`);
    if (L.BELL) {                                  // someone at the rope presses E: it swings, strikes, and makes its sound without errors
      // A bell over a door has no rope: there they look up at it from the room.
      const { rope, prop } = L.BELL, [hx, hy, hz] = L.LAYOUT.find(([k]) => k === prop)[1];
      const eye = rope ? [rope[0], 1.6, rope[1] - 1.5, Math.PI, 0] : [hx, 1.6, hz + 1.5, 0, Math.atan2(hy - 1.6, 1.5)];
      const [at, swing, rung] = await step('bell', () => page.evaluate(`(() => {
        tool.fresh(); tool.look(${eye}); tool.go(0.1); const at = flood.game.looked(), { bell } = flood.game; let swing = 0, rung = 0;
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' }));
        for (let i = 0; i < 180; i++) { tool.go(1 / 45); swing = Math.max(swing, Math.abs(bell.angle)); rung += bell.strikes.length; } return [at, swing, rung]; })()`));
      F.check(at === 'bell', `looking at the bell, the game sees ${at}`); F.check(swing > 0.4 && rung > 1, `E at the bell swings the bell to ${swing.toFixed(2)} rad and strikes ${rung} times`);
    }
    if (L.CELL) {                                  // someone in front of the barred door presses E: it opens, and E shuts it again
      const { hinge: [hx, hz], leaf, swing } = L.CELL, s = Math.sign(Math.sin(swing) * leaf), [at, open, shut] = await step('cell', () => page.evaluate(`(() => {
        tool.fresh(); tool.look(${hx + s * 1.8}, 1.6, ${hz + leaf / 2}, ${s < 0 ? -Math.PI / 2 : Math.PI / 2}, 0); tool.go(0.1); const at = flood.game.looked(), { cell } = flood.game;
        const press = () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' })); press(); tool.go(3); const open = cell.angle;
        flood.toggle('cell'); tool.go(3); return [at, open, cell.locked]; })()`));
      F.check(at === 'cell', `looking at the cell door, the game sees ${at}`); F.check(Math.abs(open - swing) < 0.1 && shut, `E opens the cell door to ${open.toFixed(2)} of ${swing}, and then it is ${shut ? 'shut' : 'not shut'} again`);
    }
    { const w = await step('frames', () => page.evaluate('tool.frames()')); F.check(!w, `playing: ${w}`); const u = await page.evaluate('tool.menu()'); F.check(!u, `menu: ${u}`); if (room === 'living') await mouseMenu(page, F); if (room === 'living') await monitorPicture(page, room); }
    for (const s of seeds) { const w = await step('random play', () => page.evaluate(`tool.play(${s}, ${seconds})`), `seed ${s}`); F.check(!w, `random play: ${w?.wrong}${w?.at ? ` after ${w.at} s. Last: ${w.last.join(', ')}` : ''}. Again: npm run play ${room} ${s} ${seconds}`); }
    // The stills below are compared with those of a page on which nobody played.
    const left = await step('mark', () => page.evaluate('tool.marked()'));
    F.check(left <= STRICT, `after playing, the same moment is drawn differently (${left.toFixed(1)} % of pixels): T.fresh in tools/lib/inpage.js leaves something`);
    const m = getMoments ? await step('wait for before', getMoments) : null;
    if (m) F.odd = await stills(page, m, (n, url) => savePicture(path.join(OUT, 'now', `${room}-${n}.png`), url));
    trouble(F, page); saw?.(page.stats.served);
  } catch (e) { F.check(false, brief(e)); } finally { await page?.close(); }
  return F;
}

// The lighter version on an upright phone.
export async function phoneRoom(dist, room, { saw } = {}) {
  const F = new Findings(`phone ${room}`); let page;
  try {
    page = await openRoom(dist, room, { lite: 1, width: 390, height: 780, mobile: true });
    const p = await step('picture', () => page.evaluate('(() => { tool.fresh(); flood.S.door = true; tool.go(4); return tool.picture(); })()'), 'phone'); savePicture(path.join(OUT, 'now', `${room}-phone.png`), p.url);
    F.check(p.spread > 0.008 && p.mean > 0.004 && p.mean < 0.97, 'the picture is blank'); await step('touch', () => thumbs(page, F, room)); F.note('phone MB', round(page.stats.bytes / 1e6, 1)); trouble(F, page); saw?.(page.stats.served);
  } catch (e) { F.check(false, e.message); } finally { await page?.close(); }
  return F;
}

const PLAY_TOOLS = ['tools/lib/play.mjs', 'tools/lib/inpage.js', 'tools/lib/chrome.mjs', 'tools/lib/game.mjs'];
const pubFiles = (served) => [...served].map((f) => path.join(ROOT, 'public', f)).filter((f) => fs.existsSync(f));
const passed = (d) => !d.fails.length;

// What play and phone of each room depend on, computed before build so edits mid-run cannot taint cached keys.
export async function playPlans(rooms, base, fresh = false) {
  const page = `${chromeVersion()} ${os.cpus()[0]?.model}`, out = {};
  for (const room of rooms) {
    const phoneHow = { kind: 'phone', tools: PLAY_TOOLS, page, room, liquids: ['water'] };
    const phonePlan = await needs(phoneHow);
    const nowId = await needs({ kind: 'play-id', tools: PLAY_TOOLS, page, room, liquids: 'all' });
    const hasBase = !!base?.layouts[room];
    const wasId = hasBase ? await needs({ kind: 'play-id', tools: PLAY_TOOLS, page, dir: base.dir, room, liquids: 'all' }) : null;
    const same = !fresh && !!wasId && nowId.key === wasId.key;
    const args = !hasBase ? ['new'] : same ? ['same'] : ['vs', wasId.key];
    const playHow = { kind: 'play', args, tools: PLAY_TOOLS, page, room, liquids: 'all' };
    const playPlan = await needs(playHow);
    out[room] = { room, same, withStills: hasBase && !same, play: { how: playHow, plan: playPlan }, phone: { how: phoneHow, plan: phonePlan } };
  }
  return out;
}

export const takePlay = ({ room, withStills, play: { how, plan } }, dist, s = {}, getMoments) => reuse(s, how, async (watch) => {
  const F = await playRoom(dist, room, { getMoments: withStills ? getMoments : undefined, saw: (served) => watch.saw(pubFiles(served)) });
  return { ...F };
}, {
  good: passed, plan,
  files: {
    dir: path.join(OUT, 'now'),
    list: (res) => [
      ...VIEWS.map((v) => `${room}-${v}.png`),
      ...(withStills ? VIEWS.filter((v) => !res.odd?.[v]).map((v) => `${room}-${still(v)}.png`) : []),
      ...(room === 'living' ? ['living-monitor-800x500.png'] : []),
    ],
  },
});

export const takePhone = ({ room, phone: { how, plan } }, dist, s = {}) => reuse(s, how, async (watch) => {
  const F = await phoneRoom(dist, room, { saw: (served) => watch.saw(pubFiles(served)) });
  return { ...F };
}, {
  good: passed, plan,
  files: {
    dir: path.join(OUT, 'now'),
    list: () => [
      `${room}-phone.png`,
      ...(room === 'living' ? ['living-monitor-390x780.png', 'living-monitor-360x640.png', 'living-monitor-780x390.png'] : []),
    ],
  },
});

// With a real mouse: the game holds it, Tab lets it go, and gives it back.
async function mouseMenu(page, F) {
  const held = (on, ms = 2000) => page.until(`!!document.pointerLockElement === ${on}`, ms), open = (on) => page.until(`document.querySelector('#panel').hidden === ${!on}`, 1000);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await page.evaluate('tool.fresh()'); await page.evaluate(`document.querySelector('#cover').style.display = 'none'; flood.S.noLock = false`);
  await page.click(300, 200); F.check(await held(true), 'a click does not take the mouse into the game');
  await page.key('Tab', 'down'); F.check(await open(true) && await held(false), 'Tab does not open the menu and let the mouse go');
  await sleep(450); await page.key('Tab', 'up'); F.check(await open(false) && await held(true), 'letting go of Tab does not go back into the game');
  await page.key('Tab', 'down'); await page.key('Tab', 'up'); await sleep(100); F.check(await open(true), 'a short Tab does not keep the menu open');
  for (const [w, h] of [[1280, 800], [1920, 1080], [1040, 700], [800, 500], [720, 480]]) {
    await page.resize(w, h); const bad = await page.evaluate('tool.screen()'); F.check(!bad, `with the menu open: ${bad}`);
    fs.mkdirSync(path.join(OUT, 'now'), { recursive: true }); fs.writeFileSync(path.join(OUT, 'now', `menu-open-${w}x${h}.png`), await page.screenshot());
  }
  await page.key('Tab', 'down'); await page.key('Tab', 'up'); F.check(await open(false) && await held(true), 'a second Tab does not go back into the game');
  for (const [w, h] of [[1280, 800], [1040, 700], [720, 480]]) { await page.resize(w, h); const bad = await page.evaluate('tool.screen()'); F.check(!bad, bad); fs.writeFileSync(path.join(OUT, 'now', `menu-shut-${w}x${h}.png`), await page.screenshot()); }
  await page.evaluate('document.exitPointerLock()'); await held(false); await page.resize(800, 500);
}

// What the performance monitor looks like over a running room, in .check/now. Pressing it again hides it.
async function monitorPicture(page, room) {
  const press = `document.querySelector('#perf').click()`;
  await page.evaluate(press);
  // Frames of 20 ms, with a pause after each: only then can the graphics card say how long it took.
  await page.evaluate(`(async () => {
    window.monitorClock ??= performance.now() + 1e6;
    for (let i = 0; i < 45; i++) { flood.frame((monitorClock += 20)); await new Promise((r) => setTimeout(r, 8)); }
  })()`);
  const [w, h] = await page.evaluate('[innerWidth, innerHeight]'), file = path.join(OUT, 'now', `${room}-monitor-${w}x${h}.png`);
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, await page.screenshot()); await page.evaluate(press);
}

// Real touches: the left thumb walks, the right one looks, the round button throws, and nothing overlaps.
async function thumbs(page, F, room) {
  const at = () => page.evaluate('({ x: flood.camera.position.x, z: flood.camera.position.z, yaw: flood.player.yaw, things: flood.phys.bodies.length })'), go = (s) => page.evaluate(`tool.go(${s})`);
  await page.evaluate(`tool.fresh(); document.querySelector('#play').click(); flood.S.pipe && flood.toggle('pipe'); flood.pick(3)`);
  const a = await at(); let up = await page.finger([[90, 640], [90, 610], [90, 580]]); await go(0.8); await up(); await go(0.4);
  const b = await at(); F.check(Math.hypot(a.x - b.x, a.z - b.z) > 0.15, 'the left thumb does not walk'); await go(0.5); const c = await at(); F.check(Math.hypot(c.x - b.x, c.z - b.z) < 0.1, 'the player keeps walking after the thumb is lifted');
  up = await page.finger([[300, 400], [270, 400], [240, 400]]); await up(); const d = await at(); F.check(Math.abs(d.yaw - c.yaw) > 0.1, 'the right thumb does not turn the view');
  const [x, y] = await page.evaluate(`(() => { const r = document.querySelector('#use').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
  up = await page.finger([[x, y]]); await go(0.1); await up(); F.check((await at()).things > d.things, 'the round button does not throw');
  for (const [w, h] of [[390, 780], [360, 640], [780, 390]]) { await page.resize(w, h); const bad = await page.evaluate('flood.player.swim = true, document.querySelector("#dive").hidden = false, tool.screen()'); F.check(!bad, bad);
    // Each of the three buttons opens its part from below, with nothing cut off, and a tap beside it closes it.
    for (const [open, inside] of [['#now', '#liquids'], ['#flows', '#sources'], ['#menu', '#more']]) {
      const spot = await page.evaluate(`(() => { const r = document.querySelector('${open}').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
      await (await page.finger([spot]))(); const on = await page.until(`document.querySelector('${inside}').getClientRects().length > 0`, 1500);
      F.check(on, `at ${w}x${h} a tap on ${open} does not open ${inside}`); const cut = await page.evaluate('tool.screen()'); F.check(!cut, `with ${inside} open: ${cut}`);
      const small = await page.evaluate(`[...document.querySelectorAll('#hud button')].filter((b) => b.getClientRects().length && (b.offsetHeight < 44 || b.offsetWidth < 40 || b.scrollWidth > b.clientWidth + 1)).map((b) => b.textContent + ' ' + b.offsetWidth + 'x' + b.offsetHeight)`);
      F.check(!small.length, `at ${w}x${h} too small for a thumb or its text: ${small.join(', ')}`);
      if (room === 'living') fs.writeFileSync(path.join(OUT, 'now', `menu-phone-${inside.slice(1)}-${w}x${h}.png`), await page.screenshot());
      const drops = await at(); await (await page.finger([[w / 2, h * 0.27]]))(); await page.until(`document.querySelector('#panel').hidden`, 1500);
      F.check(await page.evaluate(`document.querySelector('#panel').hidden`) && (await at()).things === drops.things, `a tap beside ${inside} does not just close it`);
    }
    await page.evaluate(`document.querySelector('#perf').click()`);
    const seen = await page.evaluate(`document.querySelector('#monitor').hidden ? 'Performance does not show the performance monitor' : tool.screen()`);
    F.check(!seen, seen); await page.evaluate(`document.querySelector('#perf').click()`);
    if (room === 'living') await monitorPicture(page, room); }
}

// The menu: every room there, every picture loaded, nothing cut off, and a click opens the room.
export async function menu(dist) {
  const F = new Findings('menu'), server = await serve(dist), names = Object.values(LAYOUTS).map((l) => l.name); let page;
  try {
    page = await openPage(server.url, { width: 1280, height: 800 });
    F.check(await page.until(`document.querySelectorAll('#rooms button').length > 0 && [...document.querySelectorAll('#rooms img')].every((i) => i.complete)`), 'the menu does not appear');
    const cards = await page.evaluate(`[...document.querySelectorAll('#rooms button')].map((b) => [b.textContent, b.querySelector('img').naturalWidth])`);
    F.check(cards.map((c) => c[0]).join() === names.join(), `the menu shows ${cards.map((c) => c[0]).join(', ')}, expected ${names.join(', ')}`); F.check(cards.every((c) => c[1]), `no picture for ${cards.filter((c) => !c[1]).map((c) => c[0]).join(', ')}`);
    for (const [w, h] of [[1440, 900], [1024, 667], [844, 390], [375, 667]]) {
      await page.resize(w, h, w < 900); const bad = await page.evaluate(`[...document.querySelectorAll('#rooms button')].filter((b) => { const r = b.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 1 || r.width < 60 || b.scrollWidth > b.clientWidth + 1; }).map((b) => b.textContent)`);
      F.check(!bad.length, `at ${w}x${h} these cards are cut off: ${bad.join(', ')}`); fs.mkdirSync(path.join(OUT, 'now'), { recursive: true }); fs.writeFileSync(path.join(OUT, 'now', `menu-${w}x${h}.png`), await page.screenshot());
    }
    // Room to grow: with more rooms than now, can you still get to the title and to the last card?
    for (const more of [0, 1, 6]) for (const [w, h] of [[1440, 900], [1024, 667], [844, 390], [375, 667]]) {
      await page.resize(w, h, w < 900); const cut = await page.evaluate(`(() => {
        const g = document.querySelector('#rooms'), c = document.querySelector('#cover'), n = ${names.length + more}; while (g.children.length < n) g.append(g.children[0].cloneNode(true));
        const box = (e) => e.getBoundingClientRect(); c.scrollTop = 0; if (box(document.querySelector('h1')).top < 0) return 'the title';
        c.scrollTop = 1e6; const last = box(g.lastElementChild).bottom; c.scrollTop = 0; return last > innerHeight ? 'the last room' : null; })()`);
      F.check(!cut, `with ${names.length + more} rooms at ${w}x${h} you cannot get to ${cut}`);
    }
    await page.resize(375, 667, true); await page.touchable(); const lift = await page.finger([[180, 500], [180, 440], [180, 360], [180, 280], [180, 200]]); await lift();
    F.check(await page.until(`document.querySelector('#cover').scrollTop > 20`, 2000), 'a finger does not scroll the menu on a phone');
    await page.resize(1280, 800, false); await page.evaluate(`document.querySelector('#rooms button').click()`); F.check(await page.until(`!!window.flood && !document.querySelector('#play').hidden`), 'clicking the first room does not open it');
    trouble(F, { errors: page.errors, stats: server.stats });
  } catch (e) { F.check(false, e.message); } finally { await page?.close(); server.close(); }
  return F;
}
