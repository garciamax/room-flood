// npm run try mud visc=0.01 dens=1.2     mud with other settings, next to mud as it is
// npm run try mud                        mud as it is, measured
// npm run try -- mud --list              its settings, what they are now and how far they go
//   --preset <file or JSON>              what the panel of the lab copies, instead of settings
//   --prop duck                          the thing that stands in the way and floats, otherwise a crate
//   --scene pour,float                   pour: hosed on a dry floor. float: a thing falls into a room full of it
//   --seconds 10  --runs 4               how long, and how many runs with different chance
//   --no-browser                         no pictures
//   --out <dir>                          for pictures and numbers, instead of .check
// Nothing in the game changes. Pictures and curves are in .check/try.png, all numbers over time in .check/try.json.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { OUT, ROOT, PROPS, setOut, pool, acquireLock } from './lib/util.mjs';
import { build } from './lib/build.mjs';
import { desk } from './lib/compare.mjs';
import { LIQUIDS } from './lib/liquids.mjs';
import { step } from './lib/metrics.mjs';
import { trySim, table, tryPictures, curves, tidy } from './lib/try.mjs';
import { Tweaks, paramsOf, read } from '../src/lab/params.js';

const stop = (m) => { console.error(`FAIL  ${m}`); process.exit(2); }, args = process.argv.slice(2), began = Date.now();
const take = (k) => { const i = args.indexOf(k); if (i < 0) return null; const v = args.splice(i, 2)[1]; return v ?? stop(`${k} needs a value`); };
const flag = (k) => { const i = args.indexOf(k); if (i >= 0) args.splice(i, 1); return i >= 0; };
const given = take('--preset'), prop = take('--prop') ?? 'crate', scenes = (take('--scene') ?? 'pour,float').split(',');
const seconds = Number(take('--seconds') ?? 10), runs = Number(take('--runs') ?? 4), out = take('--out'), list = flag('--list'), browser = !flag('--no-browser');

let preset = { set: {} };
if (given) try { preset = JSON.parse(given.trim().startsWith('{') ? given : fs.readFileSync(given, 'utf8')); } catch (e) { stop(`the preset cannot be read: ${e.message}`); }
const ids = args.filter((a) => !a.includes('=')), liquid = ids[0] ?? preset.liquid, set = { ...preset.set };
if (ids.length > 1 || !liquid) stop(`name one liquid: ${LIQUIDS.map((l) => l.id).join(', ')}. For example: npm run try mud visc=0.01`);
for (const a of args.filter((q) => q.includes('='))) {
  const [k, v] = a.split('='); set[k] = v.startsWith('#') ? v : v.includes(',') ? v.split(',').map(Number) : v === '' ? NaN : Number(v);
}
const tweaks = new Tweaks(structuredClone(LIQUIDS));
try { tweaks.apply({ liquid, set }); } catch (e) { stop(e.message); }
if (!PROPS[prop]) stop(`--prop takes a name from src/props.js, not ${prop}`);
if (!scenes.every((s) => ['pour', 'float'].includes(s))) stop('--scene takes pour, float or both');
if (!(seconds >= 5 && seconds <= 120) || !(Number.isInteger(runs) && runs >= 1 && runs <= 20)) stop('--seconds goes from 5 to 120, --runs from 1 to 20');
if (list) {
  const l = tweaks.liquid(liquid);
  for (const p of paramsOf(l)) console.log(`${p.key.padEnd(12)} ${String(read(l, p.key)).padEnd(18)} ${(p.type === 'css' ? '#rrggbb' : p.type === 'light' ? `r,g,b up to ${p.max}` : `${p.min} to ${p.max} ${p.unit}`).padEnd(26)} ${p.hint}`);
  process.exit(0);
}
if (out) setOut(out); acquireLock(OUT);
for (const n of ['try', 'try.png', 'try.json']) fs.rmSync(path.join(OUT, n), { recursive: true, force: true });

const changed = tweaks.preset(liquid).set, both = Object.keys(changed).length > 0, sides = both ? { before: {}, now: changed } : { now: changed };
const found = Object.fromEntries(scenes.map((s) => [s, { before: [], now: [] }])), jobs = [];
for (let seed = 1; seed <= runs; seed++) for (const scene of scenes) for (const [side, s] of Object.entries(sides)) {
  jobs.push(async () => { found[scene][side][seed - 1] = await step('run', () => trySim({ scene, liquid, set: s, prop, seconds, seed }), scene, { side, seed }); });
}
// The pictures at the same time as the runs, but nothing beside the ones that are timed.
const pictures = (async () => {
  if (!browser) return []; const dist = await build(); if (!dist) throw new Error('the game does not build');
  return tryPictures(dist, { liquid, set: changed, prop }, both);
})();
const cores = Math.max(1, Math.min(8, os.availableParallelism() - (browser ? 4 : 2)));
let rows; try { [rows] = await Promise.all([pictures, pool(jobs, cores)]); } catch (e) { stop(e.message); }
const speed = { before: [], now: [] };
for (let i = 0; i < 2; i++) for (const [side, s] of Object.entries(sides)) {
  const at = scenes.at(-1); speed[side].push((await step('time', () => trySim({ scene: at, liquid, set: s, prop, seconds: 5, seed: 1 }), at, { side })).pace);
}

// --- the report
const say = (v) => (v === undefined ? '' : v === null ? 'never' : tidy(v)), line = (k, a, b, more = '') => console.log(`  ${k.padEnd(30)}${both ? say(a).padStart(10) : ''}${say(b).padStart(10)}  ${more}`.trimEnd());
const told = Object.entries(changed).map(([k, v]) => `${k} ${read(LIQUIDS.find((l) => l.id === liquid), k)} -> ${v}`).join(', '); let bad = 0;
console.log(`${liquid}${both ? `: ${told}` : ' as it is'}, with ${prop}, ${runs} runs of ${seconds} s`);
for (const scene of scenes) {
  const { before, now } = found[scene]; console.log(`\n${scene.padEnd(32)}${both ? '    before' : ''}       now`);
  for (const [k, a, b, note] of table(both ? before : null, now)) line(k, a, b, note);
  for (const [side, l] of Object.entries(found[scene])) for (const w of new Set(l.flatMap((r) => r.summary.warn))) { console.log(`  WARN  ${side}: ${w}`); bad++; }
}
const best = (side, k, q) => (speed[side].length ? Math.min(...speed[side].map((p) => p[k][q])) : undefined);
console.log(`\n${'one step (1/60 s), ms'.padEnd(32)}${both ? '    before' : ''}       now`);
for (const [k, name] of [['all', 'everything'], ['water', 'water'], ['stains', 'stains'], ['things', 'things'], ['drops', 'drops']]) line(name, best('before', k, 'usual'), best('now', k, 'usual'));
line('everything, slowest of 20', best('before', 'all', 'slow'), best('now', 'all', 'slow'));

fs.writeFileSync(path.join(OUT, 'try.json'), JSON.stringify({ preset: { liquid, set: changed }, prop, seconds, found, speed }));
const d = await desk(); await d.sheet('try.png', [...rows, ...scenes.map((s) => curves(s, prop, both ? found[s].before : null, found[s].now))], 540, 338); await d.close();
const at = path.relative(ROOT, OUT) || '.';
console.log(`\n${bad ? `${bad} warnings` : 'No warnings'}, ${Math.round((Date.now() - began) / 1000)} s. Look at ${at}/try.png. All numbers over time: ${at}/try.json`);
console.log(`To play with it, npm run dev and then: /?room=lab&prop=${prop}&tweak=${encodeURIComponent(JSON.stringify({ liquid, set: changed }))}`);
process.exit(0);
