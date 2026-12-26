// npm run shots -- <room> <x,y,z,yaw,pitch> [more views] [--door 6] [--fill 1.2] [--wait 2] [--lite]
// npm run shots -- lab <view> --prop maus     close-ups of props in the lab, which stand in a row at z = 0
// Add --cost for a list of the heaviest things in the room.
// npm run shots -- <room> --plan 2.4          from straight above, cut open at 2.4 m, with axes and sizes: .check/plan.png
// Pictures from anywhere in a room, on one sheet: .check/shots.png. Yaw 0 looks to -z, 1.57 to -x.
import fs from 'node:fs';
import path from 'node:path';
import { build } from './lib/build.mjs';
import { openRoom, savePicture } from './lib/game.mjs';
import { desk } from './lib/compare.mjs';
import { OUT, PROPS, ROOT, layoutOf, pickRooms } from './lib/util.mjs';

const args = process.argv.slice(2), num = (k) => { const i = args.indexOf(k); return i < 0 ? 0 : Number(args.splice(i, 2)[1]); }, door = num('--door'), fill = num('--fill'), wait = num('--wait'), cut = num('--plan'), li = args.indexOf('--lite'); if (li >= 0) args.splice(li, 1);
const ci = args.indexOf('--cost'), list = ci >= 0; if (list) args.splice(ci, 1);
const pi = args.indexOf('--prop'), props = pi < 0 ? [] : (args.splice(pi, 2)[1] ?? '').split(',');
if (pi >= 0 && props.some((n) => !PROPS[n])) { console.error('--prop takes names from src/props.js'); process.exit(2); }
const [room, ...views] = args; if (!room || (!views.length && !cut) || views.some((v) => v.split(',').length !== 5 || v.split(',').some((n) => !Number.isFinite(Number(n))))) { console.error('npm run shots -- <room> <x,y,z,yaw,pitch> [more views] [--door s] [--fill m] [--wait s] [--lite] [--prop id]'); process.exit(2); }
if (room !== 'lab' || !props.length) pickRooms([room]);
const file = path.join(OUT, 'shots.png'); fs.rmSync(file, { force: true }); const dist = await build(); if (!dist) process.exit(1);
const page = await openRoom(dist, room, { props, width: 1200, height: 750, lite: li >= 0 ? 1 : 0 }), rows = [], cost = [];
await page.evaluate(`tool.fresh(); tool.go(0.1); ${fill ? `tool.fill(${fill}, 2);` : ''} ${door ? `flood.S.door = true; tool.go(${door});` : ''} tool.go(${wait});`);
if (cut) {
  const L = layoutOf(room), stairs = L.WELL && L.STEPS?.[0];
  // where a room has a cell or stairs, their own share of the sizes too
  const x = L.CELL ? [[L.CELL.hinge[0], 'Office']] : [], z = L.CELL && stairs ? [[stairs[2], 'Cell']] : [];
  const what = { room: L.ROOM, end: L.DOOR.end, cut, splits: { 0: x, 1: z, last: ['Cell', 'Stairs'] } };
  await page.evaluate(fs.readFileSync(path.join(ROOT, 'tools/lib/plan.js'), 'utf8'));
  const p = await page.evaluate(`tool.plan(${JSON.stringify(what)})`);
  savePicture(path.join(OUT, 'plan.png'), p.url); console.log(`.check/plan.png: ${room} from above`);
  if (!views.length) { const bad = page.errors; await page.close(); if (bad.length) console.log(`FAIL  ${bad.join(' | ')}`); process.exit(bad.length ? 1 : 0); }
}
for (const [i, v] of views.entries()) { const p = await page.evaluate(`(() => { tool.look(${v}); tool.go(0.03); return tool.picture(); })()`); cost.push(p.cost); savePicture(path.join(OUT, `shot-${i}.png`), p.url); if (i % 2) rows.at(-1).push([v, `shot-${i}.png`]); else rows.push([[v, `shot-${i}.png`]]); }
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
console.log(errors.length ? `FAIL  ${errors.join(' | ')}` : `.check/shots.png: ${views.length} views of ${room}, at most ${most('triangles')} triangles and ${most('calls')} draw calls`); process.exit(errors.length ? 1 : 0);
