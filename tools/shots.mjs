// npm run shots -- <room> <x,y,z,yaw,pitch> [more views] [--door 6] [--pipe 4] [--fill 1.2] [--wait 2] [--lite]
// npm run shots -- lab <view> --prop maus     close-ups of props in the lab, which stand in a row at z = 0
// Add --liquid foam to have the room flood with that instead of its own.
// Add --leak under,sides,over to open these gaps around the shut door, and --wait for how long.
// Add --tool 1 --use 3 to hold down a tool for 3 s in every view. With --every 2 only in the first, and 2 s pass before
// each of the others: give the same view several times to see how something goes on.
// Add --out <dir> to put the pictures there instead of .check, so that several can run at once.
// Add --cost for a list of the heaviest things in the room.
// npm run shots -- <room> --plan 2.4          from straight above, cut open at 2.4 m, with axes and sizes: .check/plan.png
// Pictures from anywhere in a room, on one sheet: .check/shots.png. Yaw 0 looks to -z, 1.57 to -x.
import fs from 'node:fs';
import path from 'node:path';
import { build } from './lib/build.mjs';
import { openRoom, savePicture } from './lib/game.mjs';
import { desk } from './lib/compare.mjs';
import { step } from './lib/metrics.mjs';
import { LIQUIDS, liquidsOf } from '../src/liquids.js';
import { OUT, PROPS, setOut, ROOT, layoutOf, pickRooms } from './lib/util.mjs';

const args = process.argv.slice(2), num = (k) => { const i = args.indexOf(k); return i < 0 ? 0 : Number(args.splice(i, 2)[1]); }, door = num('--door'), pipe = num('--pipe'), fill = num('--fill'), wait = num('--wait'), cut = num('--plan'), toolId = num('--tool'), hold = num('--use'), every = num('--every'), li = args.indexOf('--lite'); if (li >= 0) args.splice(li, 1);
const oi = args.indexOf('--out'); if (oi >= 0) setOut(args.splice(oi, 2)[1]);
const ci = args.indexOf('--cost'), list = ci >= 0; if (list) args.splice(ci, 1);
const qi = args.indexOf('--liquid'), liquid = qi < 0 ? null : args.splice(qi, 2)[1];
if (qi >= 0 && !LIQUIDS.some((l) => l.id === liquid)) { console.error(`--liquid takes one of ${LIQUIDS.map((l) => l.id).join(', ')}`); process.exit(2); }
const gi = args.indexOf('--leak'), leaks = gi < 0 ? [] : (args.splice(gi, 2)[1] ?? '').split(',');
if (leaks.some((g) => !['under', 'sides', 'over'].includes(g))) { console.error('--leak takes under, sides, over'); process.exit(2); }
const pi = args.indexOf('--prop'), props = pi < 0 ? [] : (args.splice(pi, 2)[1] ?? '').split(',');
if (pi >= 0 && props.some((n) => !PROPS[n])) { console.error('--prop takes names from src/props.js'); process.exit(2); }
const [room, ...views] = args; if (!room || (!views.length && !cut) || views.some((v) => v.split(',').length !== 5 || v.split(',').some((n) => !Number.isFinite(Number(n))))) { console.error('npm run shots -- <room> <x,y,z,yaw,pitch> [more views] [--door s] [--pipe s] [--fill m] [--wait s] [--lite] [--prop id] [--liquid id]'); process.exit(2); }
if (room !== 'lab' || !props.length) pickRooms([room]);
const file = path.join(OUT, 'shots.png'); fs.rmSync(file, { force: true }); const dist = await build(); if (!dist) process.exit(1);
const page = await openRoom(dist, room, { props, width: 1200, height: 750, lite: li >= 0 ? 1 : 0 }), rows = [], cost = [];
const pour = liquid ? liquidsOf(layoutOf(room).LIQUID?.id).findIndex((l) => l.id === liquid) : 0;
await step('prepare', () => page.evaluate(`tool.fresh(); flood.game.fill(${pour}); tool.go(0.1); ${fill ? `tool.fill(${fill}, 2);` : ''} ${door ? `flood.S.door = true; tool.go(${door});` : ''} ${pipe ? `flood.toggle('pipe'); tool.go(${pipe});` : ''} ${leaks.map((g) => `flood.game.seams.open.${g} = true;`).join(' ')} tool.go(${wait});`), room);
if (cut) {
  const L = layoutOf(room), R = L.ROOM;
  // Derive axis splits from the room's own features (cell partition, stairwell) rather than hardcoding one room.
  const x = [], z = [], last = ['Main', 'Main'];
  if (L.CELL) {
    const hx = L.CELL.hinge[0], mid = (L.CELL.inside[0] + L.CELL.inside[1]) / 2;
    x.push([hx, mid < hx ? 'Cell' : 'Main']); last[0] = mid < hx ? 'Main' : 'Cell';
  }
  if (L.WELL) {
    const wz = L.WELL.z0;
    if (wz > R.z0 + 0.2 && wz < R.z1 - 0.2) { z.push([wz, L.CELL ? 'Cell' : 'Room']); last[1] = 'Stairs'; }
  }
  const what = { room: R, end: L.DOOR.end, cut, splits: { 0: x, 1: z, last } };
  await page.evaluate(fs.readFileSync(path.join(ROOT, 'tools/lib/plan.js'), 'utf8'));
  const p = await step('plan', () => page.evaluate(`tool.plan(${JSON.stringify(what)})`), room);
  savePicture(path.join(OUT, 'plan.png'), p.url); console.log(`.check/plan.png: ${room} from above`);
  if (!views.length) { const bad = page.errors; await page.close(); if (bad.length) console.log(`FAIL  ${bad.join(' | ')}`); process.exit(bad.length ? 1 : 0); }
}
for (const [i, v] of views.entries()) { const p = await step('picture', () => page.evaluate(`(() => { tool.look(${v}); ${toolId ? `flood.pick(${toolId});` : ''} ${hold && !(every && i) ? `flood.S.lmb = true; tool.go(${hold});` : `tool.go(${every && i ? every : 0.03});`} const r = tool.picture(); flood.S.lmb = false; return r; })()`), v); cost.push(p.cost); savePicture(path.join(OUT, `shot-${i}.png`), p.url); if (i % 2) rows.at(-1).push([v, `shot-${i}.png`]); else rows.push([[v, `shot-${i}.png`]]); }
if (list) {
  const heavy = await page.evaluate(`(() => {
    const all = [], at = (o) => { const e = o.matrixWorld.elements; return [e[12], e[13], e[14]].map((v) => v.toFixed(1)).join(' '); };
    flood.scene.traverse((o) => {
      if (!o.isMesh) return; const g = o.geometry, n = (g.index ?? g.attributes.position).count / 3;
      all.push([Math.round(n * (o.count ?? 1)), o.name || o.parent?.name || o.type, at(o)]);
    });
    return all.sort((a, b) => b[0] - a[0]).slice(0, 30);
  })()`);
  console.log(heavy.map(([n, name, where]) => `${String(n).padStart(8)}  ${name}  at ${where}`).join('\n'));
}
const errors = page.errors; await page.close(); const d = await desk(); await d.sheet('shots.png', rows, 1000, 625); await d.close(); for (const i of views.keys()) fs.rmSync(path.join(OUT, `shot-${i}.png`));
const most = (k) => Math.max(...cost.map((c) => c[k]));
console.log(errors.length ? `FAIL  ${errors.join(' | ')}` : `${path.relative(ROOT, file)}: ${views.length} views of ${room}, at most ${most('triangles')} triangles and ${most('calls')} draw calls`); process.exit(errors.length ? 1 : 0);
