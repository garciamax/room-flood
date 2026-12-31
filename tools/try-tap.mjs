// npm run try-tap speed=2.4 spread=0.02    a tap with other settings, next to the tap as it is
// npm run try-tap                          the tap as it is, measured
// npm run try-tap -- --list                its settings, what they are now and how far they go
// These come after a --, or npm keeps them for itself: npm run try-tap -- --sweep speed=1,1.8,3
//   --sweep speed=1,1.8,3                  one column for each; given twice, for each pair. Beside settings: with those
//   --preset <file or JSON>                what the panel of the sandbox copies: {"tap":{"speed":2.4}}
//   --liquid slime                         what comes out, otherwise water
//   --scene "wall 1,eight"                 only these: wall 1, wall 0.5, wall 0.2, eight, under, crate
//   --seconds 3  --runs 4                  how long is measured, and how many runs with different chance
//   --no-browser                           no pictures
//   --out <dir>                            for pictures and numbers, instead of .check
// Nothing in the game changes. The settings are in src/spigot-params.js. Pictures are in .check/try-tap.png, all
// numbers of every run in .check/try-tap.json.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { OUT, ROOT, setOut, pool, acquireLock } from './lib/util.mjs';
import { build } from './lib/build.mjs';
import { desk } from './lib/compare.mjs';
import { LIQUIDS } from './lib/liquids.mjs';
import { step } from './lib/metrics.mjs';
import { table, tidy } from './lib/try.mjs';
import { tapSim, tapPictures, least, SCENES, SAY } from './lib/try-tap.mjs';
import { SPIGOT, SPIGOT_PARAMS, SpigotTweaks } from '../src/spigot-params.js';

const stop = (m) => { console.error(`FAIL  ${m}`); process.exit(2); }, args = process.argv.slice(2), began = Date.now();
const take = (k) => { const i = args.indexOf(k); if (i < 0) return null; const v = args.splice(i, 2)[1]; return v ?? stop(`${k} needs a value`); };
const flag = (k) => { const i = args.indexOf(k); if (i >= 0) args.splice(i, 1); return i >= 0; };
const sweeps = []; for (let v; (v = take('--sweep')); ) sweeps.push(v);
const given = take('--preset'), liquid = take('--liquid') ?? 'water', only = take('--scene'), out = take('--out');
const seconds = Number(take('--seconds') ?? 3), runs = Number(take('--runs') ?? 4), list = flag('--list'), browser = !flag('--no-browser');

if (list) {
  for (const p of SPIGOT_PARAMS) console.log(`${p.key.padEnd(10)} ${String(SPIGOT[p.key]).padEnd(8)} ${`${p.min} to ${p.max} ${p.unit}`.padEnd(22)} ${p.hint}`);
  process.exit(0);
}
const pair = (a) => { const i = a.indexOf('='); return i < 1 ? stop(`${a}: a setting is written as speed=2.4`) : [a.slice(0, i), a.slice(i + 1)]; };
const number = (v) => (v.trim() === '' || Number.isNaN(Number(v)) ? stop(`"${v}" is not a number`) : Number(v));
let preset = { tap: {} };
if (given) try { preset = JSON.parse(given.trim().startsWith('{') ? given : fs.readFileSync(given, 'utf8')); } catch (e) { stop(`the preset cannot be read: ${e.message}`); }
const tweaks = new SpigotTweaks(), valid = (tap) => { try { tweaks.apply({ tap }); } catch (e) { stop(e.message); } const p = tweaks.preset().tap; tweaks.reset(); return p; };
try { tweaks.apply(preset); tweaks.reset(); } catch (e) { stop(e.message); }
const set = valid({ ...preset.tap, ...Object.fromEntries(args.map((a) => { const [k, v] = pair(a); return [k, number(v)]; })) });
const k = LIQUIDS.findIndex((l) => l.id === liquid), scenes = only ? only.split(',').map((s) => s.trim()) : Object.keys(SCENES);
if (k < 0) stop(`--liquid takes one of ${LIQUIDS.filter((l) => !l.loose).map((l) => l.id).join(', ')}, not ${liquid}`);
if (LIQUIDS[k].loose) stop(`${liquid} does not run through a tap`);
const odd = scenes.find((s) => !SCENES[s]); if (odd !== undefined) stop(`--scene takes ${Object.keys(SCENES).join(', ')}, not "${odd}"`);
if (!(seconds >= 2 && seconds <= 60) || !(Number.isInteger(runs) && runs >= 1 && runs <= 20)) stop('--seconds goes from 2 to 60, --runs from 1 to 20');

// --- the columns: the tap as it is, and each experiment
let tries = [['', {}]];
for (const s of sweeps) { const [key, v] = pair(s); tries = tries.flatMap(([name, t]) => v.split(',').map((one) => [`${name}${name ? ' ' : ''}${key}=${one}`, { ...t, [key]: number(one) }])); }
tries = tries.map(([name, t]) => [name || 'now', valid({ ...set, ...t })]);
const plain = tries.length === 1 && !Object.keys(tries[0][1]).length;
const sides = plain ? tries : [['before', {}], ...tries], LAST = plain ? 0 : 1;
if (sides.length > 9) stop(`${tries.length} experiments are too many at once, 8 are the most`);

if (out) setOut(out); acquireLock(OUT);
for (const n of ['try-tap', 'try-tap.png', 'try-tap.json']) fs.rmSync(path.join(OUT, n), { recursive: true, force: true });
const found = Object.fromEntries(scenes.map((s) => [s, sides.map(() => [])])), jobs = [];
for (let seed = 1; seed <= runs; seed++) for (const scene of scenes) for (const [i, [side, tap]] of sides.entries()) {
  jobs.push(async () => { found[scene][i][seed - 1] = await step('run', () => tapSim({ scene, liquid, set: tap, seconds, seed }), scene, { side, seed }); });
}
const pictures = (async () => {
  if (!browser) return []; const dist = await build(); if (!dist) throw new Error('the game does not build');
  return pool(sides.map((side, i) => () => tapPictures(dist, side, liquid, k, i)), 2);
})();
const cores = Math.max(1, Math.min(6, os.availableParallelism() - (browser ? 4 : 2)));
let rows; try { [rows] = await Promise.all([pictures, pool(jobs, cores)]); } catch (e) { stop(e.message); }
// Nothing beside the ones that are timed. The best of several: whatever else the computer does only makes it slower.
const slow = scenes.includes('eight') ? 'eight' : scenes.at(-1), speed = sides.map(() => []);
for (let n = 0; n < (sides.length > 4 ? 1 : 2); n++) for (const [i, [side, tap]] of sides.entries()) {
  speed[i].push((await step('time', () => tapSim({ scene: slow, liquid, set: tap, seconds: 3, seed: 1 }), slow, { side })).pace);
}

// --- the report
const W = Math.max(9, ...sides.map(([n]) => n.length)) + 2, wide = 28;
const say = (v) => (v === undefined ? '' : v === null ? 'never' : tidy(v));
const line = (name, l, more = '') => console.log(`  ${name.padEnd(wide)}${l.map((v) => say(v).padStart(W)).join('')}  ${more}`.trimEnd());
const head = (text) => console.log(`\n${text.padEnd(wide + 2)}${sides.map(([n]) => n.padStart(W)).join('')}`);
const told = Object.entries(set).map(([key, v]) => `${key} ${SPIGOT[key]} -> ${v}`).join(', '); let bad = 0;
console.log(`A tap${liquid === 'water' ? '' : ` with ${liquid}`}${told ? `: ${told}` : plain ? ' as it is' : ''}, ${runs} runs of ${seconds} s${runs > 1 ? '' : '. With one run nobody knows what is chance, so nothing is marked'}`);
for (const scene of scenes) {
  head(scene); console.log(`  (${SAY[scene]})`); const all = found[scene];
  const tables = all.slice(LAST).map((now) => table(plain ? null : all[0], now, least));
  // A row that says nothing in one table is left out there, so each is looked up by its name.
  const names = [...new Set(tables.flatMap((t) => t.map(([n]) => n)))];
  for (const n of names) {
    const at = tables.map((t) => t.find(([m]) => m === n) ?? []), hit = at.flatMap((r, i) => (r[3] && runs > 1 ? [i] : []));
    const which = tries.length > 1 ? `: ${hit.map((i) => tries[i][0]).join(', ')}` : '';
    line(n, [...(plain ? [] : [at.find((r) => r[1] !== undefined)?.[1]]), ...at.map((r) => r[2])], hit.length ? `CHANGED${hit.length === tries.length ? '' : which}` : '');
  }
  for (const [i, l] of all.entries()) {
    const warn = new Set(l.flatMap((r) => r.warn)); if (scene === 'eight' && l[0].taps < 8) warn.add(`only ${l[0].taps} taps, maxTaps allows no more`);
    for (const w of warn) { console.log(`  WARN  ${sides[i][0]}: ${w}`); bad++; }
  }
}
const best = (key, q) => speed.map((l) => Math.min(...l.map((p) => p[key][q])));
head(`one step (1/60 s) of "${slow}", ms`);
line('everything', best('all', 'usual')); line('everything, slowest of 20', best('all', 'slow'));
line('the taps', best('taps', 'usual')); line('drops', best('drops', 'usual')); line('drops, slowest of 20', best('drops', 'slow'));

fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'try-tap.json'), JSON.stringify({ liquid, seconds, sides, found, speed }));
if (browser) { const d = await desk(); await d.sheet('try-tap.png', rows, 540, 338); await d.close(); }
const at = path.relative(ROOT, OUT) || '.';
console.log(`\n${bad ? `${bad} warnings` : 'No warnings'}, ${Math.round((Date.now() - began) / 1000)} s.${browser ? ` Look at ${at}/try-tap.png.` : ''} All numbers: ${at}/try-tap.json`);
if (tries.length === 1) console.log(`To play with it, npm run dev and then: /?room=lab&tap${plain ? '' : `=${encodeURIComponent(JSON.stringify({ tap: tries[0][1] }))}`}`);
process.exit(0);
