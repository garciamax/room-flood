// npm run check              changed rooms when no shared code changed, otherwise every room
// npm run check -- --all     every room regardless of what changed
// npm run check mine sewer   only these rooms
//   --quick                  while working: no picture comparison, random play, phone, menu, prop lab or liquids
//   --no-browser             data and simulation only
//   --base <commit>          compare with this instead of the live version, origin/main
//   --fresh                  run everything again, also what cannot have changed (tools/lib/reuse.mjs)
//   --allow <room,room|all>  the user agreed that these rooms look different
//   --out <dir>              write pictures and report here instead of .check
// Prints PASS, LOOK (a person has to decide) or FAIL with what to do, and ends with code 1 if anything failed.
// Pictures and a full report are left in .check.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { ROOT, OUT, setOut, LAYOUTS, ROOMS, Findings, pool, run, round, pickRooms, treeHash, acquireLock } from './lib/util.mjs';
import { checkRoomData, checkFiles, checkParams, checkTap } from './lib/data.mjs';
import { build, buildBase, buildMixed } from './lib/build.mjs';
import { chromeVersion, retryBrowser } from './lib/chrome.mjs';
import { VIEWS, pictures, stills, still, playPlans, takePlay, takePhone, menu } from './lib/play.mjs';
import { alike, floods, gaps, RUNS } from './lib/moves.mjs';
import { openRoom, savePicture } from './lib/game.mjs';
import { desk, APPROVED, STRICT, drifted } from './lib/compare.mjs';
import { changes, changedProps, movers, toolsChanged } from './lib/owned.mjs';
import { tryAsset, assetSheet } from './lib/asset.mjs';
import { panelWorks } from './lib/try.mjs';
import { leakPanelWorks } from './lib/leak-panel.mjs';
import { editorWorks } from './lib/editor.mjs';
import { partsOf, simPart, joinParts } from './lib/parts.mjs';
import { sceneBefore, openOnce, sceneDiff, mustSimulate } from './lib/quick.mjs';
import { printNow as printFiles, remember } from './lib/checked.mjs';
import { step, tell, outcome } from './lib/metrics.mjs';
import { LIQUIDS, OWN, liquidMoves, lookPlans, takeLook, liquidSheet } from './lib/liquids.mjs';
import { takeNothing, used, wrong } from './lib/reuse.mjs';
import { waitTurn } from './lib/turn.mjs';

const args = process.argv.slice(2), take = (k) => { const i = args.indexOf(k); return i < 0 ? null : args.splice(i, 2)[1]; }, flag = (k) => { const i = args.indexOf(k); if (i >= 0) args.splice(i, 1); return i >= 0; };
const allow = (take('--allow') ?? '').split(',').filter(Boolean), baseRef = take('--base'), outDir = take('--out');
const quick = flag('--quick'), browser = !flag('--no-browser'), forceAll = flag('--all'), fresh = flag('--fresh'), explicit = args.length > 0;
let rooms = pickRooms(args); const began = Date.now(); if (fresh) takeNothing();
if (quick && !browser) { tell({ error: 'Choose one: --quick or --no-browser.' }); console.error('Choose one: --quick or --no-browser.'); process.exit(2); }
// Quick results stay apart, so that they can never be approved. The lock is the same: one check at a time.
if (quick && !outDir) { acquireLock(OUT); setOut(path.join(OUT, 'quick')); }
if (outDir) setOut(outDir);
if (browser) {
  if (quick) fs.mkdirSync(OUT, { recursive: true });
  if (!quick || outDir) acquireLock(OUT);
}
await waitTurn();
if (browser) {
  for (const name of fs.readdirSync(OUT)) if (name !== '.lock') fs.rmSync(path.join(OUT, name), { recursive: true, force: true });
}

const printNow = () => step('hash files', printFiles, 'print');
// What is checked here, to see at the end that it is still the same.
const print = browser && !quick && !baseRef ? printNow() : null;
const all = [], looks = [], allowable = [], show = (f) => { all.push(f); console.log(`${f.fails.length ? 'FAIL' : 'PASS'}  ${f.job.padEnd(18)} ${String(f.passed).padStart(3)} ok${Object.entries(f.notes).map(([k, v]) => `, ${k} ${v}`).join('')}`); for (const m of f.fails) console.log(`      - ${m}`); return f; };
const look = (m) => { looks.push(m); console.log(`LOOK  ${m}`); };
// The first word of a job says what kind it is, the rest which room, liquid or prop.
const guard = (job, fn, more) => () => step(job.split(' ')[0], async (s) => {
  try { return await fn(s); } catch (e) { const f = new Findings(job); f.check(false, e.message); return show(f); }
}, job.split(' ').slice(1).join(' ') || undefined, more);
const webGuard = (job, fn, more) => guard(job, async (s) => {
  const f = await retryBrowser(() => fn(s), () => { s.retried = true; });
  return f && Array.isArray(f.fails) ? show(f) : f;
}, more);

let dist = null, base = null, what = null, props = [];
const allowed = (r) => allow.includes(r) || allow.includes('all');
const ref = baseRef ?? ['origin/main', 'main'].find((r) => { try { execFileSync('git', ['rev-parse', '--verify', '-q', r], { cwd: ROOT, stdio: 'ignore' }); return true; } catch { return false; } }) ?? 'HEAD';
base = await buildBase(ref, { files: !browser });
if (base.error) { const f = new Findings('compare'); f.check(false, base.error); show(f); base = null; } else { base.ref = ref; what = step('changes', () => changes(base)); }

// When only room-owned files changed (no shared engine/prop/tool changes), skip untouched rooms unless --all was asked.
if (browser && !quick && !explicit && !forceAll && what && !what.shared.length && !toolsChanged(base)) {
  const touched = ROOMS.filter((r) => what.own[r].length > 0);
  if (touched.length && touched.length < ROOMS.length) {
    console.log(`SKIP  ${ROOMS.length - touched.length} untouched rooms (no shared code changed; pass --all to check every room)`);
    rooms = touched;
  }
}

// Always validate data across all rooms (takes <50 ms) so cross-room or prop issues are never missed.
for (const r of (explicit ? rooms : ROOMS)) show(step('data', () => checkRoomData(r), r));
show(step('data', checkFiles, 'files')); show(step('data', checkParams, 'params')); show(step('data', checkTap, 'tap'));
const broken = new Set(all.filter((f) => f.fails.some((m) => /is missing|must be|needs|not in src\/props/.test(m) && !m.includes('menu-picture')) && f.job.startsWith('data ')).map((f) => f.job.slice(5))), good = rooms.filter((r) => !broken.has(r));

// What follows takes minutes and would have to run again after the repair.
if (!quick && all.some((f) => f.fails.length)) {
  console.log('STOP  The slow part was left out: repair this first.'); finish();
}

// The liquids belong to no room: tried when shared code changed, and without a browser.
const liquids = !quick && (!browser || (what && what.shared.length) || toolsChanged(base)) ? LIQUIDS.map((l) => l.id) : [];
const ownRooms = liquids.length ? OWN : [], plans = browser ? await lookPlans(liquids, ownRooms) : [], drawn = [];
const roomPlans = browser && !quick ? await step('plan rooms', () => playPlans(good, base, fresh)) : null;

if (browser && !quick) { dist = await build(); if (!dist) finish(1); }

// Each room's simulation in parts, side by side. The last one to end shows them all as one.
const simJobs = (r) => {
  const parts = partsOf(r), got = [];
  return parts.map((p, i) => guard(`sim ${r}`, async (s) => {
    got[i] = await simPart(r, p, s); outcome(s, got[i]);
    if (Object.keys(got).length === parts.length) show(joinParts(r, got));
  }, { part: p }));
};
if (quick) await quickly();
// Pictures of the version to compare with, kept until the commit, the tools or Chrome change.
const stamp = createHash('sha1').update(['lib/inpage.js', 'lib/play.mjs', 'lib/chrome.mjs', 'lib/game.mjs'].map((f) => fs.readFileSync(path.join(ROOT, 'tools', f))).join()).update(chromeVersion()).digest('hex').slice(0, 10);
const moments = {}, odd = {}, moved = {}, baseJobs = [], waitMoments = {};
if (browser && base) {
  const dir = path.join(base.dir, `pictures-${stamp}`);
  fs.mkdirSync(path.join(OUT, 'before'), { recursive: true });
  for (const r of good.filter((r) => base.layouts[r] && !roomPlans?.[r]?.same)) {
    const done = path.join(dir, `${r}.done`);
    const loadCached = () => {
      for (const v of [...VIEWS, ...VIEWS.map(still)]) fs.copyFileSync(path.join(dir, `${r}-${v}.png`), path.join(OUT, 'before', `${r}-${v}.png`));
      moments[r] = JSON.parse(fs.readFileSync(done, 'utf8'));
      return moments[r];
    };
    if (fs.existsSync(done)) {
      loadCached();
      waitMoments[r] = () => Promise.resolve(moments[r]);
    } else {
      let wake, p = new Promise((res) => { wake = res; });
      waitMoments[r] = () => p;
      baseJobs.push(guard(`before ${r}`, async (s) => {
        try {
          await retryBrowser(async () => {
            const page = await openRoom(base.dist, r, { layouts: base.layouts }), save = (n, url) => savePicture(path.join(dir, `${r}-${n}.png`), url), found = {};
            try { await pictures(page, base.layouts[r], save, null, found); await stills(page, found, save); } finally { await page.close(); }
            fs.writeFileSync(done, JSON.stringify(found));
          }, () => { s.retried = true; });
          wake(loadCached());
        } catch (e) { wake(null); throw e; }
      }));
    }
  }
}
// Does the flood still run the way it did? Only asked when something changed that could matter.
const moves = (r) => guard(`moves ${r}`, async () => {
  const F = new Findings(`moves ${r}`), list = movers(what, base, r); F.check(true);
  if (!list.length || await alike(base.dir, r)) { F.note('like before', 'nothing changed that moves it'); return show(F); }
  // The list of all props changes with every new one. One run shows whether that mattered here.
  const was = await floods(base.dir, r, RUNS, 'base'), few = list.every((f) => f === 'src/props.js') && (await floods(ROOT, r, 1)).prints[0] === was.prints[0];
  if (few) { F.note('like before', 'exactly'); return show(F); }
  const now = await floods(ROOT, r, RUNS), same = now.prints.filter((p, i) => p === was.prints[i]).length, { far, closest } = gaps(was.rows, now.rows); moved[r] = far;
  F.note(`runs exactly as before`, `${same} of ${RUNS}`); if (far.length) F.note('different', far.join('; ')); else if (same < RUNS) F.note('the rest within chance', closest); return show(F);
});
// Props that were added or changed, on their own in the lab. The duck is there to see that the lab itself works.
const changed = what ? changedProps(what) : [];
if (browser) props = changed.length ? changed : ['duck'];
const lab = (n) => webGuard(`asset ${n}`, async () => {
  const f = await tryAsset(dist, n);
  if (!f.fails.length && (n !== 'duck' || changed.length)) f.looks.forEach(look);
  return f;
});

const cores = os.availableParallelism(), totalWorkers = Math.max(2, Math.min(8, cores - 2));
tell({ workers: totalWorkers });
// Longest-processing-time-first: start heavy rooms (many props / larger grids) early to avoid a long tail.
const weight = (r) => (LAYOUTS[r].LAYOUT.length * 2) + (LAYOUTS[r].TOSS.length * 3) + (LAYOUTS[r].GRID ? 60 : 0) + (LAYOUTS[r].CELL ? 40 : 0) + (LAYOUTS[r].TRAIN ? 30 : 0);
const heavy = [...good].sort((a, b) => weight(b) - weight(a));
// The long parts first, the short ones fill the gaps.
const sims = heavy.map(simJobs), cpuJobs = [...sims.map((l) => l[0]), ...sims.flatMap((l) => l.slice(1)), ...liquids.map((n) => guard(`liquid ${n}`, async (s) => show(await liquidMoves(n, undefined, s)))),
  ...ownRooms.map((r) => guard(`liquid water in ${r}`, async (s) => show(await liquidMoves('water', r, s)))), ...(browser && base ? heavy.filter((r) => base.layouts[r]).map(moves) : [])];
if (browser) {
  // Unified worker pool with a browser cap (max 4 concurrent Chrome tabs) so sims take all cores once browser work finishes.
  const maxTabs = Math.max(2, Math.min(4, Math.floor(cores / 2))); let tabs = 0; const q = [];
  const withTab = (fn) => async () => {
    if (tabs >= maxTabs) await new Promise((r) => q.push(r));
    tabs++;
    try { return await fn(); } finally { tabs--; q.shift()?.(); }
  };
  const webJobs = [
    ...baseJobs.map(withTab),
    ...heavy.map((r) => withTab(webGuard(`play ${r}`, async (s) => {
      const { odd: o, ...f } = await takePlay(roomPlans[r], dist, s, waitMoments[r]);
      if (o) odd[r] = o;
      return f;
    }))),
    withTab(webGuard('menu', () => menu(dist))),
    ...heavy.map((r) => withTab(webGuard(`phone ${r}`, (s) => takePhone(roomPlans[r], dist, s)))),
    ...props.map((n) => withTab(lab(n))),
    ...(liquids.length ? [withTab(webGuard('tweak panel', () => panelWorks(dist)))] : []),
    ...(liquids.length ? [withTab(webGuard('leak panel', () => leakPanelWorks(dist)))] : []),
    ...(liquids.length ? [withTab(webGuard('editor', () => editorWorks(dist)))] : []),
    ...plans.map((l) => withTab(webGuard(`looks ${l.id}`, async (s) => {
      const f = await takeLook(l, dist, s);
      if (!s.cached && !f.fails.length) drawn.push(l.id);
      return f;
    }))),
  ];
  // Interleave browser and CPU jobs so both GPU and CPU saturate immediately from t = 0.
  const allJobs = [];
  for (let i = 0; i < Math.max(webJobs.length, cpuJobs.length); i++) {
    if (cpuJobs[i]) allJobs.push(cpuJobs[i]);
    if (webJobs[i]) allJobs.push(webJobs[i]);
  }
  await pool(allJobs, totalWorkers);
  await compare();
} else {
  await pool(cpuJobs, totalWorkers);
}
reused(); numbers(); finish();

// While working: does it still run, and what is different? What this leaves out, the full check does before publishing.
async function quickly() {
  if (!base) finish(1);
  const touched = explicit || forceAll || what.shared.length || toolsChanged(base) ? good : good.filter((r) => what.own[r].length);
  const moving = explicit || forceAll ? touched : mustSimulate(base, what, movers, touched), diffs = {}, building = build();
  if (!touched.length && !broken.size) console.log(`SKIP  every room: nothing changed since ${ref}`);
  else if (moving.length < touched.length) console.log(`SKIP  the simulation of ${touched.length - moving.length} of ${touched.length} rooms: nothing that moves them changed`);
  const sims = moving.map(simJobs), open = touched.map((r) => guard(`open ${r}`, async () => {
    const at = await building; if (!at) return;
    const [was, { F, scene }] = await Promise.all([base.layouts[r] ? sceneBefore(base, r) : null, openOnce(at, r)]);
    if (was && scene) diffs[r] = sceneDiff(was, scene); return show(F);
  }));
  // Two rooms at a time in the browser, each up to two tabs, beside the simulations.
  const wide = Math.max(2, Math.min(8, os.availableParallelism() - 2)), tabs = sims.length ? 2 : 3;
  await Promise.all([pool(open, tabs), pool([...sims.map((l) => l[0]), ...sims.flatMap((l) => l.slice(1))], Math.max(1, wide - tabs))]);
  if (!await building) finish(1);
  const where = new Map(); for (const [r, list] of Object.entries(diffs)) for (const t of new Set(list)) where.set(t, [...(where.get(t) ?? []), r]);
  const told = [...where].sort((a, b) => b[1].length - a[1].length);
  for (const [t, at] of told.slice(0, 15)) console.log(`DIFF  ${at.length > 3 ? `${at.length} rooms` : at.join(', ')}: ${t}`);
  if (told.length > 15) console.log(`DIFF  and ${told.length - 15} more: ${path.relative(ROOT, OUT)}/scene.json`);
  if (touched.length && !told.length) console.log(`SAME  nothing about how ${touched.length === 1 ? touched[0] : 'these rooms'} is drawn changed`);
  fs.writeFileSync(path.join(OUT, 'scene.json'), JSON.stringify(diffs, null, 1));
  reused(); numbers(); finish();
}

async function compare() {
  const d = await desk(), rows = [], diffs = [], report = {}, changed = {}, gone = {}, found = {}, steps = {};
  try {
    for (const r of good) await step('compare', async (s) => {
      steps[r] = s; if (!d.has(`now/${r}-under.png`)) return; found[r] = new Findings(`compare ${r}`); report[r] = {}; changed[r] = []; gone[r] = [];
      rows.push([...VIEWS, 'phone'].map((v) => [`${r} ${v}`, `now/${r}-${v}.png`]));
      for (const v of VIEWS) {
        // Water never falls the same way twice once anything changes. So we compare one moment, drawn by both.
        const now = `now/${r}-${v}.png`, rep = (report[r][v] = {}), view = still(v);
        const pair = (n) => diffs.push([[`${r} ${n}: before`, `before/${r}-${n}.png`], [`${r} ${n}: now`, `now/${r}-${n}.png`]]);
        if (roomPlans?.[r]?.same) {
          rep.strict = 0; found[r].check(true);
        } else if (odd[r]?.[v]) changed[r].push(`${v} (${odd[r][v]})`);
        else if (d.has(`before/${r}-${view}.png`) && !d.has(`now/${r}-${view}.png`)) found[r].check(false, `the picture "${view}" was not taken: see play ${r}`);
        else if (d.has(`before/${r}-${view}.png`)) {
          rep.strict = round(await d.strict(`before/${r}-${view}.png`, `now/${r}-${view}.png`), 3);
          if (rep.strict > STRICT) { changed[r].push(`${v} ${round(rep.strict, 1)}%`); pair(view); } else found[r].check(true);
        }
        if ((moved[r]?.length && ['flood', 'full'].includes(v)) || (odd[r]?.plan && v === 'start')) pair(v);
        if (d.has(`approved/${r}-${v}.webp`)) { rep.drift = await d.drift(`approved/${r}-${v}.webp`, now); const far = drifted(v, rep.drift); if (far.length) gone[r].push(`${v} ${far.join(' ')}`); else found[r].check(true); }
      }
    }, r);
    // A room with changes of its own may look different, but not because of the shared ones. Try those alone.
    for (const [r, far] of Object.entries(moved)) if (found[r]) { if (far.length) changed[r].push(`how it moves: ${far.join('; ')}`); else found[r].check(true); }
    for (const r of Object.keys(found)) if (odd[r]?.plan) changed[r].push(`put elsewhere: ${odd[r].plan}`); else if (moments[r] || roomPlans?.[r]?.same) found[r].check(true);
    const doubt = Object.keys(found).filter((r) => changed[r].length && what?.own[r].length && what.shared.length && !allowed(r)), shared = await sharedOnly(d, doubt);
    for (const [r, F] of Object.entries(found)) {
      const isNew = !base?.layouts[r], own = isNew || what.own[r].length > 0, ok = allowed(r) || (own && !shared[r]);
      const ask = `If the user wants that: npm run approve -- --allow ${r}`;
      if (changed[r].length && !ok) {
        const msg = `is different from ${base.ref} ${shared[r] ?? 'though nothing of its own changed'}: ${changed[r].join(', ')}. See .check/changes.png. Shared changes: ${what.shared.slice(0, 6).join(', ') || 'none'}. ${ask}`;
        F.check(false, msg); allowable.push({ room: r, job: F.job, msg });
      }
      const okGone = ok && (allowed(r) || isNew || changed[r].length > 0);   // its own edits did nothing, so they are no excuse
      if (gone[r].length && !okGone) {
        const msg = `drifted away from the approved pictures: ${gone[r].join(', ')}. ${ask}`;
        F.check(false, msg); allowable.push({ room: r, job: F.job, msg });
      }
      show(F); outcome(steps[r], F);
      if (changed[r].length && ok) look(`${r} is different from ${base.ref} in ${changed[r].join(', ')}: .check/changes.png`);
      if (gone[r].length && okGone) look(`${r} no longer matches its approved pictures (${gone[r].join(', ')}). Once the user is happy: npm run approve ${r}`);
      if (!d.has(`approved/${r}-start.webp`)) look(`${r} is new. Look at .check/sheet.png and show it to the user. Once they are happy: npm run approve ${r}`);
    }
    await assetSheet(d, props);
    // Only what was drawn now: the others look as they did.
    const has = (id) => drawn.includes(id), list = [liquids.filter(has), ownRooms.filter((r) => has(`water in ${r}`))];
    if (drawn.length) await liquidSheet(d, ...list);
    const fresh = props.filter((n) => base && !fs.existsSync(path.join(base.dir, `src/props/${n}.js`)));
    if (fresh.length) look(`new props: ${fresh.join(', ')}. Show the user .check/assets.png`);
    if (rows.length) await d.sheet('sheet.png', rows, 320, 200); if (diffs.length) await d.sheet('changes.png', diffs, 640, 400);
    fs.writeFileSync(path.join(OUT, 'compare.json'), JSON.stringify(report, null, 1));
  } finally { await d.close(); }
}

// Rooms that the shared changes alter without any change of their own: { room: why }.
function sharedOnly(d, list) { return step('shared only', () => tryShared(d, list)); }
async function tryShared(d, list) {
  const why = {}; if (!list.length) return why;
  const mixed = await buildMixed(base, [...new Set(list.flatMap((r) => what.own[r]))]);
  if (mixed.error) { for (const r of list) why[r] = `and it cannot be told whether shared code did it, because the shared changes do not build without its own (${mixed.error.replace(/\s+/g, ' ')}). Commit them first and use --base`; return why; }
  await pool(list.map((r) => async () => {
    try {
      await retryBrowser(async () => {
        let page; try {
          page = await openRoom(mixed.dist, r, { layouts: base.layouts }); const save = (n, url) => savePicture(path.join(OUT, 'shared', `${r}-${n}.png`), url);
          await pictures(page, base.layouts[r], save); const { plan } = await stills(page, moments[r], save); if (plan) why[r] = `even without its own changes (put elsewhere: ${plan}), so shared code does it`;
        } finally { await page?.close(); }
      });
      if (moved[r]?.length) { const { far } = gaps((await floods(base.dir, r, RUNS, 'base')).rows, (await floods(mixed.dir, r, RUNS)).rows); if (far.length) why[r] = `even without its own changes (how it moves: ${far.join('; ')}), so shared code does it`; }
    } catch (e) { why[r] = `and it cannot be told whether shared code did it (${e.message.slice(0, 120)})`; }
  }), 4);
  for (const r of list) for (const v of VIEWS.map(still)) if (!why[r] && await d.strict(`before/${r}-${v}.png`, `shared/${r}-${v}.png`) > STRICT) why[r] = `even without its own changes (${v.replace('-still', '')}), so shared code does it`;
  return why;
}

// How long flooding takes, what a room costs to draw and to download: against the approved numbers and the limits for all rooms.
function numbers() {
  return step('numbers', () => {
    const now = {}; for (const f of all) { const [kind, r] = f.job.split(' '); if (['sim', 'play', 'phone'].includes(kind)) Object.assign((now[r] ??= {}), f.notes); }
    if (browser) fs.writeFileSync(path.join(OUT, 'numbers.json'), JSON.stringify(now, null, 1));
    const file = path.join(APPROVED, 'numbers.json'), old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}, { limits, drift } = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/limits.json'), 'utf8')), F = new Findings('numbers');
    for (const [r, n] of Object.entries(now)) for (const [k, v] of Object.entries(n)) {
      if (limits[k] !== undefined) F.check(v <= limits[k], `${r}: ${k} is ${v}, the limit for any room is ${limits[k]}`);
      const was = old[r]?.[k], [part, plus] = drift[k] ?? [0.1, 0]; if (was === undefined) continue; const far = Math.abs(v - was) > was * part + plus;
      if (far && (allowed(r) || what?.own[r].length)) look(`${r}: ${k} went from ${was} to ${v}`);
      else if (far) { const msg = `${r}: ${k} drifted from ${was} to ${v}. If the user wants that: npm run approve -- --allow ${r}`; F.check(false, msg); allowable.push({ room: r, job: F.job, msg }); }
      else F.check(true);
    }
    return show(F);
  });
}

// What was taken from an earlier run because nothing it depends on has changed.
function reused() {
  return step('reuse', () => {
    const F = new Findings('reuse'); for (const m of new Set(wrong)) F.check(false, m);
    F.check(true); F.note('taken from before', used.again); F.note('run', used.run); return show(F);
  });
}

function finish(code) {
  const bad = all.filter((f) => f.fails.length);
  tell({
    mode: quick ? 'quick' : browser ? 'full' : 'no-browser', rooms, base: base?.sha ?? null, reused: used.again, fresh, looks: looks.length,
    passed: all.reduce((n, f) => n + f.passed, 0), failed: bad.reduce((n, f) => n + f.fails.length, 0),
    ...(bad.length ? { failures: bad.map((f) => ({ job: f.job, fails: f.fails.slice(0, 3).map((m) => m.slice(0, 200)) })) } : {}),
  });
  // Only every room, against the live version, on files that nobody changed meanwhile, counts for npm run ship.
  const changed = !!print && printNow() !== print, full = !!print && rooms.length === ROOMS.length && !changed;
  if (print && (bad.length || code)) remember(print, false); else if (full) remember(print, true);
  if (browser) fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ rooms, tree: step('hash files', treeHash, 'tree'), print: full ? print : null, findings: all, looks, allowable }, null, 1));
  console.log(`\n${bad.length || code ? 'FAILED' : looks.length ? 'PASSED, but a person has to look' : 'PASSED'}: ${all.reduce((n, f) => n + f.passed, 0)} ok, ${bad.reduce((n, f) => n + f.fails.length, code ? 1 : 0)} failed, ${looks.length} to look at, ${Math.round((Date.now() - began) / 1000)} s.${browser && fs.existsSync(path.join(OUT, 'sheet.png')) ? ` Pictures: ${path.relative(ROOT, OUT)}/sheet.png` : ''}`);
  if (changed) console.log('Files in the project changed while this ran, so it does not count for npm run ship. Run it again and leave them alone meanwhile.');
  if (quick) console.log('This was the quick check: no pictures were compared. Before publishing: npm run check -- --all');
  process.exit(code ?? (bad.length ? 1 : 0));
}
