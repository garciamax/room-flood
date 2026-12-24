// npm run shots -- <room> <x,y,z,yaw,pitch> [more views] [--door 6] [--fill 1.2] [--wait 2] [--lite]
// Pictures from anywhere in a room, on one sheet: .check/shots.png. Yaw 0 looks to -z, 1.57 to -x.
import fs from 'node:fs';
import path from 'node:path';
import { build } from './lib/build.mjs';
import { openRoom, savePicture } from './lib/game.mjs';
import { desk } from './lib/compare.mjs';
import { OUT, pickRooms } from './lib/util.mjs';

const args = process.argv.slice(2), num = (k) => { const i = args.indexOf(k); return i < 0 ? 0 : Number(args.splice(i, 2)[1]); }, door = num('--door'), fill = num('--fill'), wait = num('--wait'), li = args.indexOf('--lite'); if (li >= 0) args.splice(li, 1);
const [room, ...views] = args; if (!room || !views.length || views.some((v) => v.split(',').length !== 5 || v.split(',').some((n) => !Number.isFinite(Number(n))))) { console.error('npm run shots -- <room> <x,y,z,yaw,pitch> [more views] [--door s] [--fill m] [--wait s] [--lite]'); process.exit(2); } pickRooms([room]);
const file = path.join(OUT, 'shots.png'); fs.rmSync(file, { force: true }); const dist = await build(); if (!dist) process.exit(1);
const page = await openRoom(dist, room, { width: 1200, height: 750, lite: li >= 0 ? 1 : 0 }), rows = [];
await page.evaluate(`tool.fresh(); tool.go(0.1); ${fill ? `tool.fill(${fill}, 2);` : ''} ${door ? `flood.S.door = true; tool.go(${door});` : ''} tool.go(${wait});`);
for (const [i, v] of views.entries()) { const p = await page.evaluate(`(() => { tool.look(${v}); tool.go(0.03); return tool.picture(); })()`); savePicture(path.join(OUT, `shot-${i}.png`), p.url); if (i % 2) rows.at(-1).push([v, `shot-${i}.png`]); else rows.push([[v, `shot-${i}.png`]]); }
const errors = page.errors; await page.close(); const d = await desk(); await d.sheet('shots.png', rows, 1000, 625); await d.close(); for (const i of views.keys()) fs.rmSync(path.join(OUT, `shot-${i}.png`));
console.log(errors.length ? `FAIL  ${errors.join(' | ')}` : `.check/shots.png: ${views.length} views of ${room}`); process.exit(errors.length ? 1 : 0);
