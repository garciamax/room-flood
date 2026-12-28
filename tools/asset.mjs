// npm run asset                  the props you added or changed since the live version
// npm run asset kettle duck      these
// npm run asset all              every prop, two to three minutes
// Tries props on their own in the lab, before a room uses them. Prints PASS or FAIL with what to do, and leaves
// pictures in .check/assets.png. To play with one yourself: npm run dev, then ?room=lab&prop=kettle
import fs from 'node:fs';
import path from 'node:path';
import { OUT, PROPS, pool } from './lib/util.mjs';
import { build, buildBase } from './lib/build.mjs';
import { changes, changedProps } from './lib/owned.mjs';
import { checkFiles } from './lib/data.mjs';
import { tryAsset, assetSheet } from './lib/asset.mjs';
import { desk } from './lib/compare.mjs';
import { step } from './lib/metrics.mjs';

const args = process.argv.slice(2), known = Object.keys(PROPS), began = Date.now();
const unknown = args.filter((n) => n !== 'all' && !PROPS[n]);
if (unknown.length) { console.error(`Not in src/props.js: ${unknown.join(', ')}. Props: ${known.join(', ')}`); process.exit(2); }
let names = args.includes('all') ? known : args;
if (!names.length) {
  const base = await buildBase('origin/main', { files: true }); if (base.error) { console.error(base.error); process.exit(1); }
  names = changedProps(changes(base)); if (!names.length) { console.log('No prop has changed since the live version. Name some, or "all".'); process.exit(0); }
}
fs.rmSync(path.join(OUT, 'assets'), { recursive: true, force: true }); fs.rmSync(path.join(OUT, 'assets.png'), { force: true });

let bad = 0; const looks = [], show = (f) => {
  console.log(`${f.fails.length ? 'FAIL' : 'PASS'}  ${f.job.padEnd(16)} ${String(f.passed).padStart(3)} ok${Object.entries(f.notes).map(([k, v]) => `, ${k} ${v}`).join('')}`);
  for (const m of f.fails) console.log(`      - ${m}`); bad += f.fails.length; looks.push(...(f.looks ?? []));
};
show(checkFiles({ allowUnused: true })); const dist = await build(); if (!dist) process.exit(1);
await pool(names.map((n) => async () => show(await step('asset', () => tryAsset(dist, n), n))), 6);
const d = await desk(), drawn = await assetSheet(d, names); await d.close();
for (const m of looks) console.log(`LOOK  ${m}`);
console.log(`\n${bad ? 'FAILED' : 'PASSED'}: ${names.length} prop${names.length > 1 ? 's' : ''}, ${bad} failed, ${looks.length} to look at, ${Math.round((Date.now() - began) / 1000)} s.${drawn ? ' Pictures: .check/assets.png' : ''}`);
process.exit(bad ? 1 : 0);
