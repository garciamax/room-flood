// npm run liquids                every liquid the hose and the bucket can pour
// npm run liquids slime beer     these
//   --no-browser                 only how they move
// Tries each one in the lab: on a dry floor, in water, with a crate, on a wall, drained and washed off. Prints PASS
// or FAIL with what to do, and leaves pictures in .check/liquids.png. The settings are in src/liquids.js.
import fs from 'node:fs';
import path from 'node:path';
import { OUT, pool } from './lib/util.mjs';
import { build } from './lib/build.mjs';
import { desk } from './lib/compare.mjs';
import { step } from './lib/metrics.mjs';
import { LIQUIDS, OWN, liquidMoves, liquidLooks, ownLooks, liquidSheet } from './lib/liquids.mjs';

const args = process.argv.slice(2), i = args.indexOf('--no-browser'), browser = i < 0; if (!browser) args.splice(i, 1);
const known = LIQUIDS.map((l) => l.id), odd = args.filter((n) => !known.includes(n)), ids = args.length ? args : known, began = Date.now();
if (odd.length) { console.error(`Not in src/liquids.js: ${odd.join(', ')}. Liquids: ${known.join(', ')}`); process.exit(2); }
let bad = 0; const show = (f) => {
  console.log(`${f.fails.length ? 'FAIL' : 'PASS'}  ${f.job.padEnd(14)} ${String(f.passed).padStart(3)} ok${Object.entries(f.notes).map(([k, v]) => `, ${k} ${v}`).join('')}`);
  for (const m of f.fails) console.log(`      - ${m}`); bad += f.fails.length;
};
const own = ids.includes('water') ? OWN : [];        // rooms where plain water is not what they flood with
const moves = pool([...ids.map((n) => async () => show(await step('liquid', () => liquidMoves(n), n))), ...own.map((r) => async () => show(await step('liquid', () => liquidMoves('water', r), `water in ${r}`)))], 4);
if (browser) {
  fs.rmSync(path.join(OUT, 'liquids'), { recursive: true, force: true }); fs.rmSync(path.join(OUT, 'liquids.png'), { force: true });
  const dist = await build(); if (!dist) process.exit(1);
  await pool([...ids.map((n) => async () => show(await step('looks', () => liquidLooks(dist, n), n))), ...own.map((r) => async () => show(await step('looks', () => ownLooks(dist, r), `water in ${r}`)))], 4);
}
await moves; if (browser) { const d = await desk(); await liquidSheet(d, ids); await d.close(); }
console.log(`\n${bad ? 'FAILED' : 'PASSED'}: ${ids.length} liquids, ${bad} failed, ${Math.round((Date.now() - began) / 1000)} s.${browser ? ' Pictures: .check/liquids.png' : ''}`);
process.exit(bad ? 1 : 0);
