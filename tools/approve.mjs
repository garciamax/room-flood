// npm run approve <room...>             keeps the pictures and numbers of the last check as approved.
// npm run approve -- --allow <room...>  also accepts visual/drift diffs on those rooms without rerunning the check.
import fs from 'node:fs';
import path from 'node:path';
import { OUT, pickRooms, treeHash } from './lib/util.mjs';
import { printNow, remember } from './lib/checked.mjs';
import { VIEWS } from './lib/play.mjs';
import { desk, APPROVED } from './lib/compare.mjs';
import { step } from './lib/metrics.mjs';

const args = process.argv.slice(2), ai = args.indexOf('--allow'), allow = ai >= 0; if (allow) args.splice(ai, 1);
if (!args.length) { console.error('Name the rooms the user approved, or "all".'); process.exit(2); }
const rooms = pickRooms(args[0] === 'all' ? [] : args), numbers = path.join(OUT, 'numbers.json'), reportFile = path.join(OUT, 'report.json');
if (!fs.existsSync(numbers) || !fs.existsSync(reportFile) || rooms.some((r) => !fs.existsSync(path.join(OUT, 'now', `${r}-under.png`)))) {
  console.error(`There are no fresh pictures: npm run check ${args[0] === 'all' ? '' : args.join(' ')}`); process.exit(1);
}
const report = JSON.parse(fs.readFileSync(reportFile, 'utf8'));
const waived = new Set((report.allowable ?? []).filter((a) => rooms.includes(a.room)).map((a) => `${a.job}\0${a.msg}`));
const bad = report.findings.filter((f) => f.fails.some((m) => !(allow && waived.has(`${f.job}\0${m}`)))).map((f) => f.job);
if (bad.length) {
  console.error(`The last check failed in ${bad.join(', ')}. Fix that first${allow ? '' : ', or, if the user agreed to a new look, run: npm run approve -- --allow ' + args.join(' ')}.`);
  process.exit(1);
}
if (allow && report.tree && report.tree !== treeHash()) {
  console.error('Files changed since the last check. Run npm run check again before approving.'); process.exit(1);
}
// Nothing is left that failed: with what the user agreed to, a full check has passed after all.
if (allow && report.print && report.print === printNow()) remember(report.print, true);
const d = await desk(), file = path.join(APPROVED, 'numbers.json'); for (const r of rooms) await step('save pictures', async () => { for (const v of VIEWS) await d.small(`now/${r}-${v}.png`, path.join(APPROVED, `${r}-${v}.webp`)); }, r);
const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}, now = JSON.parse(fs.readFileSync(numbers, 'utf8')); for (const r of rooms) old[r] = now[r]; fs.writeFileSync(file, `${JSON.stringify(old, null, 1)}\n`);
await d.close(); console.log(`Approved: ${rooms.join(', ')}. Commit tools/approved together with the room.`); process.exit(0);
