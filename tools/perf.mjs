// npm run perf -- [room] [--size 1920x1080] [--lite] [--base <commit>] [--view x,y,z,yaw,pitch] [--prop crate,duck]
// Where the time of a frame goes, in the lab unless a room is named: what the performance monitor says, and each
// stage on its own. Moments: dry, the pipe running, flooded, and under water. --base measures a commit beside it.
import fs from 'node:fs';
import path from 'node:path';
import { build, buildBase } from './lib/build.mjs';
import { openRoom } from './lib/game.mjs';
import { step } from './lib/metrics.mjs';
import { ROOT, layoutOf, pickRooms } from './lib/util.mjs';

const args = process.argv.slice(2);
const take = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args.splice(i, 2)[1]; };
const size = take('--size', '1920x1080').split('x').map(Number), ref = take('--base', null);
const view = take('--view', null), props = take('--prop', 'crate,duck,ball').split(',');
const li = args.indexOf('--lite'), lite = li < 0 ? 0 : 1; if (lite) args.splice(li, 1);
const room = args[0] ?? 'lab'; if (room !== 'lab') pickRooms([room]);
if (size.length !== 2 || !size.every((n) => n > 0)) { console.error('--size takes for example 1920x1080'); process.exit(2); }

const dist = await build(); if (!dist) process.exit(1);
const versions = [['now', dist]];
if (ref) { const b = await buildBase(ref); if (b.error) { console.error(b.error); process.exit(1); } versions.unshift([ref, b.dist]); }

const L = layoutOf(room), [x, y, z] = L.PROBE ?? [0, 1.4, 0.2], up = Math.min(L.FLOOD.door, L.FLOOD.max - 0.1);
const eye = (h) => `tool.look(${view ?? `${x}, ${h}, ${z}, 0.6, -0.25`});`;
const MOMENTS = {
  dry: `tool.fresh(); tool.go(0.5); ${eye(y)}`,
  pipe: `tool.fresh(); if (!flood.S.pipe) flood.toggle('pipe'); tool.go(6); ${eye(y)}`,
  flooded: `tool.fresh(); tool.fill(${up / 2}, 2); tool.go(1); ${eye(Math.max(y, up / 2 + 0.4))}`,
  under: `tool.look(${x}, ${Math.min(0.9, up / 4)}, ${z}, -1.2, 0.1); tool.go(0.1);`,
};
const inpage = fs.readFileSync(path.join(ROOT, 'tools/lib/perf-page.js'), 'utf8'), found = {};
// Turn about, so that a card that gets warm or busy slows both down alike.
const pages = [];
for (const [name, dir] of versions) {
  const page = await openRoom(dir, room, { props: room === 'lab' ? props : [], width: size[0], height: size[1], lite, limit: 600000 });
  await page.evaluate(inpage); pages.push([name, page]);
}
for (const [moment, js] of Object.entries(MOMENTS)) for (const [name, page] of pages) await step('monitor', async () => {
  await page.evaluate(js); (found[moment] ??= {})[name] = { rounds: [], monitor: await page.evaluate('perf.monitor()') };
}, moment, { side: name });
for (const [moment, js] of Object.entries(MOMENTS)) {
  for (const [, page] of pages) { if (moment === 'under') await page.evaluate(MOMENTS.flooded); await page.evaluate(js); }
  for (let i = 0; i < 4; i++) for (const [name, page] of pages) found[moment][name].rounds.push(await step('stages', () => page.evaluate('perf.stages(12)'), moment, { side: name }));
}
let bad = [];
for (const [, page] of pages) { bad.push(...page.errors); await page.close(); }

const mid = (a) => a.sort((p, q) => p - q)[a.length >> 1];
for (const [moment, by] of Object.entries(found)) {
  const names = Object.keys(by), cell = (t) => String(t).padStart(12);
  console.log(`\n${moment.padEnd(20)}${names.map((n) => cell(n.slice(0, 11))).join('')}`);
  for (const k of Object.keys(by.now.monitor)) console.log(`  ${k.padEnd(18)}${names.map((n) => cell(by[n].monitor[k] ?? '-')).join('')}`);
  console.log('  -- each stage, finished before the next, ms');
  const keys = [...new Set(names.flatMap((n) => by[n].rounds.flatMap(Object.keys)))];
  for (const k of keys) console.log(`  ${k.padEnd(18)}${names.map((n) => cell(mid(by[n].rounds.map((r) => r[k] ?? 0)).toFixed(2))).join('')}`);
}
if (bad.length) console.log(`FAIL  ${bad.join(' | ')}`);
process.exit(bad.length ? 1 : 0);
