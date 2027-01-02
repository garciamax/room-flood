// Is every room described completely, and is every file it needs there? Takes well under a second.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, LAYOUTS, PROPS, Findings, round } from './util.mjs';
import { files, roomOf } from './owned.mjs';
import { rails } from '../../src/rails.js';
import { LIQUIDS } from '../../src/liquids.js';
import { KINDS } from '../../src/bell.js';
import { PARAMS, Tweaks, paramsOf, read, wrong } from '../../src/lab/params.js';
import { SPIGOT, SPIGOT_PARAMS, OUTLET, OUT_DIR, BORE, SpigotTweaks, wrongSpigot } from '../../src/spigot-params.js';

const NEED = ['name', 'ROOM', 'DOOR', 'WINDOW', 'DRAIN', 'STEPS', 'SOLIDS', 'FLOOD', 'LIGHT', 'START', 'LAYOUT', 'TOSS'];
const MAY = ['NAMES', 'PIPE', 'RAMPS', 'BANKS', 'HUNG', 'CUPBOARDS', 'ROCKS', 'HEAPS', 'BASINS', 'FIXTURES', 'DRIPS', 'ROUGH', 'PROBE', 'WELL', 'VAULT', 'SUN', 'TRAIN', 'BELL', 'HELM', 'HOOKS', 'SLINGS', 'CELL', 'LIQUID', 'GRID'];
// Rows of numbers: how many, and which pairs must run from low to high.
const ROWS = { STEPS: [5, [0, 1], [2, 3]], RAMPS: [6, [0, 1], [2, 3]], BANKS: [6, [0, 1], [2, 3]], HUNG: [6, [0, 1], [2, 3], [4, 5]], CUPBOARDS: [6, [0, 1], [2, 3], [4, 5]], ROCKS: [4, [0, 1], [2, 3]], HEAPS: [4], DRIPS: [2] };
const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);
const src = (f) => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
const asset = (...p) => path.join(ROOT, 'public/assets', ...p);
const model = (n) => fs.existsSync(asset('models', n, 'model.gltf'));
const textures = (F, f) => {
  for (const [, t] of src(f).matchAll(/surf\('([^']+)'/g)) for (const k of ['diff', 'nor', 'arm']) {
    F.check(fs.existsSync(asset('textures', t, `${k}.webp`)), `src/${f} uses public/assets/textures/${t}/${k}.webp, which is missing`);
  }
};

export function checkRoomData(id) {
  const F = new Findings(`data ${id}`), L = LAYOUTS[id], home = `src/rooms/${id}`, where = `${home}/layout.js`;
  for (const k of NEED) F.check(L[k] !== undefined, `${where}: ${k} is missing`);
  for (const k of Object.keys(L)) F.check(NEED.includes(k) || MAY.includes(k), `${where}: ${k} is not a known field (a typo? new fields go in tools/lib/data.mjs too)`);
  if (F.fails.length) return F;
  const { ROOM: R, DOOR: D, DRAIN, FLOOD, START } = L, inside = (x, z, m = 0) => x >= R.x0 + m && x <= R.x1 - m && z >= R.z0 + m && z <= R.z1 - m;
  const G0 = { x: -4, z: -3, dx: 0.05, nx: 192, nz: 120, ...L.GRID }, far = round(G0.x + G0.nx * G0.dx, 3), deep = round(G0.z + G0.nz * G0.dx, 3), wall = round(far - 1.6, 3);
  F.check(Object.keys(G0).length === 5 && Object.values(G0).every(Number.isFinite) && G0.dx >= 0.05 && G0.dx <= 0.08 && G0.nx * G0.nz <= 26000, `${where}: GRID takes x, z, dx from 0.05 to 0.08, nx and nz, and at most 26000 cells, or phones cannot keep up`);
  F.check(R.x0 >= G0.x && R.x1 === wall && R.z0 >= G0.z && R.z1 <= deep && R.x0 < R.x1 && R.z0 < R.z1, `${where}: ROOM must fit x ${G0.x}..${wall} and z ${G0.z}..${deep}, with the door wall at x = ${wall}`);
  F.check(D.end < far, `${where}: DOOR.end must be below ${far}, where the simulated area stops`);
  F.check(D.x === R.x1 && D.z0 < D.z1 && D.z0 >= R.z0 && D.z1 <= R.z1 && D.y0 < D.y1 && D.end > D.x && (D.swing || D.lift), `${where}: DOOR must be in the wall at x = ${R.x1} and have a swing or a lift`);
  F.check(D.y1 <= (L.WELL?.h ?? R.h), `${where}: DOOR is taller than the room`);
  for (const [k, [n, ...pairs]] of Object.entries(ROWS)) (L[k] ?? []).forEach((r, i) => F.check(nums(r, n) && pairs.every(([a, b]) => r[a] < r[b]), `${where}: ${k}[${i}] must be ${n} numbers, each range from low to high, got ${JSON.stringify(r)}`));
  for (const s of L.SOLIDS) F.check(s.box ? nums(s.box, 5) && s.box[0] < s.box[1] && s.box[2] < s.box[3] : nums(s.round, 4), `${where}: solid "${s.name}" needs box [x0,x1,z0,z1,top] or round [x,z,radius,top]`);
  F.check(FLOOD.door <= FLOOD.max && FLOOD.pipe <= FLOOD.max && FLOOD.max < (L.WELL?.h ?? R.h) && FLOOD.rate > 0 && FLOOD.behind > D.y0, `${where}: FLOOD needs door and pipe <= max < ceiling, and behind above the door sill`);
  const W = L.WINDOW, P = L.PIPE, J = P?.jet, some = (...v) => v.every(Number.isFinite), G = L.LIGHT;
  F.check(some(W.x0, W.x1) && W.x0 < W.x1 && (W.bars ? some(W.z0, W.z1, W.y, W.top) && W.z0 < W.z1 && W.top > W.y : some(W.y0, W.y1, W.z) && W.y0 < W.y1), `${where}: WINDOW must be x0,x1,y0,y1,z, or for a grate bars,x0,x1,z0,z1,y,top`);
  F.check(some(G.exposure, G.under, G.ambient) && G.exposure > 0 && G.under > 0, `${where}: LIGHT needs exposure, under and ambient`);
  F.check(!P || (some(P.x, P.z) && (nums(P.wheel, 3) || some(P.valve)) && (nums(J?.from, 3) || some(P.burst) || P.heads)), `${where}: PIPE needs x, z, a wheel or valve to turn, and burst, jet.from or heads where the water comes out`);
  F.check(!P?.heads || (P.heads.length && P.heads.every((p) => nums(p, 3) && inside(p[0], p[2]) && p[1] > FLOOD.pipe && p[1] < R.h)), `${where}: every one of PIPE.heads must be [x,y,z] under the ceiling and above the level FLOOD.pipe`);
  F.check(P || L.FIXTURES?.length, `${where}: no water comes in: it needs a PIPE or FIXTURES`);
  F.check(!L.PROBE || (nums(L.PROBE, 3) && inside(L.PROBE[0], L.PROBE[2], 0.2)), `${where}: PROBE must be a point inside the room`);
  F.check(inside(DRAIN.x, DRAIN.z, DRAIN.r), `${where}: DRAIN is outside the room`);
  F.check(nums(START.pos, 3) && inside(START.pos[0], START.pos[2], 0.24), `${where}: START is outside the room or in a wall`);
  for (const [i, [k, p, r]] of L.LAYOUT.entries()) F.check(PROPS[k] && nums(p, 3) && inside(p[0], p[2]) && (Number.isFinite(r) || nums(r, 3)), `${where}: LAYOUT[${i}] ${JSON.stringify([k, p, r])} needs a prop from src/props.js, a place inside the room and a turn`);
  F.check(L.TOSS.length, `${where}: TOSS needs at least one thing to throw`);
  for (const k of L.TOSS) F.check(PROPS[k], `${where}: TOSS names "${k}", which is not in src/props.js`);
  const sizes = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/prop-sizes.json'), 'utf8'));
  for (const k of new Set([...L.LAYOUT.map(([n]) => n), ...L.TOSS])) if (PROPS[k]) F.check(sizes[k], `the size of ${k} is not known: npm run prop-sizes`);
  const T = L.TRAIN, cars = L.LAYOUT.filter(([k]) => PROPS[k]?.rides);
  F.check(!cars.length === !T, `${where}: TRAIN and props that ride on it go together`);
  if (T && F.check(nums(T.at, 2) && nums(T.half, 2) && T.r > 0 && T.r <= Math.min(...T.half) && T.speed > 0, `${where}: TRAIN needs at [x,z], half [x,z], a radius r that fits, and a speed`)) {
    const path = rails(T), off = cars.filter(([, [x, , z]]) => { const p = path.on(path.near(x, z)); return Math.hypot(p.x - x, p.z - z) > 0.01; });
    F.check(!off.length, `${where}: not on the rails: ${off.map(([k]) => k).join(', ')}`);
    F.check([-1, 1].every((s) => inside(T.at[0] + s * T.half[0], T.at[1] + s * T.half[1], 0.1)), `${where}: TRAIN runs into a wall`);
  }
  if (L.BELL) {
    const { prop, arm, rope, kind = 'church' } = L.BELL, hung = L.LAYOUT.filter(([k]) => k === prop);
    F.check(hung.length === 1 && hung[0][2] === 0 && !L.TOSS.includes(prop), `${where}: BELL.prop must be in LAYOUT once, with 0 as its turn, and not in TOSS`);
    F.check(KINDS[kind], `${where}: BELL.kind must be one of ${Object.keys(KINDS).join(', ')}`);
    const pulled = rope ? nums(rope, 4) && inside(rope[0], rope[1]) && rope[2] < rope[3] : kind === 'door';
    F.check(arm > 0 && pulled, `${where}: BELL needs arm, the height of the axle above the middle of the bell, and rope [x,z,y0,y1], which only a door bell can do without`);
  }
  if (L.HELM) {
    const { prop } = L.HELM, on = L.LAYOUT.filter(([k]) => k === prop);
    F.check(on.length === 1 && on[0][2] === 0 && !L.TOSS.includes(prop), `${where}: HELM.prop must be in LAYOUT once, with 0 as its turn, and not in TOSS`);
  }
  // Every hook holds one thing, and that hangs straight down from it.
  for (const [i, p] of (L.HOOKS ?? []).entries()) {
    if (!F.check(nums(p, 3) && inside(p[0], p[2]) && p[1] < R.h, `${where}: HOOKS[${i}] must be a point [x,y,z] in the room`)) continue;
    const on = L.LAYOUT.filter(([k, [x, y, z], r]) => {
      const l = PROPS[k]?.loop; if (!l || !Number.isFinite(r)) return false;
      const u = x + l[0] * Math.cos(r) + l[2] * Math.sin(r), w = z - l[0] * Math.sin(r) + l[2] * Math.cos(r);
      return Math.hypot(u - p[0], y + l[1] - p[1], w - p[2]) < 0.01;
    });
    F.check(on.length === 1, `${where}: ${on.length} things of LAYOUT hang from HOOKS[${i}] at ${p.join(', ')}, it should be one`);
  }
  // Things slung between two hooks, in the order of LAYOUT. They hang still only when both ropes pull alike.
  const slung = L.LAYOUT.filter(([k]) => PROPS[k]?.ends), pairs = L.SLINGS ?? [];
  F.check(slung.length === pairs.length, `${where}: SLINGS has ${pairs.length} pairs of hooks for ${slung.length} things of LAYOUT that are slung`);
  for (const [i, hooks] of pairs.entries()) {
    if (!F.check(hooks?.length === 2 && hooks.every((p) => nums(p, 3) && inside(p[0], p[2]) && p[1] < R.h), `${where}: SLINGS[${i}] must be two points [x,y,z] in the room`) || !slung[i]) continue;
    const [k, [x, y, z], r] = slung[i]; if (!F.check(Number.isFinite(r), `${where}: ${k} of SLINGS[${i}] can only have a yaw`)) continue;
    const ropes = PROPS[k].ends.map(([a, b, c], j) => {
      const u = x + a * Math.cos(r) + c * Math.sin(r), w = z - a * Math.sin(r) + c * Math.cos(r), h = hooks[j];
      return [Math.hypot(h[0] - u, h[1] - y - b, h[2] - w), h[1] - y - b];
    });
    F.check(ropes.every(([l, up]) => l > 0.1 && up > l * 0.3) && Math.abs(ropes[0][0] - ropes[1][0]) < 0.01, `${where}: ${k} of SLINGS[${i}] needs two ropes of the same length that go up to their hooks, they are ${ropes.map(([l]) => l.toFixed(2)).join(' and ')} m`);
  }
  if (L.LIQUID) {
    const { id, tint, body, white, shade, ...rest } = L.LIQUID, three = (v) => v === undefined || (nums(v, 3) && v.every((c) => c >= 0 && c <= 4));
    F.check([tint, body, white, shade].every(three), `${where}: LIQUID.tint, body, white and shade are colours of three numbers from 0 to 4`);
    F.check(LIQUIDS.some((l) => l.id === id), `${where}: LIQUID.id must name one of src/liquids.js`);
    const odd = Object.entries(rest).filter(([k, v]) => !['cover', 'grain', 'fizz', 'keep'].includes(k) || !(v > 0));
    F.check(!odd.length && (rest.cover ?? 0) <= 1, `${where}: LIQUID takes cover (up to 1), grain, fizz and keep, all above 0`);
  }
  if (L.CELL) {
    const { hinge, leaf, swing, parts, inside: I, say } = L.CELL;
    F.check(nums(hinge, 2) && inside(...hinge) && inside(hinge[0], hinge[1] + leaf), `${where}: CELL needs hinge [x,z] and a leaf along z that both lie in the room`);
    F.check(Number.isFinite(swing) && Math.abs(swing) > 0.5 && Math.abs(swing) < 3, `${where}: CELL.swing is how far the door opens, in radians`);
    F.check(parts?.length && parts.every((r) => nums(r, 6) && r.slice(3).every((v) => v > 0)), `${where}: every row of CELL.parts needs x, y, z and three half sizes above 0`);
    F.check(nums(I, 4) && I[0] < I[1] && I[2] < I[3] && say?.length === 2, `${where}: CELL needs inside [x0,x1,z0,z1] and two texts in say`);
  }
  for (const f of L.FIXTURES ?? []) { F.check(f.id && f.spots?.every((s) => nums(s, 4)) && f.say?.length === 2, `${where}: fixture "${f.id}" needs spots [x,y,z,reach] and two texts in say`); if (f.well) F.check((L.BASINS ?? []).some((b) => b.id === f.id), `${where}: fixture "${f.id}" wells up in a basin that does not exist`); }
  for (const b of L.BASINS ?? []) F.check(b.floor < b.fill && b.fill < b.rim, `${where}: basin "${b.id}" needs floor < fill < rim`);

  if (F.check(fs.existsSync(path.join(ROOT, home, 'build.js')), `${home}/build.js, which makes the room, is missing`)) {
    const text = src(`rooms/${id}/build.js`);
    for (const [, list] of text.matchAll(/K\.load\(\[([^\]]*)\]/g)) for (const [, m] of list.matchAll(/'([^']+)'/g)) F.check(PROPS[m] || model(m), `${home}/build.js loads ${m}, which is neither a prop in src/props.js nor in public/assets/models`);
    textures(F, `rooms/${id}/build.js`);
  }
  F.check(fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8').includes(`?room=${id}`), `README.md does not mention ?room=${id}`);
  const pic = asset('rooms', `${id}.webp`);
  if (F.check(fs.existsSync(pic), `public/assets/rooms/${id}.webp is missing: npm run menu-picture ${id}`)) { const s = webpSize(fs.readFileSync(pic)); F.check(s?.join() === '640,400', `public/assets/rooms/${id}.webp is ${s?.join('x') ?? 'not a WebP'}, not 640x400: npm run menu-picture ${id}`); }
  return F;
}

export function checkFiles({ allowUnused = false } = {}) {
  const F = new Findings('data files'), list = files(path.join(ROOT, 'src')).filter((f) => f.endsWith('.js')), code = list.map(src).join('\n'), idle = [];
  for (const r of fs.readdirSync(path.join(ROOT, 'src/rooms'))) if (!r.startsWith('.')) F.check(LAYOUTS[r], `src/rooms/${r} is not in the list of rooms in src/layouts.js`);
  // A room that leans on another room's files changes when that room does.
  for (const f of list) for (const [, to] of src(f).matchAll(/(?:from|import)\s*\(?['"](\.[^'"]+)['"]/g)) {
    const at = path.join(path.dirname(f), to), r = roomOf(at);
    F.check(!r || r === roomOf(f) || (f === 'layouts.js' && at.endsWith('/layout.js')), `src/${f} uses src/${at}, which belongs to the ${r}. Move what they share to src`);
  }
  for (const kind of ['models', 'textures']) for (const n of fs.readdirSync(asset(kind))) {
    if (n.startsWith('.')) continue; if (!code.includes(`'${n}'`)) idle.push(`${kind}/${n}`);
    const dir = kind === 'models' ? asset(kind, n, 'textures') : asset(kind, n); if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith('.webp') || f.endsWith('.s.webp')) continue;
      const file = path.join(dir, f), twin = file.replace(/\.webp$/, '.s.webp'), at = path.relative(ROOT, file), size = webpSize(fs.readFileSync(file));
      F.check(size && Math.max(...size) <= 2048, `${at} is ${size?.join('x') ?? 'not a WebP'}, the largest allowed is 2048`);
      if (!F.check(fs.existsSync(twin), `${at} has no half-size .s.webp twin for phones`)) continue;
      const half = webpSize(fs.readFileSync(twin)); F.check(half && size && half.every((v, i) => v <= size[i] / 2 + 1), `the phone twin of ${at} is ${half?.join('x') ?? 'not a WebP'}, not half of ${size?.join('x')}`);
    }
  }
  if (!allowUnused) F.check(!idle.length, `public/assets has files no room uses: ${idle.join(', ')}`);
  for (const f of list) if (f.startsWith('props/')) { const k = path.basename(f, '.js'); F.check(PROPS[k], `src/${f} is not in the list in src/props.js`); textures(F, f); }
  textures(F, 'shapes.js');
  for (const [k, p] of Object.entries(PROPS)) checkProp(F, k, p);
  return F;
}

// Can everything in src/liquids.js be changed in the lab, and do its values lie within the sliders?
export function checkParams() {
  const F = new Findings('data settings'), aside = ['id', 'name', 'swatch'], keys = PARAMS.map((p) => p.key);
  F.check(new Set(keys).size === keys.length, 'src/lab/params.js: a setting is there twice');
  for (const l of LIQUIDS) {
    for (const p of paramsOf(l)) { const bad = wrong(l, p.key, read(l, p.key)); F.check(!bad, `src/lab/params.js: ${l.id}: ${bad}`); }
    const deep = Object.entries(l).filter(([k, v]) => !aside.includes(k) && v !== null)
      .flatMap(([k, v]) => (typeof v !== 'object' || keys.includes(k) ? [k] : Object.keys(v).map((q) => `${k}.${q}`)));
    for (const k of deep) F.check(keys.includes(k), `src/liquids.js: ${l.id} has ${k}, which is not in src/lab/params.js`);
  }
  // There and back: a preset holds what differs, and a bad one changes nothing.
  const t = new Tweaks(structuredClone(LIQUIDS)), one = { liquid: 'mud', set: { visc: 0.01, body: [0.1, 0.2, 0.3], 'jet.speed': 0.5, 'stain.color': '#112233' } };
  t.apply(one); const got = t.preset('mud').set;
  F.check(Object.keys(got).length === 4 && Object.entries(one.set).every(([k, v]) => JSON.stringify(got[k]) === JSON.stringify(v)), 'src/lab/params.js: a preset does not come back as it went in');
  let threw = false; try { t.apply({ liquid: 'mud', set: { dens: 2, visc: -1 } }); } catch { threw = true; }
  F.check(threw && t.liquid('mud').dens === 1.5, 'src/lab/params.js: a bad preset is taken, or half of it');
  t.reset('mud'); F.check(JSON.stringify(t.liquids) === JSON.stringify(LIQUIDS), 'src/lab/params.js: a reset does not bring everything back');
  return F;
}

// The same for the tap a player can place, src/spigot-params.js.
export function checkTap() {
  const F = new Findings('data tap'), at = 'src/spigot-params.js', first = JSON.stringify(SPIGOT);
  const keys = SPIGOT_PARAMS.map((p) => p.key), names = SPIGOT_PARAMS.map((p) => p.name);
  F.check(new Set(keys).size === keys.length && new Set(names).size === names.length, `${at}: a setting is there twice`);
  for (const k of Object.keys(SPIGOT)) F.check(keys.includes(k), `${at}: ${k} is not in SPIGOT_PARAMS, so nobody can change it`);
  for (const p of SPIGOT_PARAMS) {
    F.check(p.min < p.max && (!p.log || p.min > 0) && p.name && p.group && p.hint, `${at}: ${p.key} needs a name, a group, a hint and a range`);
    const bad = wrongSpigot(p.key, SPIGOT[p.key]); F.check(!bad, `${at}: the start value of ${bad}`);
    const gap = (p.max - p.min) * 0.01, out = [p.min - gap, p.max + gap, NaN, Infinity, String(p.min), null, ...(p.whole ? [p.min + 0.5] : [])];
    const taken = out.filter((v) => !wrongSpigot(p.key, v)); F.check(!taken.length, `${at}: ${p.key} may be ${taken.join(', ')}`);
    const ends = [p.min, p.max].filter((v) => wrongSpigot(p.key, v)); F.check(!ends.length, `${at}: ${p.key} may not be ${ends.join(', ')}, the end of its range`);
  }
  F.check(wrongSpigot('colour', 1), `${at}: a setting that does not exist is taken`);
  F.check(nums(OUTLET, 3) && OUTLET[1] < 0 && OUTLET[2] > 0 && nums(OUT_DIR, 3) && OUT_DIR[1] < 0 && BORE > 0, `${at}: the mouth is not below and in front of the wall`);
  // There and back, as text: all settings at once, then one. A bad preset changes nothing.
  let told = 0; const t = new SpigotTweaks(() => { told++; }), threw = (fn) => { try { fn(); return false; } catch { return true; } };
  const other = Object.fromEntries(SPIGOT_PARAMS.map((p) => [p.key, SPIGOT[p.key] === p.max ? p.min : p.max]));
  for (const tap of [other, { speed: other.speed }, {}]) {
    t.apply(JSON.parse(JSON.stringify({ tap }))); const got = t.preset();
    F.check(JSON.stringify(got) === JSON.stringify({ tap: Object.fromEntries(Object.keys(SPIGOT).filter((k) => k in tap).map((k) => [k, tap[k]])) }), `${at}: a preset does not come back as it went in: ${JSON.stringify(got)}`);
  }
  F.check(JSON.stringify(SPIGOT) === first, `${at}: an empty preset is not the tap as it was`);
  t.set('speed', other.speed); const was = JSON.stringify(SPIGOT);
  F.check(told === 4, `${at}: after a change nobody is told of it`);
  for (const bad of [null, {}, { tap: [1] }, { tap: { flow: 0.05, speed: -1 } }, { tap: { flow: 0.05, colour: 1 } }]) {
    F.check(threw(() => t.apply(bad)) && JSON.stringify(SPIGOT) === was, `${at}: the bad preset ${JSON.stringify(bad)} is taken, or half of it`);
  }
  F.check(threw(() => t.set('speed', 99)) && JSON.stringify(SPIGOT) === was, `${at}: a value out of range is taken`);
  F.check(t.original('speed') === JSON.parse(first).speed, `${at}: the original of a setting is lost`);
  t.reset(); F.check(JSON.stringify(SPIGOT) === first, `${at}: a reset does not bring everything back`); Object.assign(SPIGOT, JSON.parse(first));
  return F;
}

const FIELDS = ['long', 'model', 'pieces', 'finish', 'make', 'mass', 'rel', 'low', 'shape', 'parts', 'rail', 'moved', 'rides', 'loop', 'ends'];
function checkProp(F, k, p) {
  const at = `src/props/${k}.js`;
  F.check(p.mass > 0 && p.rel > 0 && (p.low ?? 0) >= 0 && (p.low ?? 0) < 1, `${at}: needs a mass, a rel above 0 and low from 0 to below 1`);
  for (const f of Object.keys(p)) F.check(FIELDS.includes(f), `${at}: ${f} is not a known field (a typo? new fields go in tools/lib/data.mjs too)`);
  F.check(!p.shape || ['ball', 'cylinder'].includes(p.shape), `${at}: shape is 'ball' or 'cylinder', or left out for a box`);
  F.check(p.long === undefined || p.long >= 2.2, `${at}: long is for things of 2.2 m and more, its length in metres`);
  F.check(!p.loop || nums(p.loop, 3), `${at}: loop is a place [x,y,z] on it, from its middle`);
  F.check(!p.ends || (p.ends.length === 2 && p.ends.every((e) => nums(e, 3))), `${at}: ends are two places [x,y,z] on it, from its middle`);
  F.check(!p.parts || (p.parts.length && p.parts.every((r) => nums(r, 6) && r.slice(3).every((v) => v > 0))), `${at}: every row of parts needs x, y, z and three half sizes above 0`);
  F.check(!p.make !== !p.model, `${at}: needs either a model or make(K)`);
  if (p.make) F.check(!model(k), `${at} is built in code, but public/assets/models/${k} has the same name`);
  if (!p.model || !F.check(model(p.model), `${at}: ${p.model} is not in public/assets/models`)) return;
  F.check(k === p.model || !model(k), `${at} uses ${p.model}, but public/assets/models/${k} has its name`);
  const names = p.pieces && JSON.parse(fs.readFileSync(asset('models', p.model, 'model.gltf'), 'utf8')).nodes.map((n) => n.name);
  for (const n of p.pieces ?? []) F.check(names.includes(n), `${at}: ${p.model} has no piece called ${n}. It has: ${names.join(', ')}`);
}

function webpSize(b) {
  if (b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') return null;
  const kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  if (kind === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}
