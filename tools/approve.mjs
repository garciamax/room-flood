// npm run approve <room...>   keeps the pictures and numbers of the last check as the ones the user approved.
import fs from 'node:fs';
import path from 'node:path';
import { OUT, pickRooms } from './lib/util.mjs';
import { VIEWS } from './lib/play.mjs';
import { desk, APPROVED } from './lib/compare.mjs';

const names = process.argv.slice(2); if (!names.length) { console.error('Name the rooms the user approved, or "all".'); process.exit(2); }
const rooms = pickRooms(names[0] === 'all' ? [] : names), numbers = path.join(OUT, 'numbers.json'), report = path.join(OUT, 'report.json');
if (!fs.existsSync(numbers) || rooms.some((r) => !fs.existsSync(path.join(OUT, 'now', `${r}-under.png`)))) { console.error(`There are no fresh pictures: npm run check ${names[0] === 'all' ? '' : names.join(' ')}`); process.exit(1); }
const bad = JSON.parse(fs.readFileSync(report, 'utf8')).findings.filter((f) => f.fails.length).map((f) => f.job); if (bad.length) { console.error(`The last check failed in ${bad.join(', ')}. Fix that first, or, if the user agreed to a new look, check again with --allow.`); process.exit(1); }
const d = await desk(), file = path.join(APPROVED, 'numbers.json'); for (const r of rooms) for (const v of VIEWS) await d.small(`now/${r}-${v}.png`, path.join(APPROVED, `${r}-${v}.webp`));
const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}, now = JSON.parse(fs.readFileSync(numbers, 'utf8')); for (const r of rooms) old[r] = now[r]; fs.writeFileSync(file, `${JSON.stringify(old, null, 1)}\n`);
await d.close(); console.log(`Approved: ${rooms.join(', ')}. Commit tools/approved together with the room.`); process.exit(0);
