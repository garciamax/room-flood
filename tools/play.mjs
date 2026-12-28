// npm run play <room> <seed> [seconds]   repeats one run of random play, or tries seeds 1..n with <room> 1-n.
// One seed alone also prints where the thing that went wrong was during its last second.
import { build } from './lib/build.mjs';
import { openRoom } from './lib/game.mjs';
import { step } from './lib/metrics.mjs';
import { pickRooms, pool } from './lib/util.mjs';

const [room, which = '1-8', seconds = 14] = process.argv.slice(2); if (!room) { console.error('npm run play <room> <seed or 1-20> [seconds]'); process.exit(2); } pickRooms([room]);
const [a, b = a] = which.split('-').map(Number), seeds = Array.from({ length: b - a + 1 }, (_, i) => a + i), dist = await build(); if (!dist) process.exit(1); let bad = 0;
await pool(Array.from({ length: Math.min(6, seeds.length) }, () => async () => { let page; try { page = await openRoom(dist, room, { limit: 600000 }); while (seeds.length) { const s = seeds.shift(); await page.again(); const w = await step('random play', async (at) => { const v = await page.evaluate(`tool.play(${s}, ${Number(seconds)})`); at.ok = !v; return v; }, `seed ${s}`); if (w) bad++; if (w?.trail && a === b) console.log(`${w.trail.map(([t, p, v, how, me]) => `  ${t} s at ${p.join(', ')}  speed ${v.join(', ')}  player ${me.join(', ')} ${how}`).join('\n')}`); console.log(w ? `FAIL  ${room} seed ${s}: ${w.wrong}${w.at ? ` after ${w.at} s. Last: ${w.last.join(', ')}` : ''}` : `PASS  ${room} seed ${s}`); } if (page.errors.length) { bad++; console.log(`FAIL  ${page.errors.join(' | ')}`); } } catch (e) { bad++; console.log(`FAIL  ${room}: ${e.message}`); } finally { await page?.close(); } }), 6);
process.exit(bad ? 1 : 0);
