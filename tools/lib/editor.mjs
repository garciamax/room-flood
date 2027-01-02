// Does the editor work: choosing, pulling, setting down, adding, walls, Apply, and the text? Part of npm run check.
// On its own: node tools/lib/editor.mjs
//   --parts [room ...]   moves the door, the window and the pipe of these rooms (or all) and applies it. The pictures,
//                        before and after, are .check/editor-parts-1.png and on: does all of it come along?
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Findings, OUT, layoutOf, pool, pickRooms } from './util.mjs';
import { openRoom, savePicture } from './game.mjs';
import { applyTo, empty, row, textOf } from '../../src/edit/draft.js';
import { build } from './build.mjs';
import { desk } from './compare.mjs';

// In the page: a mouse, and what the tests ask for again and again.
const HELP = `(() => {
  const f = flood, c = f.renderer.domElement, E = edit, V = f.camera.position.constructor; c.setPointerCapture = c.releasePointerCapture = () => {};
  const H = window.H = { V };
  H.at = (x, y, z) => { f.camera.updateMatrixWorld(); const v = new V(x, y, z).project(f.camera), r = c.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; };
  H.mouse = (type, [x, y]) => c.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, button: type === 'pointermove' ? -1 : 0, buttons: 1, pointerId: 1, pointerType: 'mouse', bubbles: true }));
  H.pull = (...way) => { H.mouse('pointermove', way[0]); H.mouse('pointerdown', way[0]); for (const q of way.slice(1)) H.mouse('pointermove', q); H.mouse('pointerup', way.at(-1)); E.draw(0.016); };
  H.click = (...p) => { const q = H.at(...p); H.pull(q); };
  H.see = (x, y, z, to) => { const d = new V(...to).sub(new V(x, y, z)).normalize(); f.camera.position.set(x, y, z); E.eye.yaw = Math.atan2(-d.x, -d.z); E.eye.pitch = Math.asin(d.y); E.look(); E.draw(0.016); };
  H.by = (t) => [...document.querySelectorAll('#edit button')].find((b) => b.textContent === t);
  H.text = () => document.querySelector('#edit textarea').value;
  H.key = (code, more = {}) => document.body.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true, ...more }));
  H.picture = () => { E.draw(1); E.draw(1); E.draw(0.016); return c.toDataURL('image/png'); };
  return true;
})()`;

const LOOSE = `(async () => {
  const f = flood, E = edit, out = [], ok = (v, m) => out.push([!!v, m]), thing = (k) => [...E.things.values()].find((t) => t.kind === k && E.valueOf(t)), near = (a, b, d = 0.002) => Math.abs(a - b) < d;
  const start = JSON.stringify([...E.things.values()].map((t) => t.B.pos.toArray()));
  const table = thing('table'), first = table.B.pos.clone();
  H.see(0.4, 1.9, 0.6, [2.24, 1, -2.3]); H.click(2.24, 1.4, -2.3); ok(E.chosen()?.kind === 'fridge', 'a click on the fridge chooses ' + (E.chosen()?.kind ?? E.chosen()?.key)); H.see(0.4, 1.9, 1.6, [2.25, 0.7, -0.65]); E.choose(table); E.draw(0.016); ok(E.gizmo.object === table.B.mesh, 'the table gets no arrows');
  // the arrow along x: take it at a third of its length and pull
  const arm = () => { const s = first.distanceTo(f.camera.position) * Math.min(1.9 * Math.tan(Math.PI * f.camera.fov / 360), 7) * E.gizmo.size / 4; return s * 0.4; };
  const p = table.B.pos, a = H.at(p.x - arm(), p.y, p.z), b = H.at(p.x - arm() - 0.3, p.y, p.z); H.pull(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b);
  ok(near(table.B.pos.x, first.x - 0.3, 0.03) && near(table.B.pos.y, first.y) && near(table.B.pos.z, first.z), 'the arrow along x takes the table from ' + first.toArray() + ' to ' + table.B.pos.toArray());
  ok(/LAYOUT\\[1\\] table: position/.test(H.text()), 'the text does not say that the table was moved: ' + H.text());
  H.by('Undo').click(); ok(near(table.B.pos.x, first.x) && !/table/.test(H.text()), 'Undo does not bring the table back'); H.by('Redo').click(); ok(near(table.B.pos.x, first.x - 0.3, 0.03), 'Redo does nothing');
  E.choose(table); H.by('Put back').click(); ok(near(table.B.pos.x, first.x) && near(table.B.pos.z, first.z), 'Put back does not put it back');
  const duck = thing('duck'); E.choose(duck); E.moveTo(duck, new H.V(2.45, 1.6, -0.9)); E.commit(); H.by('Set down').click(); const gap = E.space.ray(duck.B.pos, { x: 0, y: -1, z: 0 }, { except: duck.B });
  ok(duck.B.pos.y > 0.9 && duck.B.pos.y < 1.15, 'set down over the table the duck is at ' + duck.B.pos.y + ' on the ' + gap.body?.name); ok(!E.space.inside(duck.B), 'set down it is inside something');
  E.moveTo(duck, new H.V(2.24, 0.84, -2.6)); E.commit(); ok(/inside the fridge/.test(document.querySelector('#edit .say').textContent), 'nothing is said about a duck in the fridge'); E.acts.drop(); ok(!E.space.inside(duck.B), 'it is not lifted out of the fridge: ' + duck.B.pos.toArray());
  // pulled along by itself it lies on what the pointer is on
  E.moveTo(duck, new H.V(1, 0.1, 1)); E.commit(); E.acts.drop(); H.see(1, 1.6, 2.8, [1, 0.1, 1]); H.pull(H.at(0.94, 0.07, 1), H.at(1.3, 0, 0.9), H.at(1.5, 0, 0.7)); ok(near(duck.B.pos.x, 1.5, 0.12) && near(duck.B.pos.y, 0.144, 0.003), 'the duck pulled over the floor ends at ' + duck.B.pos.toArray());
  const box = [...document.querySelectorAll('#edit .fields input')]; box[0].value = '1,25'; box[0].dispatchEvent(new Event('change')); ok(near(duck.B.pos.x, 1.25), 'a number typed in does not move it');
  const turn = [...document.querySelectorAll('#edit .fields input')].at(-1); turn.value = '90'; turn.dispatchEvent(new Event('change')); ok(near(E.valueOf(duck)[1], Math.PI / 2), 'a turn typed in does nothing: ' + E.valueOf(duck)[1]);
  // turning: on to the next quarter, and the ring with and without its snap
  const deg = (it) => { const v = E.valueOf(it), r = it.type === 'thing' ? v[1] : v[3]; return (Array.isArray(r) ? r[1] : r) * 180 / Math.PI; };
  const say = (v) => { const i = [...document.querySelectorAll('#edit .fields input')].at(-1); i.value = v; i.dispatchEvent(new Event('change')); };
  say(30); H.by('Turn 90°').click(); ok(near(deg(duck), 90, 0.02), 'from 30° Turn 90° goes to ' + deg(duck)); H.key('KeyT'); ok(near(deg(duck), 180, 0.02), 'T goes to ' + deg(duck)); H.key('KeyT'); ok(near(deg(duck), -90, 0.02), 'T goes on to ' + deg(duck));
  H.key('KeyT'); H.key('KeyT', { shiftKey: true }); ok(near(deg(duck), -90, 0.02), 'Shift+T does not go back: ' + deg(duck)); H.by('Undo').click(); ok(near(deg(duck), 0, 0.02), 'Undo does not take back a turn: ' + deg(duck));
  const ring = (it) => {
    const m = E.gizmo.object.position, s = m.distanceTo(f.camera.position) * Math.min(1.9 * Math.tan(Math.PI * f.camera.fov / 360), 7) * E.gizmo.size / 4;
    const w = f.camera.position.clone().sub(m).setY(0).normalize().multiplyScalar(s * 0.5), q = H.at(m.x + w.x, m.y, m.z + w.z); H.pull(q, [q[0] + 40, q[1]], [q[0] + 90, q[1]]); return deg(it);
  };
  const snap = document.querySelector('#edit .snap input'), off = (d) => Math.abs(d / 90 - Math.round(d / 90)) * 90; say(20); ok(snap.closest('label').hidden, 'the snap is offered without rings'); H.key('KeyR'); E.draw(0.016); ok(!snap.closest('label').hidden && snap.checked, 'with rings there is no snap');
  const a1 = ring(duck); ok(off(a1) < 0.02 && Math.abs(a1) > 80, 'the ring with its snap goes from 20° to ' + a1); snap.click(); say(20); E.draw(0.016); const a2 = ring(duck); ok(off(a2) > 0.5 && Math.abs(a2 - 20) > 5, 'the ring without its snap goes from 20° to ' + a2); snap.click();
  for (const where of ['free', 'ceiling']) {
    const it = [...E.models.values()].find((m) => m.where === where && !m.leans); if (!it) continue; const d0 = deg(it), v0 = E.valueOf(it).slice(0, 3); E.choose(it); ok(E.gizmo.mode === 'rotate' && E.gizmo.showY && !E.gizmo.showX, it.key + ' has no ring');
    H.key('KeyT'); ok(off(deg(it)) < 0.02 && Math.abs(deg(it) - d0) > 1, it.key + ' does not turn: ' + deg(it)); ok(near(E.gizmo.object.rotation.y * 180 / Math.PI, deg(it), 0.05), it.key + ' is not shown turned'); ok(JSON.stringify(E.valueOf(it).slice(0, 3)) === JSON.stringify(v0), it.key + ' moves when it turns'); H.by('Undo').click(); ok(near(deg(it), d0, 0.02), it.key + ' does not turn back');
  }
  E.choose(E.models.get('wall_clock#1')); ok(E.gizmo.mode === 'translate' && H.by('Turn 90°').hidden, 'the clock can be turned off its wall'); H.key('KeyR'); E.choose(duck);
  const n = f.phys.bodies.length; await E.acts.add('crate'); const crate = E.chosen(); ok(crate?.kind === 'crate' && f.phys.bodies.length === n + 1 && !E.space.inside(crate.B), 'a crate that is added is not there, or inside something'); ok(/LAYOUT add: \\['crate'/.test(H.text()), 'the text does not say that a crate was added');
  for (const k of ['anchor', 'bigteddy', 'biplane', 'plate']) { await E.acts.add(k); const it = E.chosen(); ok(it.kind === k && !E.space.inside(it.B), k + ' is added inside something: ' + it.B.pos.toArray()); H.key('Delete'); ok(!f.phys.bodies.includes(it.B) && !it.B.mesh.visible, k + ' is not removed'); }
  const fridge = thing('fridge'); E.choose(fridge); H.key('Delete'); ok(/LAYOUT\\[0\\] fridge: remove/.test(H.text()) && !f.phys.bodies.includes(fridge.B), 'the fridge is not removed'); H.key('KeyZ', { ctrlKey: true }); ok(f.phys.bodies.includes(fridge.B) && fridge.B.mesh.visible, 'Ctrl+Z does not bring the fridge back');
  // playing and coming back: what was moved starts from its new place
  const at = duck.B.pos.clone(); H.by('Play').click(); ok(f.S.playing && document.querySelector('#edit').hidden && !E.on(), 'Play does not start the game'); tool.go(2); ok(duck.B.pos.distanceTo(at) < 0.05, 'the duck moves by itself once the game runs, from ' + at.toArray() + ' to ' + duck.B.pos.toArray());
  ok(crate.B.pos.y > 0.1, 'the crate falls through the floor'); H.key('KeyB'); ok(E.on() && !f.S.playing && duck.B.pos.distanceTo(at) < 1e-3, 'B does not come back to the editor'); H.key('Enter'); ok(!f.S.playing, 'Enter starts the game');
  ok(document.querySelector('#edit').scrollWidth <= document.querySelector('#edit').clientWidth + 1, 'the panel is wider than its place');
  return out;
})()`;

const WALLS = `(async () => {
  const f = flood, E = edit, out = [], ok = (v, m) => out.push([!!v, m]), near = (a, b, d = 0.002) => Math.abs(a - b) < d;
  const clock = E.models.get('wall_clock#1'), was = clock.mesh.position.clone(); ok(clock.where === 'wall', 'the clock does not hang on a wall'); E.choose(clock);
  ok(E.gizmo.showX && E.gizmo.showY && !E.gizmo.showZ, 'the clock can leave its wall'); E.moveTo(clock, new H.V(2.6, 1.9, -1)); E.commit(); const v = E.valueOf(clock); ok(near(v[0], 2.6) && near(v[1], 1.9) && v[2] < -2.9, 'the clock leaves its wall: ' + v);
  ok(clock.mesh.position.equals(was) && E.waiting().length === 1 && !H.by('Apply').closest('.waits').hidden, 'the clock moves before Apply');
  ok(!/wall_clock/.test(H.text()), 'what waits is in the text already');
  H.see(0, 1.6, 1, [-4, 1.7, 0.2]); E.slide(clock, { clientX: H.at(-4, 1.7, 0.2)[0], clientY: H.at(-4, 1.7, 0.2)[1] }); E.commit(); const w = E.valueOf(clock); ok(w[0] < -3.9 && near(w[3], Math.PI / 2, 0.01) && near(w[2], 0.2, 0.05), 'pulled to another wall the clock is at ' + w);
  H.by('Apply').click(); ok(near(clock.mesh.position.x, w[0]) && !E.waiting().length && /model wall_clock number 1/.test(H.text()), 'Apply does not move the clock');
  await E.acts.hang('hanging_picture_frame_02'); const pic = E.chosen(); ok(pic.n === 'hanging_picture_frame_02' && !pic.mesh.visible && E.waiting().length === 1, 'an added picture does not wait for Apply');
  H.by('Apply').click(); ok(pic.mesh.visible && /model add: hanging_picture_frame_02/.test(H.text()), 'an added picture is not there after Apply');
  ok([...E.models.values()].filter((m) => m.n === 'electric_stove').every((m) => m.where === 'stuck'), 'the stove can be moved, without its shape');
  E.choose(E.parts.get('DOOR')); ok(!E.gizmo.showX && E.gizmo.showZ, 'the door can leave its wall'); E.moveTo(E.chosen(), new H.V(0, 1.05, 0.71)); E.commit(); const d = E.valueOf(E.chosen()); ok(near(d.z1 - d.z0, 1) && d.y0 === 0 && near(d.z0, 0.2, 0.03), 'the door goes to ' + JSON.stringify(d)); ok(E.warn(E.chosen()) === '', 'something is in the way of the door: ' + E.warn(E.chosen()));
  E.moveTo(E.chosen(), new H.V(0, 1.05, -2)); ok(/dresser/.test(E.warn(E.chosen())), 'nothing is said about the dresser in front of the door'); E.moveTo(E.chosen(), new H.V(0, 1.05, 0.71)); E.commit();
  await E.acts.hang('shelf'); ok(E.waiting().length === 2, 'a shelf does not wait'); E.old = true; window.shelf = E.valueOf(E.chosen()); localStorage.shelf = JSON.stringify(window.shelf); H.by('Apply').click(); return out;
})()`;

const AGAIN = `(() => {
  const f = flood, E = edit, out = [], ok = (v, m) => out.push([!!v, m]), near = (a, b, d = 0.002) => Math.abs(a - b) < d, shelf = JSON.parse(localStorage.shelf);
  ok(!E.waiting().length, 'after Apply something still waits: ' + E.waiting().map((w) => w.key)); ok(near(f.room.door.position.z, 1.2, 0.03), 'the door is not at its new place: ' + f.room.door.position.z); ok(near(f.sim.jd0 * 0.05 - 3, 0.2, 0.03), 'the water does not know where the door is');
  ok(E.models.get('wall_clock#1').mesh.position.x < -3.9, 'the clock is back at its first place'); ok(/DOOR: z0 0.9, z1 1.9/.test(H.text()) && /HUNG add/.test(H.text()) && /LAYOUT add: \\['crate'/.test(H.text()), 'the text lost something: ' + H.text());
  ok([...E.things.values()].some((t) => t.kind === 'crate' && typeof t.key === 'string'), 'the crate is gone');
  const over = E.space.ray({ x: (shelf[0] + shelf[1]) / 2, y: shelf[3] + 0.2, z: (shelf[4] + shelf[5]) / 2 }, { x: 0, y: -1, z: 0 }); ok(over && near(over.t, 0.2, 0.01), 'nothing can lie on the new shelf');
  E.acts.play(); f.S.door = true; tool.go(3); ok(f.sim.volume > 1, 'no water comes in by the moved door: ' + f.sim.volume); return out;
})()`;

// What was changed goes into the layout, and is forgotten once the code has it.
function keepsTrack(F) {
  const fresh = () => structuredClone(layoutOf('kitchen')), L = fresh(), plain = JSON.stringify(L), d = empty();
  applyTo(L, d); F.check(JSON.stringify(L) === plain, 'without changes the layout is another one');
  d.things = { 1: { kind: 'table', was: row(L.LAYOUT[1]).at, now: [[1, 0.41, 1], 0.5236] }, 0: { kind: 'fridge', was: row(L.LAYOUT[0]).at, now: null } };
  d.more = [{ id: 'a', kind: 'crate', now: [[0, 0.2, 0], 0] }]; d.applied = { DOOR: { was: { z0: 0.9, z1: 1.9, y0: 0, y1: 2.1 }, now: { z0: 0.4, z1: 1.4, y0: 0, y1: 2.1 } } };
  const copy = structuredClone(d), { from, lost } = applyTo(L, copy), n = fresh().LAYOUT.length;
  F.check(!lost && L.DOOR.z0 === 0.4 && L.DOOR.x === 4, 'a moved door does not get into the layout'); F.check(L.LAYOUT[1][1][0] === 1 && from.at(-1) === 'a' && L.LAYOUT.length === n + 1, 'moved and added things do not get into the layout');
  const coded = fresh(); coded.DOOR = { ...coded.DOOR, z0: 0.4, z1: 1.4 }; coded.LAYOUT[1] = ['table', [1, 0.41, 1], 0.524]; coded.LAYOUT.shift(); coded.LAYOUT.push(['crate', [0, 0.2, 0], 0]);
  const done = structuredClone(d), again = applyTo(coded, done); F.check(!again.lost && textOf('kitchen', done) === textOf('kitchen', empty()), `once the code has the changes they are not forgotten: ${again.lost}, ${textOf('kitchen', done)}`);
  const other = fresh(); other.LAYOUT[1][1] = [2, 0.41, 2]; other.DOOR = { ...other.DOOR, z0: 0.5, z1: 1.5 }; F.check(applyTo(other, structuredClone(d)).lost === 2, 'changes to a room that is another one by now are not thrown out');
}

export async function editorWorks(dist, picture = null) {
  const F = new Findings('editor'); let page; const all = (l) => { for (const [ok, m] of l) F.check(ok, m); };
  try {
    keepsTrack(F);
    page = await openRoom(dist, 'kitchen', { edit: true, width: 1280, height: 800 }); const ready = async () => { await page.until('!!window.edit && !window.edit.old'); await page.evaluate(HELP); };
    await ready(); all(await page.evaluate(LOOSE)); all(await page.evaluate(WALLS)); await ready();
    if (picture) { await page.evaluate(`edit.choose(edit.parts.get('DOOR')); edit.moveTo(edit.chosen(), new H.V(0, 1.05, 1.5)); edit.commit(); H.see(-1.5, 1.7, 1.6, [3, 0.9, 0.3]); H.picture(); 1`); fs.mkdirSync(path.dirname(picture), { recursive: true }); fs.writeFileSync(picture, await page.screenshot()); await page.evaluate('edit.acts.undo(); 1');
      await page.evaluate(`edit.choose([...edit.things.values()].find((t) => t.kind === 'table')); H.key('KeyR'); H.see(0.4, 1.9, 1.6, [2.25, 0.7, -0.65]); H.picture(); 1`);
      fs.writeFileSync(picture.replace('.png', '-rings.png'), await page.screenshot()); await page.evaluate(`H.key('KeyR'); edit.choose(null); 1`); }
    all(await page.evaluate(AGAIN)); F.check(!page.errors.length, `errors in the browser: ${[...new Set(page.errors)].slice(0, 2).join(' | ')}`);
    await page.close(); page = await openRoom(dist, 'washroom', { edit: true, width: 1280, height: 800 }); await ready(); all(await page.evaluate(TOILET)); await ready();
    if (picture) { await page.evaluate(`H.see(1.6, 1.6, 1.2, [2.9, 0.7, -1.6]); edit.choose(edit.parts.get('TOILET')); H.picture(); 1`); fs.writeFileSync(picture.replace('.png', '-toilet.png'), await page.screenshot()); }
    all(await page.evaluate(FLUSH)); F.check(!page.errors.length, `errors in the washroom: ${page.errors[0]}`);
  } catch (e) { F.check(false, e.message.split('\n    at ')[0]); } finally { await page?.close(); }
  return F;
}

// The toilet takes its water, its shape and its place to flush along.
const TOILET = `(() => {
  const E = edit, out = [], ok = (v, m) => out.push([!!v, m]), it = E.parts.get('TOILET'), roll = [...E.things.values()].filter((t) => t.kind === 'roll');
  H.see(2.3, 1.6, 0.6, [3.32, 0.4, -1.3]); H.click(3.32, 0.43, -1.15); ok(E.chosen() === it, 'a click on the toilet does not choose it'); ok(E.gizmo.showX && !E.gizmo.showY && !E.gizmo.showZ, 'the toilet can leave its wall');
  E.moveTo(it, new H.V(2.95, 0.5, -1.5)); ok(/roll/.test(E.warn(it)), 'nothing is said about the rolls in its way: ' + E.warn(it)); for (const t of roll) { const [x, y, z] = E.valueOf(t)[0]; E.moveTo(t, new H.V(x + 1, y, z)); } ok(!E.warn(it), 'it says: ' + E.warn(it)); E.commit(); E.old = true; E.acts.apply(); return out;
})()`;
const FLUSH = `(() => {
  const f = flood, E = edit, out = [], ok = (v, m) => out.push([!!v, m]), v = E.valueOf(E.parts.get('TOILET')), tank = E.space.ray({ x: v.x, y: 1, z: 0 }, { x: 0, y: 0, z: -1 }, { things: false });
  ok(Math.abs(v.x - 2.97) < 0.03 && !E.waiting().length, 'after Apply the toilet is at ' + v.x); ok(Math.abs(tank.t - 1.7) < 0.01, 'the cistern did not come along: ' + tank.t);
  const bare = E.space.ray({ x: 3.6, y: 1, z: 0 }, { x: 0, y: 0, z: -1 }, { things: false }); ok(Math.abs(bare.t - 1.9) < 0.01, 'something stays at its old place'); ok(/TOILET.*x 3.32 -> x 2.97/.test(H.text()), 'the text says ' + H.text());
  const seen = f.view.refine(new H.V(v.x, 1, 0.3), new H.V(0, 0, -1), { t: 2 }); ok(seen && Math.abs(seen.point.z + 1.69) < 0.03, 'the cistern is drawn somewhere else'); f.camera.position.set(v.x, 1.2, -0.2); f.camera.lookAt(v.x, 0.45, -1.4); f.camera.updateMatrixWorld(); ok(f.game.looked() === 'toilet', 'looking at it there is nothing to flush: ' + f.game.looked());
  E.acts.play(); tool.go(0.5); f.toggle('toilet'); tool.go(20); ok(f.sim.volume > 0.0005, 'flushed without end it does not run over: ' + f.sim.volume); return out;
})()`;

// Each part of a wall before and after all of them were moved, with its neighbours.
const LOOK = `(k, R) => {
  const E = edit, at = window.spots ??= JSON.parse(localStorage.spots ?? '{}'); E.choose(null);
  if (!at[k]) { E.choose(E.parts.get(k)); at[k] = E.gizmo.object.position.toArray(); E.choose(null); localStorage.spots = JSON.stringify(at); }
  const v = at[k], n = Math.abs(v[0] - R.x0) < 0.5 ? [1, 0] : Math.abs(v[0] - R.x1) < 0.5 ? [-1, 0] : [0, v[2] < (R.z0 + R.z1) / 2 ? 1 : -1];
  const far = Math.min(4, (n[0] ? R.x1 - R.x0 : R.z1 - R.z0) - 0.3); H.see(v[0] + n[0] * far, Math.min(v[1] + 0.5, R.h - 0.3), v[2] + n[1] * far, v); return H.picture();
}`;
const MOVE = `(() => {
  const E = edit, said = {};
  for (const [k, it] of E.parts) {
    E.choose(it); const p = E.gizmo.object.position.clone(), a = E.gizmo.showZ ? 2 : 0, first = JSON.stringify(E.valueOf(it));
    for (const by of [0.6, -0.6, 0.3, -0.3]) { E.moveTo(it, p.clone().setComponent(a, p.getComponent(a) + by)); if (JSON.stringify(E.valueOf(it)) !== first && !E.warn(it)) break; }
    said[k] = JSON.stringify(E.valueOf(it)) + ' ' + E.warn(it);
  }
  E.commit(); E.old = E.waiting().length > 0; E.acts.apply(); return said;
})()`;
async function partsOf(dist, room) {
  const page = await openRoom(dist, room, { edit: true, width: 720, height: 450 }), R = JSON.stringify(layoutOf(room).ROOM);
  const ready = async () => { await page.until('!!window.edit && !window.edit.old'); await page.evaluate(HELP); };
  try {
    await ready(); const keys = await page.evaluate('[...edit.parts.keys()]');
    const take = async (when) => { for (const k of keys) savePicture(path.join(OUT, `editor-${room}-${k}-${when}.png`), await page.evaluate(`(${LOOK})(${JSON.stringify(k)}, ${R})`)); };
    await take('a'); const said = await page.evaluate(MOVE); await ready(); await take('b');
    if (page.errors.length) console.log(`FAIL  ${room}: ${page.errors[0]}`);
    return keys.map((k) => ({ room, k, to: said[k] }));
  } finally { await page.close(); }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), dist = await build(); if (!dist) process.exit(1); fs.mkdirSync(OUT, { recursive: true });
  if (args[0] === '--parts') {
    const rooms = pickRooms(args.slice(1)), all = (await pool(rooms.map((r) => () => partsOf(dist, r).catch((e) => { console.log(`FAIL  ${r}: ${e.message.split('\n')[0]}`); return []; })), 4)).flat();
    for (const { room, k, to } of all) console.log(`${room} ${k}: ${to}`);
    const d = await desk(), PER = 8; let n = 0;
    for (let i = 0; i < all.length; i += PER) {
      const half = all.slice(i, i + PER).map(({ room, k }) => ['a', 'b'].map((w) => [`${room} ${k} ${w === 'a' ? 'before' : 'after'}`, `editor-${room}-${k}-${w}.png`]));
      await d.sheet(`editor-parts-${++n}.png`, half.flatMap((_, j) => (j % 2 ? [] : [[...half[j], ...(half[j + 1] ?? [])]])), 480, 300);
    }
    await d.close(); for (const { room, k } of all) for (const w of 'ab') fs.rmSync(path.join(OUT, `editor-${room}-${k}-${w}.png`));
    console.log(`Pictures: ${path.relative(process.cwd(), OUT)}/editor-parts-1.png to -${n}.png`); process.exit(0);
  }
  const F = await editorWorks(dist, path.join(OUT, 'editor.png')); console.log(F.fails.length ? F.fails.map((m) => `FAIL  ${m}`).join('\n') : `PASS  ${F.passed} things about the editor`); process.exit(F.fails.length ? 1 : 0);
}
