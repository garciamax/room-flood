// npm run check              everything, about a minute
// npm run check mine sewer   only these rooms
//   --no-browser             data and simulation only (what runs before a deploy)
//   --base <commit>          compare with this instead of the live version, origin/main
//   --allow <room,room|all>  the user agreed that these rooms look different
// Prints PASS, LOOK (a person has to decide) or FAIL with what to do, and ends with code 1 if anything failed.
// Pictures and a full report are left in .check.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { ROOT, OUT, Findings, pool, run, round, pickRooms } from './lib/util.mjs';
import { checkRoomData, checkFiles } from './lib/data.mjs';
import { build, buildBase, buildMixed } from './lib/build.mjs';
import { CHROME } from './lib/chrome.mjs';
import { VIEWS, pictures, playRoom, phoneRoom, menu } from './lib/play.mjs';
import { openRoom, savePicture } from './lib/game.mjs';
import { desk, APPROVED, STRICT, drifted } from './lib/compare.mjs';
import { changes, changedProps } from './lib/owned.mjs';
import { tryAsset, assetSheet } from './lib/asset.mjs';

const args = process.argv.slice(2), take = (k) => { const i = args.indexOf(k); return i < 0 ? null : args.splice(i, 2)[1]; }, flag = (k) => { const i = args.indexOf(k); if (i >= 0) args.splice(i, 1); return i >= 0; };
const allow = (take('--allow') ?? '').split(','), baseRef = take('--base'), browser = !flag('--no-browser'), rooms = pickRooms(args), began = Date.now();
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });   // never show pictures of an earlier run

const all = [], looks = [], show = (f) => { all.push(f); console.log(`${f.fails.length ? 'FAIL' : 'PASS'}  ${f.job.padEnd(18)} ${String(f.passed).padStart(3)} ok${Object.entries(f.notes).map(([k, v]) => `, ${k} ${v}`).join('')}`); for (const m of f.fails) console.log(`      - ${m}`); return f; };
const look = (m) => { looks.push(m); console.log(`LOOK  ${m}`); };
const guard = (job, fn) => async () => { try { return await fn(); } catch (e) { const f = new Findings(job); f.check(false, e.message); return show(f); } };

for (const r of rooms) show(checkRoomData(r)); show(checkFiles());
const broken = new Set(all.filter((f) => f.fails.some((m) => /is missing|must be|needs|not in src\/props/.test(m) && !m.includes('menu-picture')) && f.job.startsWith('data ')).map((f) => f.job.slice(5))), good = rooms.filter((r) => !broken.has(r));

let dist = null, base = null, what = null, props = [];
const allowed = (r) => allow.includes(r) || allow.includes('all');
const ref = baseRef ?? ['origin/main', 'main'].find((r) => { try { execFileSync('git', ['rev-parse', '--verify', '-q', r], { cwd: ROOT, stdio: 'ignore' }); return true; } catch { return false; } }) ?? 'HEAD';
if (browser) {
  dist = await build(); if (!dist) finish(1);
}
base = await buildBase(ref, { files: !browser });
if (base.error) { const f = new Findings('compare'); f.check(false, base.error); show(f); base = null; } else { base.ref = ref; what = changes(base); }

const sim = (r) => guard(`sim ${r}`, async () => { const { code, text } = await run(process.execPath, [path.join(ROOT, 'tools/sim.mjs'), r]), line = text.trim().split('\n').at(-1); let d; try { d = JSON.parse(line); } catch { d = { job: `sim ${r}`, passed: 0, notes: {}, fails: [`the simulation stopped (code ${code}): ${text.trim().slice(0, 500)}`] }; } return show(d); });
// Pictures of the version to compare with, kept until the commit, the tools or Chrome change.
const stamp = createHash('sha1').update(['lib/inpage.js', 'lib/play.mjs', 'lib/chrome.mjs', 'lib/game.mjs'].map((f) => fs.readFileSync(path.join(ROOT, 'tools', f))).join()).update(chromeVersion()).digest('hex').slice(0, 10);
const before = (r) => guard(`before ${r}`, async () => {
  const dir = path.join(base.dir, `pictures-${stamp}`), done = path.join(dir, `${r}.done`);
  if (!fs.existsSync(done)) { const page = await openRoom(base.dist, r, { layouts: base.layouts }); try { await pictures(page, base.layouts[r], (n, url) => savePicture(path.join(dir, `${r}-${n}.png`), url)); } finally { await page.close(); } fs.writeFileSync(done, ''); }
  for (const v of VIEWS) { fs.mkdirSync(path.join(OUT, 'before'), { recursive: true }); fs.copyFileSync(path.join(dir, `${r}-${v}.png`), path.join(OUT, 'before', `${r}-${v}.png`)); }
});
// Props that were added or changed, on their own in the lab. The duck is there to see that the lab itself works.
const changed = what ? changedProps(what) : [];
if (browser) props = changed.length ? changed : ['duck'];
const lab = (n) => guard(`asset ${n}`, async () => { const f = show(await tryAsset(dist, n)); if (n !== 'duck' || changed.length) f.looks.forEach(look); return f; });
const jobs = [...good.map(sim)];
if (browser) { const web = [...good.map((r) => guard(`play ${r}`, async () => show(await playRoom(dist, r)))), guard('menu', async () => show(await menu(dist))), ...good.map((r) => guard(`phone ${r}`, async () => show(await phoneRoom(dist, r)))), ...(base ? good.filter((r) => base.layouts[r]).map(before) : []), ...props.map(lab)]; jobs.splice(0, jobs.length, ...web.flatMap((w, i) => (jobs[i] ? [w, jobs[i]] : [w]))); }
await pool(jobs, Math.max(2, Math.min(8, os.availableParallelism() - 2)));
if (browser) await compare();
numbers(); finish();

async function compare() {
  const d = await desk(), rows = [], diffs = [], report = {}, changed = {}, gone = {}, found = {};
  try {
    for (const r of good) {
      if (!d.has(`now/${r}-under.png`)) continue; found[r] = new Findings(`compare ${r}`); report[r] = {}; changed[r] = []; gone[r] = [];
      rows.push([...VIEWS, 'phone'].map((v) => [`${r} ${v}`, `now/${r}-${v}.png`]));
      for (const v of VIEWS) {
        const now = `now/${r}-${v}.png`, was = `before/${r}-${v}.png`, rep = (report[r][v] = {});
        if (d.has(was)) {
          rep.strict = round(await d.strict(was, now), 3);
          if (rep.strict > STRICT) { changed[r].push(`${v} ${round(rep.strict, 1)}%`); diffs.push([[`${r} ${v}: before`, was], [`${r} ${v}: now`, now]]); } else found[r].check(true);
        }
        if (d.has(`approved/${r}-${v}.webp`)) { rep.drift = await d.drift(`approved/${r}-${v}.webp`, now); const far = drifted(v, rep.drift); if (far.length) gone[r].push(`${v} ${far.join(' ')}`); else found[r].check(true); }
      }
    }
    // A room with changes of its own may look different, but not because of the shared ones. Try those alone.
    const doubt = Object.keys(found).filter((r) => changed[r].length && what?.own[r].length && what.shared.length && !allowed(r)), shared = await sharedOnly(d, doubt);
    for (const [r, F] of Object.entries(found)) {
      const isNew = !base?.layouts[r], own = isNew || what.own[r].length > 0, ok = allowed(r) || (own && !shared[r]);
      const ask = `If the user wants that, run again with --allow ${r}`;
      if (changed[r].length && !ok) F.check(false, `looks different from ${base.ref} ${shared[r] ?? 'though nothing of its own changed'}: ${changed[r].join(', ')}. See .check/changes.png. Shared changes: ${what.shared.slice(0, 6).join(', ') || 'none'}. ${ask}`);
      const okGone = ok && (allowed(r) || isNew || changed[r].length > 0);   // its own edits did nothing, so they are no excuse
      if (gone[r].length && !okGone) F.check(false, `drifted away from the approved pictures: ${gone[r].join(', ')}. ${ask}, then: npm run approve ${r}`);
      show(F);
      if (changed[r].length && ok) look(`${r} looks different from ${base.ref} in ${changed[r].join(', ')}: .check/changes.png`);
      if (gone[r].length && okGone) look(`${r} no longer matches its approved pictures (${gone[r].join(', ')}). Once the user is happy: npm run approve ${r}`);
      if (!d.has(`approved/${r}-start.webp`)) look(`${r} is new. Look at .check/sheet.png and show it to the user. Once they are happy: npm run approve ${r}`);
    }
    await assetSheet(d, props);
    const fresh = props.filter((n) => base && !fs.existsSync(path.join(base.dir, `src/props/${n}.js`)));
    if (fresh.length) look(`new props: ${fresh.join(', ')}. Show the user .check/assets.png`);
    if (rows.length) await d.sheet('sheet.png', rows, 320, 200); if (diffs.length) await d.sheet('changes.png', diffs, 640, 400);
    fs.writeFileSync(path.join(OUT, 'compare.json'), JSON.stringify(report, null, 1));
  } finally { await d.close(); }
}

// Rooms that the shared changes alter without any change of their own: { room: why }.
async function sharedOnly(d, list) {
  const why = {}; if (!list.length) return why;
  const mixed = await buildMixed(base, [...new Set(list.flatMap((r) => what.own[r]))]);
  if (mixed.error) { for (const r of list) why[r] = `and it cannot be told whether shared code did it, because the shared changes do not build without its own (${mixed.error.replace(/\s+/g, ' ')}). Commit them first and use --base`; return why; }
  await pool(list.map((r) => async () => {
    let page; try {
      page = await openRoom(mixed.dist, r, { layouts: base.layouts }); await pictures(page, base.layouts[r], (n, url) => savePicture(path.join(OUT, 'shared', `${r}-${n}.png`), url));
    } catch (e) { why[r] = `and it cannot be told whether shared code did it (${e.message.slice(0, 120)})`; } finally { await page?.close(); }
  }), 4);
  for (const r of list) for (const v of VIEWS) if (!why[r] && await d.strict(`before/${r}-${v}.png`, `shared/${r}-${v}.png`) > STRICT) why[r] = `even without its own changes (${v}), so shared code does it`;
  return why;
}

// How long flooding takes, what a room costs to draw and to download: against the approved numbers and the limits for all rooms.
function numbers() {
  const now = {}; for (const f of all) { const [kind, r] = f.job.split(' '); if (['sim', 'play', 'phone'].includes(kind)) Object.assign((now[r] ??= {}), f.notes); }
  fs.writeFileSync(path.join(OUT, 'numbers.json'), JSON.stringify(now, null, 1));
  const file = path.join(APPROVED, 'numbers.json'), old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}, { limits, drift } = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/limits.json'), 'utf8')), F = new Findings('numbers');
  for (const [r, n] of Object.entries(now)) for (const [k, v] of Object.entries(n)) {
    if (limits[k] !== undefined) F.check(v <= limits[k], `${r}: ${k} is ${v}, the limit for any room is ${limits[k]}`);
    const was = old[r]?.[k], [part, plus] = drift[k] ?? [0.1, 0]; if (was === undefined) continue; const far = Math.abs(v - was) > was * part + plus;
    if (far && (allowed(r) || what?.own[r].length)) look(`${r}: ${k} went from ${was} to ${v}`); else F.check(!far, `${r}: ${k} drifted from ${was} to ${v}. If the user wants that, run again with --allow ${r}, then: npm run approve ${r}`);
  }
  show(F);
}

function finish(code) {
  const bad = all.filter((f) => f.fails.length); fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ rooms, findings: all, looks }, null, 1));
  console.log(`\n${bad.length || code ? 'FAILED' : looks.length ? 'PASSED, but a person has to look' : 'PASSED'}: ${all.reduce((n, f) => n + f.passed, 0)} ok, ${bad.reduce((n, f) => n + f.fails.length, code ? 1 : 0)} failed, ${looks.length} to look at, ${Math.round((Date.now() - began) / 1000)} s.${fs.existsSync(path.join(OUT, 'sheet.png')) ? ' Pictures: .check/sheet.png' : ''}`);
  process.exit(code ?? (bad.length ? 1 : 0));
}

function chromeVersion() { try { return execFileSync(CHROME, ['--version'], { encoding: 'utf8' }); } catch { return ''; } }
