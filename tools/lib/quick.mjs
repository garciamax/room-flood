// For npm run check -- --quick: opens a room once, sees that it works, and says in words what is different about how
// it is drawn. A difference here is no failure: only pictures tell whether it can be seen, and those are for the full check.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { ROOT, OUT, LAYOUTS, Findings } from './util.mjs';
import { openRoom, savePicture } from './game.mjs';
import { readSizes } from './build.mjs';
import { step } from './metrics.mjs';

const SCENE = fs.readFileSync(path.join(ROOT, 'tools/lib/scene.js'), 'utf8');
const stamp = createHash('sha1').update(SCENE).update(fs.readFileSync(path.join(ROOT, 'tools/lib/inpage.js'))).digest('hex').slice(0, 10);
const list = async (page) => { await page.evaluate(`${SCENE}; null`); return page.evaluate('tool.scene()'); };

// The scene of the version to compare with, kept with that version.
export const sceneBefore = (base, room) => step('scene before', async (s) => {
  const file = path.join(base.dir, `scene-${stamp}`, `${room}.json`);
  s.cached = fs.existsSync(file);
  if (s.cached) return JSON.parse(fs.readFileSync(file, 'utf8'));
  const page = await openRoom(base.dist, room, { layouts: base.layouts });
  try {
    const found = await list(page); fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(found)); return found;
  } finally { await page.close(); }
}, room);

// Loads, draws dry and flooded, and builds all that can be thrown, without errors.
export async function openOnce(dist, room) {
  const F = new Findings(`open ${room}`); let page, scene = null;
  try {
    page = await openRoom(dist, room); scene = await step('scene', () => list(page), room);
    for (const [name, js] of [['start', 'tool.fresh(); tool.go(0.5);'], ['flood', 'tool.fresh(); flood.S.door = true; tool.go(4);']]) {
      const p = await step('picture', () => page.evaluate(`(() => { ${js} return tool.picture(); })()`), name); savePicture(path.join(OUT, 'now', `${room}-${name}.png`), p.url);
      F.check(p.spread > 0.008 && p.mean > 0.004 && p.mean < 0.97, `the picture "${name}" is blank`);
    }
    const wrong = await page.evaluate('tool.wrong()'); F.check(!wrong, `after 4 s of flood: ${wrong}`);
    const known = readSizes(), near = (a, b) => a && b.every((v, i) => Math.abs(v - a[i]) < 0.003);
    const sizes = Object.entries(await page.evaluate('tool.sizes()')).filter(([n, h]) => !near(known[n], h)).map(([n]) => n);
    F.check(!sizes.length, `the size of ${sizes.join(', ')} changed: npm run prop-sizes`);
    for (const [n, half, why] of await page.evaluate(`tool.toss(${JSON.stringify(LAYOUTS[room].TOSS)})`)) F.check(half, `throwing "${n}" would fail: ${why}`);
    F.check(!page.errors.length, `errors in the browser: ${[...new Set(page.errors)].slice(0, 3).join(' | ')}`);
    F.check(!page.stats.missing.length, `files that could not be loaded: ${[...new Set(page.stats.missing)].join(', ')}`);
  } catch (e) { F.check(false, e.message.split('\n    at ')[0]); } finally { await page?.close(); }
  return { F, scene };
}

// What is in one list and not in the other, each as often as it occurs.
function without(a, b, key) {
  const left = new Map(); for (const v of b) left.set(key(v), (left.get(key(v)) ?? 0) + 1);
  return a.filter((v) => { const k = key(v), n = left.get(k) ?? 0; if (n) left.set(k, n - 1); return !n; });
}
const say = (v) => { const t = String(v ?? 'none'); return t.length > 40 ? `${t.slice(0, 37)}...` : t; };
const change = (k, p, q) => {
  if (k === 'shape' || k === 'copies' || k === 'tints') return `${k} changed`;
  if (k !== 'place') return `${k} ${say(p)} -> ${say(q)}`;
  const [a, b] = [p, q].map((t) => t.split(' ').map(Number)), far = Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]);
  return far > 0.0005 ? `moved ${far.toFixed(3)} m` : 'turned or resized';
};
const fields = (p, q) => [...new Set([...Object.keys(p), ...Object.keys(q)])].filter((k) => p[k] !== q[k]).map((k) => change(k, p[k], q[k]));
const called = (t) => `${t.name || 'unnamed'} (${t.kind}${t.kind === 'pass' ? '' : ` at ${t.spot.join(', ')}`})`;

// Textures that differ by no more than the pictures of the full check may, 2 of 255 steps, count as the same.
function sameTextures(was, now) {
  const px = (t) => Buffer.from(t, 'base64'), old = Object.entries(was.pixels).map(([k, t]) => [k, px(t)]), alias = new Map();
  for (const [k, t] of Object.entries(now.pixels)) {
    if (was.pixels[k]) continue;
    const a = px(t), hit = old.find(([, b]) => a.every((v, i) => Math.abs(v - b[i]) <= 2)); if (hit) alias.set(k, hit[0]);
  }
  return alias.size ? JSON.parse(JSON.stringify(now).replace(/px-\w+/g, (k) => alias.get(k) ?? k)) : now;
}

// Every difference in words, one per thing.
export function sceneDiff(was, now) {
  now = sameTextures(was, now);
  const out = [], key = (t) => JSON.stringify(t);
  const gone = without(was.things, now.things, key), fresh = without(now.things, was.things, key);
  // What changed and what it was before: the same kind and name, as near and as like it as possible.
  const pairs = gone.flatMap((g) => fresh.filter((n) => n.kind === g.kind && n.name === g.name).map((n) => {
    const far = Math.hypot(...g.spot.map((v, i) => v - n.spot[i]));
    return [far + (g.tris === n.tris ? 0 : 1) + (g.is.shape === n.is.shape ? 0 : 1), g, n];
  })).sort((a, b) => a[0] - b[0]), done = new Set();
  for (const [, g, n] of pairs) {
    if (done.has(g) || done.has(n)) continue; done.add(g); done.add(n);
    const all = fields(g.is, n.is); out.push(`${called(n)}: ${all.slice(0, 4).join('; ')}${all.length > 4 ? `; and ${all.length - 4} more` : ''}`);
  }
  for (const g of gone) if (!done.has(g)) out.push(`${called(g)}: gone`);
  for (const n of fresh) if (!done.has(n)) out.push(`${called(n)}: new`);
  for (const t of fields(was.shared, now.shared)) out.push(`shared by many materials: ${t}`);
  for (const t of fields(was.drawing, now.drawing)) out.push(`drawing: ${t}`);
  // Shaders: grouped by the first line that is different, because one edit reaches many of them.
  const old = without(was.shaders, now.shaders, (s) => s.text), next = without(now.shaders, was.shaders, (s) => s.text), lines = new Set();
  for (const s of next) {
    // Its earlier self is the one with the fewest lines that are not in it.
    const mine = new Set(s.text.split('\n')), miss = old.map((o) => o.text.split('\n').filter((l) => !mine.has(l)).length);
    const i = miss.indexOf(Math.min(...miss)), from = i < 0 || miss[i] > 40 ? null : old.splice(i, 1)[0].text.split('\n');
    const line = from ? s.text.split('\n').find((l, k) => l !== from[k]) ?? 'lines removed' : 'new';
    lines.add(line);
  }
  for (const line of lines) out.push(`shader code changed: ${line.trim().slice(0, 100)}`);
  if (old.length) out.push(`${old.length} shader${old.length > 1 ? 's' : ''} no longer used`);
  return out;
}

// Which rooms could have come to move differently. The simulation gives the same result every time, so others need no run.
export function mustSimulate(base, what, movers, rooms) {
  const same = (f) => { try { return fs.readFileSync(path.join(ROOT, f)).equals(fs.readFileSync(path.join(base.dir, f))); } catch { return false; } };
  const all = ['package.json', 'package-lock.json', 'tools/sim.mjs', 'tools/lib/parts.mjs', 'tools/lib/util.mjs', 'tools/prop-sizes.json', 'tools/limits.json'].some((f) => !same(f));
  return rooms.filter((r) => all || !base.layouts[r] || what.own[r].includes(`src/rooms/${r}/layout.js`) || movers(what, base, r).length);
}
