// Tries one prop on its own in the lab: shape, weight, cost, standing, floating, carrying, throwing, and pictures.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, OUT, PROPS, Findings } from './util.mjs';
import { openRoom, savePicture } from './game.mjs';
import { readSizes } from './build.mjs';
import { step } from './metrics.mjs';

const PAGE = fs.readFileSync(path.join(ROOT, 'tools/lib/asset-page.js'), 'utf8');
const { prop: LIMITS } = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/limits.json'), 'utf8'));
const VIEWS = ['front', 'back', 'below', 'shape', 'water'], cm = (m) => Math.round(m * 100);
const HOLES = 1;                                   // percent of what you see from the worst side

// Returns findings, with looks: what a person has to decide.
export async function tryAsset(dist, name) {
  const F = new Findings(`asset ${name}`), p = PROPS[name], at = `src/props/${name}.js`; F.looks = []; let page;
  try {
    page = await openRoom(dist, 'lab', { props: [name], width: 640, height: 480 }); await page.evaluate(PAGE);
    const run = (k) => step(k, () => page.evaluate(`asset.${k}()`), name), save = (k, url) => savePicture(path.join(OUT, 'assets', `${name}-${k}.png`), url);

    const cost = await run('cost'), [x, y, z] = cost.half, big = Math.max(x, y, z) * 2;
    F.note('cm', [x, y, z].map((v) => cm(v * 2)).join('x')); F.note('kg', p.mass); F.note('triangles', cost.triangles); F.note('texture MB', cost['texture MB']);
    // Longer than that is most often a model in the wrong unit. A thing that really is says how long.
    if (p.long) F.check(Math.abs(big - p.long) < p.long * 0.01, `it is ${cm(big)} cm at its longest, but ${at} says ${cm(p.long)}`);
    else F.check(big > 0.03 && big < 2.2, `it is ${cm(big)} cm at its longest. Models are in metres. If that is its real size, say so with long`);
    F.check(readSizes()[name]?.every((v, i) => Math.abs(v - cost.half[i]) < 0.003), 'its size is not in tools/prop-sizes.json, or has changed: npm run prop-sizes');
    for (const [k, most] of Object.entries(LIMITS)) F.check(cost[k] <= most, `${k} is ${cost[k]}, the limit for one prop is ${most}`);
    for (const b of cost.bad) F.check(false, b);

    const holes = await run('holes');
    if (!F.check(holes.share <= HOLES, `seen from ${side(holes.from)}, ${holes.share}% of it is a hole (red in the picture): a part is inside out or open. Turn its faces round, or use side: THREE.DoubleSide`)) save('holes', holes.url);

    const fit = await run('fit'), r = Math.hypot(x, y, z), full = fit.displaced / fit.volume;
    F.check(full < 1.25, `${p.mass} kg at rel ${p.rel} takes up ${(fit.displaced * 1000).toFixed(1)} l, but what it collides as holds only ${(fit.volume * 1000).toFixed(1)} l: check mass, rel and parts`);
    if (fit.out > r * 0.5) F.looks.push(`${name}: parts of it stick out ${cm(fit.out)} cm from what it collides as`);
    if (fit.empty > r * 0.5) F.looks.push(`${name}: what it collides as reaches ${cm(fit.empty)} cm beyond what you see`);

    const s = await run('stand');
    F.check(s.still !== null, 'set down on the floor, it does not come to rest within 5 s');
    F.check(s.gap < 0.03, `standing, it hovers ${(s.gap * 100).toFixed(1)} cm above the floor: its parts reach lower than the model`);
    F.check(s.gap > -0.03, `standing, it sinks ${(-s.gap * 100).toFixed(1)} cm into the floor: its parts do not reach down to the end of the model`);
    F.note('set down', s.tilt > 20 ? 'falls over' : 'stands');

    const w = await run('float'); save('water', w.url);
    if (!p.rail) {
      const share = Math.round(w.wet * 100), calm = Math.max(0.05, big * 0.15);   // big things ride the swell longer
      if (p.rel < 0.95) {
        F.check(w.under < r + 0.05, `rel ${p.rel} should float, but it lies ${cm(w.under)} cm under the surface`); F.note('floats', `${share}% under`);
        F.check(!w.again, `in calm water it leaps out and splashes down again, ${w.again} times after the first 2 s: something keeps pushing it`);
        F.check(w.bob < calm, `6 s after it fell into calm water it still bobs ${cm(w.bob)} cm up and down: something keeps pushing it`);
        if (w.bob < calm) F.check(Math.abs(w.wet - p.rel) < 0.15, `floating, ${share}% of it is under water. With rel ${p.rel} that should be about ${Math.round(p.rel * 100)}%`);
      } else if (p.rel > 1.05) { F.check(w.gap < 0.1, `rel ${p.rel} should sink, but after 6 s it is still ${cm(w.gap)} cm above the floor`); F.note('floats', 'no, sinks'); }
    }
    const c = await run('carry');
    F.check(c.got, 'the player cannot take hold of it: looking at its middle, there is nothing to grab');
    if (c.got && !p.rail) F.check(c.up > 0.2, `picked up, it rises only ${cm(c.up)} cm`);
    const t = await run('throws'); F.check(!t, `thrown about: ${t}`);

    for (const [k, v] of Object.entries(await run('pictures'))) save(k, v.url);
    trouble(F, page); await page.close(); page = null;
    page = await openRoom(dist, 'lab', { props: [name], lite: 1, width: 390, height: 780, mobile: true }); trouble(F, page, ' in the phone version');
  } catch (e) { F.check(false, `${at}: ${e.message.split('\n    at ')[0]}`); } finally { await page?.close(); }
  return F;
}

const side = ([x, y, z]) => [y > 0 && 'above', y < 0 && 'below', z > 0 && 'the front (+z)', z < 0 && 'the back (-z)', x > 0 && 'the +x side', x < 0 && 'the -x side'].filter(Boolean).join(', ');
const trouble = (F, page, where = '') => {
  F.check(!page.errors.length, `errors${where}: ${[...new Set(page.errors.map((m) => m.split('\n')[0].slice(0, 200)))].slice(0, 3).join(' | ')}`);
  F.check(!page.stats.missing.length, `files that could not be loaded${where}: ${[...new Set(page.stats.missing)].join(', ')}`);
};

// One row of pictures for each prop: .check/assets.png
export async function assetSheet(d, names) {
  const row = (n) => [...VIEWS, 'holes'].filter((v) => d.has(`assets/${n}-${v}.png`)).map((v) => [`${n}: ${v === 'shape' ? 'what it collides as' : v}`, `assets/${n}-${v}.png`]);
  const rows = names.map(row).filter((r) => r.length), size = rows.length < 4 ? [440, 330] : [320, 240];
  if (rows.length) await d.sheet('assets.png', rows, ...size); return rows.length > 0;
}
