// Moving things about in a room: ?room=kitchen&edit. Nothing in the room moves by itself meanwhile, and the eye flies.
// Loose things go where they are put at once. What is on a wall stays on a wall, and shows as an outline until Apply.
// A change to a door, a window or a shelf then loads the room again, built around its new place.
//   draft.js   what was changed, as data and as text      space.js   what touches what
//   parts.js   doors, windows, cupboards                  models.js  pictures, clocks, lamps
//   panel.js   the buttons
import * as THREE from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { BELL, HELM, HOOKS, ROOM, WELL, clamp } from '../config.js';
import { PROPS } from '../props.js';
import { floodify } from '../shared.js';
import { close, copyOf, count, isPart, isShelf, readPart, same, save, textOf } from './draft.js';
import { HANGABLE, boundsOf, ghostOf, kindOf, makeHanger, placeOf, putAt, shelfAt, sizeOf, titleOf, turnOf } from './models.js';
import { NAMES, PARTS, axesOf, blocked, boxOf, leaves, middle, moved, nameOf, touches, wallOf } from './parts.js';
import { addPanel } from './panel.js';
import { makeSpace } from './space.js';

const YELLOW = 0xffc857, RED = 0xff4a30, BLUE = 0x5cc8e0;
const QUARTER = Math.PI / 2;
const SPEED = 2.2, LOOK = 0.0034, START_DRAG = 5; // m/s, radians and pixels
const mm = (v) => Math.round(v * 1000) / 1000 || 0, round = (v) => Math.round(v * 1e4) / 1e4 || 0;
const e = new THREE.Euler(), dir = new THREE.Vector3(), p = new THREE.Vector3(), box = new THREE.Box3();
const caster = new THREE.Raycaster(), $ = (s) => document.querySelector(s);

// What cannot be added or moved, because something else in the room holds or steers it.
const odd = (kind) => { const d = PROPS[kind]; return !!(d.rail || d.rides || d.ends || d.moved || kind === BELL?.prop || kind === HELM?.prop); };
const hangs = (kind) => HOOKS.length > 0 && !!PROPS[kind].loop;
export const LOOSE = Object.keys(PROPS).filter((k) => !odd(k) && !hangs(k));

const edges = (w, h, d, color) => {
  const line = new THREE.LineBasicMaterial({ color, depthTest: false, transparent: true });
  const m = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), line); m.renderOrder = 5; return m;
};
const rotOf = (q) => {
  e.setFromQuaternion(q, 'YXZ'); const r = [e.x, e.y, e.z].map(round);
  return Math.abs(r[0]) < 0.002 && Math.abs(r[2]) < 0.002 ? r[1] : r;
};

export async function startEditor({ room: id, draft, from, lost }) {
  const f = window.flood, { scene, camera, renderer, phys, room, pipe, view } = f, canvas = renderer.domElement, L = { ...await import('../config.js') };
  const over = new THREE.Scene(), space = makeSpace(phys), hanger = makeHanger(space, view);
  let right = true, fine = false;                 // rings stop at every 90°; Shift is held for small steps
  let on = true, chosen = null, mode = 'translate', touching = null, message = '', kept = true, panel = null;

  // --- everything that can be picked: things, models, parts of the walls
  const things = new Map(), models = new Map(), parts = new Map();
  phys.bodies.forEach((B, i) => {
    const key = from[i], kind = B.name, hung = typeof key === 'number' && hangs(kind);
    const first = draft.things[key]?.was ?? [copyOf(B.home.pos), copyOf(B.home.rot ?? 0)];
    things.set(key, { type: 'thing', key, kind, B, first, tied: odd(kind) || hung });
  });
  const lights = []; scene.traverse((o) => { if (o.isPointLight || o.isSpotLight) lights.push(o); });
  const numbers = {}; scene.updateMatrixWorld(true);
  const addModel = (mesh, key, more = {}) => {
    const ghost = ghostOf(mesh), it = { type: 'model', key, n: mesh.userData.put, mesh, ghost, size: sizeOf(ghost), ...more };
    it.leans = Math.abs(mesh.rotation.x) + Math.abs(mesh.rotation.z) > 0.01;
    models.set(key, it); return it;
  };
  for (const mesh of scene.children.filter((o) => o.userData.put)) {
    const n = mesh.userData.put, first = placeOf(mesh), { where, normal } = kindOf(mesh);
    const k = numbers[n] = (numbers[n] ?? 0) + 1;
    const it = addModel(mesh, `${n}#${k}`, { first, where, normal, spin: normal ? first[3] - turnOf(normal) : 0 });
    if (where === 'stuck') continue;
    const b = boundsOf(mesh); box.min.set(b[0], b[2], b[4]); box.max.set(b[1], b[3], b[5]); box.expandByScalar(0.3);
    it.lights = lights.filter((l) => l.parent === scene && box.containsPoint(l.position)).map((l) => [l, l.position.clone().sub(mesh.position)]);
  }
  for (const key of PARTS) parts.set(key, { type: 'part', key, first: draft.applied[key]?.was ?? readPart(L, key) });
  // Edits of models that are no longer there, that were moved in the code since, or that the code has by now.
  const rebuilt = Object.keys(draft.applied).some(isPart);      // what stands on a shelf came along with it
  for (const k of ['fixed', 'wall', 'applied']) for (const [key, d] of Object.entries(draft[k])) {
    if (isPart(key)) continue;
    if (key.startsWith('new:')) {
      if ([...models.values()].some((m) => m.n === d.n && close(m.first, d.now))) delete draft[k][key];
      continue;
    }
    const it = models.get(key), done = it && close(it.first, d.now);
    if (it && !done && (rebuilt || close(it.first, d.was))) continue;
    delete draft[k][key]; if (!done && k !== 'applied' && d.now) lost++;
  }
  const addHung = async (key, n) => {
    if (n === 'shelf') { const it = { type: 'part', key, shelf: true, first: null }; parts.set(key, it); return it; }
    await room.prop.load([n]); const mesh = room.prop.put(n, 0, 0, 0); mesh.visible = false;
    return addModel(mesh, key, { where: 'wall', first: null, spin: 0 });
  };
  for (const [key, d] of Object.entries({ ...draft.applied, ...draft.wall })) if (key.startsWith('new:')) await addHung(key, d.n);
  const wood = floodify(new THREE.MeshStandardMaterial({ color: 0x8a6238, roughness: 0.6 }), { porous: 0.5 });
  for (const [k, d] of Object.entries(draft.applied)) if (isShelf(k, d)) {
    const b = d.now, m = new THREE.Mesh(new THREE.BoxGeometry(b[1] - b[0], b[3] - b[2], b[5] - b[4]), wood);
    m.position.set(...middle(b)); m.castShadow = m.receiveShadow = true; scene.add(m);
  }

  // --- where each of them is. valueOf: as it is asked for. builtAt: as the room is now.
  const waits = (it) => it.type === 'part' || it.where === 'wall' || it.where === 'ceiling';
  const entry = (it) => (it.type === 'thing' ? (typeof it.key === 'number' ? draft.things[it.key] : draft.more.find((m) => m.id === it.key))
    : draft[waits(it) ? 'wall' : 'fixed'][it.key]);
  const valueOf = (it) => { const d = entry(it); return d ? d.now : it.type === 'thing' && typeof it.key !== 'number' ? null : it.first; };
  const builtAt = (it) => { const d = draft.applied[it.key]; return d ? d.now : it.first; };
  const waiting = () => [...models.values(), ...parts.values()].filter((it) => waits(it) && !same(valueOf(it), builtAt(it)));
  const setTo = (it, now) => {
    if (it.type === 'thing' && typeof it.key !== 'number') {
      const i = draft.more.findIndex((m) => m.id === it.key), d = { id: it.key, kind: it.kind, now };
      if (i < 0) { if (now) draft.more.push(d); } else if (now) draft.more[i] = d; else draft.more.splice(i, 1);
      return;
    }
    const where = it.type === 'thing' ? draft.things : draft[waits(it) ? 'wall' : 'fixed'];
    if (same(now, it.first)) { delete where[it.key]; return; }
    if (it.type === 'thing') where[it.key] = { kind: it.kind, was: it.first, now };
    else where[it.key] = { ...(it.first ? { was: it.first } : { n: it.shelf ? 'shelf' : it.n }), now };
  };

  // --- from the draft into the room
  const park = (B, away) => {
    const i = phys.bodies.indexOf(B); B.mesh.visible = !away; B.rb.setEnabled(!away);
    if (away && i >= 0) phys.bodies.splice(i, 1); else if (!away && i < 0) phys.bodies.push(B);
  };
  const show = (it) => {
    const v = valueOf(it);
    if (it.type === 'thing') {
      park(it.B, !v); if (!v) return; const [at, rot] = v; Object.assign(it.B.home, { pos: at, rot });
      if (Array.isArray(rot)) e.set(...rot, 'YXZ'); else e.set(0, rot, 0, 'YXZ');
      it.B.rb.setRotation(new THREE.Quaternion().setFromEuler(e), false); space.put(it.B, { x: at[0], y: at[1], z: at[2] });
    } else if (it.type === 'model') {
      const b = waits(it) ? builtAt(it) : v; it.mesh.visible = !!b; if (!b) return; putAt(it.mesh, b);
      for (const [l, by] of it.lights ?? []) l.position.copy(it.mesh.position).add(by);
    }
  };
  const showAll = () => { for (const m of [things, models]) for (const it of m.values()) if (it.where !== 'stuck') show(it); };

  // --- outlines of what waits for Apply
  const outlines = new Map();
  const outlineOf = (it) => {
    if (outlines.has(it.key)) return outlines.get(it.key);
    const g = new THREE.Group(), b = it.type === 'part' ? boxOf(it.key, valueOf(it) ?? builtAt(it)) : null;
    const size = b ? new THREE.Vector3(b[1] - b[0], b[3] - b[2], b[5] - b[4]) : it.size.getSize(new THREE.Vector3());
    const line = edges(size.x, size.y, size.z, YELLOW); g.add(line);
    if (b) {
      const fill = new THREE.MeshBasicMaterial({ color: YELLOW, transparent: true, opacity: 0.16, depthTest: false });
      g.add(new THREE.Mesh(line.geometry.parameters.geometry, fill));
    } else { it.size.getCenter(line.position); g.add(it.ghost); }
    g.userData.line = line; over.add(g); outlines.set(it.key, g); return g;
  };
  const placeOutline = (it) => {
    const g = outlineOf(it), v = valueOf(it), at = v ?? builtAt(it); g.visible = !!at && (it === chosen || !same(v, builtAt(it)));
    if (!g.visible) return;
    if (it.type === 'part') g.position.set(...middle(boxOf(it.key, at))); else putAt(g, at);
    g.userData.line.material.color.set(!v || warn(it) ? RED : it === chosen ? YELLOW : BLUE);
  };
  const outlineAll = () => { for (const it of waiting()) outlineOf(it); for (const k of outlines.keys()) placeOutline(models.get(k) ?? parts.get(k)); };
  let frame = null;                               // around the thing that is chosen
  const frameThing = () => {
    frame?.removeFromParent(); frame = null; if (!chosen || waits(chosen)) return;
    const s = chosen.type === 'thing' ? chosen.B.half.clone().multiplyScalar(2) : chosen.size.getSize(new THREE.Vector3());
    frame = edges(s.x + 0.01, s.y + 0.01, s.z + 0.01, YELLOW); over.add(frame);
  };
  const followThing = () => {
    if (!frame) return; const m = meshOf(chosen); frame.position.copy(m.position); frame.quaternion.copy(m.quaternion);
    if (chosen.type === 'model') frame.position.add(chosen.size.getCenter(p).applyQuaternion(m.quaternion));
    frame.material.color.set(touching ? RED : YELLOW);
  };
  const meshOf = (it) => (it.type === 'thing' ? it.B.mesh : waits(it) ? outlineOf(it) : it.mesh);

  // What is wrong with the place it is in, in words.
  const warn = (it) => {
    const v = valueOf(it); if (!v || same(v, it.first)) return '';
    if (it.key === 'TOILET') {                     // the loose things around it stay where they are
      const b = boxOf(it.key, v), by = phys.bodies.find((B) => touches(b, boundsOf(B.mesh)));
      return blocked(it.key, v) || (by ? `The ${by.name} is in the way. Move it too.` : '');
    }
    if (it.type === 'part') return blocked(it.key, v, builtAt(it));
    if (it.where === 'wall') {
      const s = it.size.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(v[3]).setPosition(v[0], v[1], v[2]));
      return blocked('', [s.min.x, s.max.x, s.min.y, s.max.y, s.min.z, s.max.z]);
    }
    return '';
  };
  const feel = () => {
    const B = chosen?.type === 'thing' && valueOf(chosen) ? space.inside(chosen.B) : null;
    touching = B === true ? 'It is inside a part of the room.' : B ? `It is inside the ${B.name}.` : null;
  };

  // --- going back and forth
  const past = [], future = [], states = () => JSON.stringify({ things: draft.things, more: draft.more, fixed: draft.fixed, wall: draft.wall });
  let last = states();
  const refresh = () => { feel(); outlineAll(); panel?.paint(); };
  const commit = () => {
    const s = states(); if (s !== last) { past.push(last); future.length = 0; last = s; }
    kept = save(id, draft); refresh();
  };
  const step = (out, into) => {
    if (!out.length) return; into.push(last); last = out.pop(); Object.assign(draft, JSON.parse(last));
    kept = save(id, draft); showAll(); if (chosen && !valueOf(chosen)) choose(null); gizmoTo(); refresh();
  };

  // --- the arrows
  const gizmo = new TransformControls(camera, canvas); gizmo.setSize(0.8); over.add(gizmo.getHelper());
  // Its middle would carry a thing through the air. There one takes hold of the thing itself: see slide.
  const middles = []; gizmo.getHelper().traverse((o) => { if (o.name === 'XYZ') middles.push(o); }); middles.forEach((o) => o.removeFromParent());
  // Things turn every way, models only about the vertical, and what hangs on a wall not at all.
  const turns = (it) => !!it && !it.tied && !!valueOf(it)
    && (it.type === 'thing' || (!it.leans && (it.where === 'free' || it.where === 'ceiling')));
  const gizmoTo = () => {
    if (!chosen || chosen.tied || !valueOf(chosen)) { gizmo.detach(); return; }
    const wall = waits(chosen), v = valueOf(chosen); if (wall) placeOutline(chosen);
    const rings = mode === 'rotate' && turns(chosen);
    const axes = rings && chosen.type === 'model' ? ['y'] : !wall || chosen.where === 'free' ? ['x', 'y', 'z'] : chosen.type === 'part' ? axesOf(chosen.key, v)
      : chosen.where === 'ceiling' ? ['x', 'z'] : Math.abs(normalOf(chosen).x) > 0.7 ? ['y', 'z'] : ['x', 'y'];
    gizmo.setMode(rings ? 'rotate' : 'translate');
    gizmo.showX = axes.includes('x'); gizmo.showY = axes.includes('y'); gizmo.showZ = axes.includes('z'); gizmo.showE = false;
    gizmo.attach(meshOf(chosen));
  };
  const normalOf = (it) => { const a = valueOf(it)[3] - (it.spin ?? 0); return new THREE.Vector3(Math.sin(a), 0, Math.cos(a)); };
  const yawOf = (it, q) => {                      // the rings may have said the same turn with three angles
    const a = round(2 * Math.atan2(q.y, q.w)); meshOf(it).rotation.set(0, a, 0); return round(Math.atan2(Math.sin(a), Math.cos(a)));
  };
  const moveTo = (it, to, q) => {                 // to: where the arrows were drawn, or what was typed
    if (it.type === 'thing') {
      const b = B_in(to); setTo(it, [[mm(b.x), mm(b.y), mm(b.z)], q ? rotOf(q) : valueOf(it)[1]]);
    } else if (it.type === 'part') setTo(it, moved(it.key, valueOf(it), [to.x, to.y, to.z]));
    else if (it.where === 'wall') {               // no nearer to the wall and no further from it
      const n = normalOf(it), off = p.set(...valueOf(it).slice(0, 3)).sub(to).dot(n);
      setTo(it, hanger.hang(it, to.clone().addScaledVector(n, off), n));
    }
    else {
      const b = B_in(to), v = valueOf(it); setTo(it, [mm(b.x), it.where === 'ceiling' ? v[1] : mm(b.y), mm(b.z), q ? yawOf(it, q) : v[3]]);
    }
    show(it); if (waits(it)) placeOutline(it);
  };
  const top = Math.max(ROOM.h, WELL?.h ?? 0);
  const B_in = ({ x, y, z }) => ({ x: clamp(x, ROOM.x0 + 0.01, ROOM.x1 - 0.01), y: clamp(y, 0.005, top - 0.01), z: clamp(z, ROOM.z0 + 0.01, ROOM.z1 - 0.01) });
  gizmo.addEventListener('objectChange', () => {
    const m = meshOf(chosen), rings = gizmo.mode === 'rotate', q = m.quaternion.clone();
    if (rings && right && !fine && gizmo.axis === 'Y') {      // to the walls, however it stood before
      e.setFromQuaternion(q, 'YXZ'); e.y = Math.round(e.y / QUARTER) * QUARTER; q.setFromEuler(e);
    }
    moveTo(chosen, m.position.clone(), rings || chosen.type === 'thing' ? q : undefined); feel(); panel.follow();
  });
  gizmo.addEventListener('dragging-changed', ({ value }) => { if (!value) commit(); });

  // --- choosing
  const say = (m = '') => { message = m; panel?.paint(); };
  const choose = (it) => {
    chosen = it; message = it?.tied ? 'The room holds or steers this one, so it stays where it is.' : '';
    frameThing(); gizmoTo(); refresh();
  };
  const aimAt = (ev) => {
    const r = canvas.getBoundingClientRect(); p.set(((ev.clientX - r.left) / r.width) * 2 - 1, 1 - ((ev.clientY - r.top) / r.height) * 2, 0);
    camera.updateMatrixWorld(); caster.setFromCamera(p, camera); return dir.copy(caster.ray.direction);
  };
  const under = (ev) => {
    aimAt(ev); const { ray } = caster, hit = space.ray(ray.origin, ray.direction), far = hit?.t ?? 50; let best = null;
    const near = (it, t) => { if (t !== null && t <= far + 0.14 && (!best || t < best.t)) best = { it, t }; };
    if (hit?.body) near([...things.values()].find((t) => t.B === hit.body), hit.t);
    const cut = (b) => { box.min.set(b[0], b[2], b[4]); box.max.set(b[1], b[3], b[5]); const q = ray.intersectBox(box, new THREE.Vector3()); return q && q.distanceTo(ray.origin); };
    for (const it of models.values()) if (it.mesh.visible) near(it, cut(boundsOf(it.mesh)));
    for (const it of parts.values()) { const b = builtAt(it); if (b) near(it, cut(boxOf(it.key, b))); }
    // what waits is on top of everything, and so can be picked through everything
    for (const it of waiting()) if (valueOf(it)) {
      const t = it.type === 'part' ? cut(boxOf(it.key, valueOf(it))) : cut(boundsOf(outlineOf(it))); if (t !== null) near(it, Math.min(t, far) - 0.05);
    }
    return best?.it ?? (hit && !hit.body ? 'room' : null);
  };

  // --- pulling something along by itself: a thing lies on what the pointer is on, a picture goes from wall to wall
  const slide = (it, ev) => {
    const d = aimAt(ev), o = caster.ray.origin;
    if (it.type === 'thing' || it.where === 'free') {
      const hit = space.ray(o, d, { except: it.B }); if (!hit) return;
      const s = it.type === 'thing' ? it.B.half : it.size.getSize(new THREE.Vector3()).multiplyScalar(0.5), m = meshOf(it).matrixWorld.elements;
      const reach = (n) => [0, 1, 2].reduce((r, i) => r + Math.abs(m[i * 4] * n.x + m[i * 4 + 1] * n.y + m[i * 4 + 2] * n.z) * s.getComponent(i), 0);
      const to = hit.point.clone().addScaledVector(hit.normal, reach(hit.normal) + 0.005);
      if (it.type === 'model') { if (hit.normal.y < 0.7) return; to.copy(hit.point); to.y -= it.size.min.y - 0.001; moveTo(it, to); } else { moveTo(it, to); if (space.drop(it.B)) keepPlace(it); }
    } else if (it.where === 'ceiling') {
      const v = valueOf(it), t = (ROOM.h - o.y) / d.y; if (t > 0 && t < 30) moveTo(it, p.copy(o).addScaledVector(d, t).setY(v[1]).clone());
    } else {
      const hit = hanger.aim(o, d); if (!hit) return;
      if (it.shelf) setTo(it, shelfAt(hit.point, hit.normal));
      else if (it.type === 'model') { hit.point.y -= it.size.getCenter(p).y; setTo(it, hanger.hang(it, hit.point, hit.normal)); } else {
        const [axis, way] = it.key === 'DOOR' ? ['x', -1] : wallOf(boxOf(it.key, valueOf(it)));
        if (hit.normal[axis] * way < 0.7) return;             // another wall than its own
        moveTo(it, hit.point); return;
      }
      if (it.shelf) { outlines.get(it.key)?.removeFromParent(); outlines.delete(it.key); }   // it may lie the other way now
      placeOutline(it);
    }
  };
  const keepPlace = (it) => { setTo(it, [it.B.pos.toArray().map(mm), valueOf(it)[1]]); show(it); };

  // --- what the buttons do
  const acts = {
    undo: () => step(past, future), redo: () => step(future, past),
    turn: () => { mode = mode === 'translate' ? 'rotate' : 'translate'; gizmoTo(); panel.paint(); },
    // On to the next multiple of 90°, so that what stands askew is straight after one press.
    quarter: (back = false) => {
      if (!turns(chosen)) return; const a = turn.get() / 90, k = back ? Math.ceil(a - 0.001) - 1 : Math.floor(a + 0.001) + 1;
      const n = ((k % 4) + 4) % 4; turn.set((n === 3 ? -1 : n) * 90); gizmoTo(); commit();
    },
    right: (yes) => { right = yes; snap(fine); },
    drop: () => {
      if (chosen?.type !== 'thing' || chosen.tied) return;
      if (space.drop(chosen.B)) { keepPlace(chosen); commit(); } else say('There is no room for it here. Move it first.');
    },
    back: () => {
      if (!chosen?.first) return; setTo(chosen, copyOf(chosen.first)); show(chosen); gizmoTo(); commit();
    },
    remove: () => {
      const it = chosen; if (!it || it.tied || (it.type === 'part' && !it.shelf)) return;
      if (it.first) setTo(it, null); else if (it.type === 'thing') setTo(it, null); else delete draft.wall[it.key];
      show(it); if (waits(it)) placeOutline(it); choose(null); commit();
    },
    async add(kind) {
      say('Loading…'); try { await room.prop.load([kind]); } catch { say('This one could not be loaded.'); return; }
      const made = room.prop(kind), key = `a${Date.now().toString(36)}${things.size}`;
      const B = phys.add(made.mesh, { ...PROPS[kind], half: made.half, pos: [0, top - 0.3, 0], rot: 0, name: kind });
      const it = { type: 'thing', key, kind, B, first: null }; things.set(key, it);
      camera.getWorldDirection(dir); const hit = space.ray(camera.position, dir, { except: B });
      const far = Math.min(hit ? hit.t - B.rad : 2, 2.5), at = p.copy(camera.position).addScaledVector(dir, Math.max(0.3, far));
      const [hx, hz] = [Math.min(B.half.x, 1), Math.min(B.half.z, 1)];
      setTo(it, [[mm(clamp(at.x, ROOM.x0 + hx, ROOM.x1 - hx)), mm(Math.max(at.y, B.half.y)), mm(clamp(at.z, ROOM.z0 + hz, ROOM.z1 - hz))], 0]);
      show(it); if (space.drop(B)) keepPlace(it); choose(it); commit();
    },
    async hang(n) {
      const key = `new:${Date.now().toString(36)}`; say('Loading…');
      let it; try { it = await addHung(key, n); } catch { say('This one could not be loaded.'); return; }
      camera.getWorldDirection(dir); const hit = hanger.aim(camera.position, dir) ?? { point: new THREE.Vector3(0, 1.5, ROOM.z0), normal: new THREE.Vector3(0, 0, 1) };
      hit.point.y = clamp(hit.point.y, 0.6, ROOM.h - 0.5);
      setTo(it, it.shelf ? shelfAt(hit.point, hit.normal) : hanger.hang(it, hit.point, hit.normal)); choose(it); commit();
    },
    apply() {
      const list = waiting(); if (!list.length) return;
      const again = list.some((it) => it.type === 'part'), before = draft.applied; draft.applied = copyOf(draft.wall);
      kept = save(id, draft); if (again && !kept) { draft.applied = before; say('This browser keeps nothing, so the room cannot be built again.'); return; }
      if (again) { keepEye(); location.reload(); return; }
      list.forEach(show); gizmoTo(); refresh();
    },
    text: () => textOf(id, draft),
    async copy() {
      const t = textOf(id, draft), n = waiting().length, rest = n ? ' What waits for Apply is not in it.' : '';
      try { await navigator.clipboard.writeText(t); say(`Copied.${rest}`); } catch { panel.select(); say(`Press Ctrl+C or ⌘C to copy.${rest}`); }
    },
    clear() {
      const again = [...parts.values()].some((it) => !same(builtAt(it), it.first));
      Object.assign(draft, { things: {}, more: [], fixed: {}, wall: {}, applied: {} }); choose(null); commit();
      if (again) { keepEye(); location.reload(); } else { showAll(); refresh(); }
    },
    play() {
      choose(null); on = false; panel.show(false); over.visible = false; f.reset(); renderer.setAnimationLoop(f.frame); $('#play').click();
    },
    edit() {
      on = true; f.S.playing = false; document.exitPointerLock?.(); $('#hud').hidden = $('#touch').hidden = true;
      if (f.S.tool === 1 || f.S.tool === 4) f.pick(0);
      f.reset(); for (const k in f.key) f.key[k] = false;
      over.visible = true; panel.show(true); showAll(); look(); renderer.setAnimationLoop(loop); refresh();
    },
  };

  // --- the numbers in the panel
  const axis = (i) => ({ get: () => { const v = valueOf(chosen), q = chosen.type === 'thing' ? v[0] : chosen.type === 'part' ? middle(boxOf(chosen.key, v)) : v; return q[i]; },
    set: (n) => { const m = p.set(...[0, 1, 2].map((j) => axis(j).get())).clone().setComponent(i, n); moveTo(chosen, m); } });
  const turn = { get: () => { const r = chosen.type === 'thing' ? valueOf(chosen)[1] : valueOf(chosen)[3]; return ((Array.isArray(r) ? r[1] : r) * 180) / Math.PI; },
    set: (n) => {
      const a = round((n * Math.PI) / 180), v = copyOf(valueOf(chosen));
      if (chosen.type === 'model') v[3] = a; else if (Array.isArray(v[1])) v[1][1] = a; else v[1] = a;
      setTo(chosen, v); show(chosen); if (waits(chosen)) placeOutline(chosen);
    } };
  const fields = () => {
    if (!chosen || !valueOf(chosen) || chosen.tied || chosen.where === 'stuck') return [];
    const only = gizmo.mode === 'rotate' && chosen.type === 'model', axes = only ? [] : [gizmo.showX && 0, gizmo.showY && 1, gizmo.showZ && 2].filter((i) => i !== false);
    const set = (q) => ({ ...q, set: (n) => { if (Number.isFinite(n)) q.set(n); gizmoTo(); commit(); } });
    return [...axes.map((i) => ({ name: ['X', 'Height', 'Z'][i], unit: 'm', ...set(axis(i)) })), ...(turns(chosen) ? [{ name: 'Turn', unit: '°', ...set(turn) }] : [])];
  };
  const about = () => {
    if (!chosen) return null; const v = valueOf(chosen), { type, where, key } = chosen;
    const name = type === 'thing' ? chosen.kind : type === 'part' ? (chosen.shelf ? NAMES.HUNG : nameOf(key)) : titleOf(chosen.n);
    return {
      name, fields: fields(), thing: type === 'thing' && !chosen.tied, warning: touching ?? warn(chosen), mode, turns: turns(chosen), right,
      changed: !!chosen.first && !same(v, chosen.first), removable: !chosen.tied && where !== 'stuck' && (type !== 'part' || !!chosen.shelf),
      note: [waits(chosen) && `It stays on the ${where === 'ceiling' ? 'ceiling' : 'wall'}.`,
        leaves(key) && (key === 'TOILET' ? 'The paper holder stays where it is until the change is made in the code.' : 'Part of its frame or its sign stays behind here until the change is made in the code.')].filter(Boolean).join(' '),
    };
  };

  // --- mouse and keys
  const held = new Set(), eye = { yaw: f.player.yaw, pitch: f.player.pitch }; let press = null;
  const look = () => camera.rotation.set(eye.pitch, eye.yaw, 0, 'YXZ');
  const keepEye = () => { try { sessionStorage.setItem('flood-edit-eye', JSON.stringify([id, ...camera.position.toArray(), eye.yaw, eye.pitch])); } catch { /* starts at the door then */ } };
  try {
    const [r, x, y, z, a, b] = JSON.parse(sessionStorage.getItem('flood-edit-eye')) ?? []; sessionStorage.removeItem('flood-edit-eye');
    if (r === id) { camera.position.set(x, y, z); Object.assign(eye, { yaw: a, pitch: b }); }
  } catch { /* no place was kept */ }
  canvas.addEventListener('pointerdown', (ev) => {
    if (!on || gizmo.dragging) return; document.activeElement?.blur?.();
    const it = ev.button === 0 ? under(ev) : null; press = { x: ev.clientX, y: ev.clientY, it, far: false, button: ev.button };
    try { canvas.setPointerCapture(ev.pointerId); } catch { /* it is gone already */ }
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (!on || !press || gizmo.dragging) return; const dx = ev.clientX - press.x, dy = ev.clientY - press.y;
    if (!press.far && Math.hypot(dx, dy) < START_DRAG) return; press.far = true;
    // Only what was chosen before can be pulled along, so that looking around moves nothing by mistake.
    if (press.it && press.it === chosen && !chosen.tied && chosen.where !== 'stuck') { slide(chosen, ev); feel(); panel.follow(); press.slid = true; return; }
    eye.yaw += dx * LOOK; eye.pitch = clamp(eye.pitch + dy * LOOK, -1.54, 1.54); press.x = ev.clientX; press.y = ev.clientY; look();
  });
  const release = () => {
    if (!on || !press) return; const { it, far, slid, button } = press; press = null;
    if (slid) { gizmoTo(); commit(); return; } if (far || button !== 0) return;
    if (it === 'room' || it?.where === 'stuck') { choose(null); say('This is built into the room and cannot be moved here.'); } else choose(it);
  };
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', () => { if (press?.slid) release(); press = null; });
  canvas.addEventListener('wheel', (ev) => { if (!on) return; camera.getWorldDirection(dir); fly(dir, clamp(-ev.deltaY * 0.003, -0.5, 0.5)); }, { passive: true });
  const fly = (d, by) => {
    camera.position.addScaledVector(d, by); const c = camera.position, g = 0.1;
    c.set(clamp(c.x, ROOM.x0 + g, ROOM.x1 - g), clamp(c.y, g, top - g), clamp(c.z, ROOM.z0 + g, ROOM.z1 - g));
  };
  const snap = (yes) => { fine = yes; gizmo.setTranslationSnap(yes ? 0.05 : null); gizmo.setRotationSnap(yes ? Math.PI / 12 : right ? QUARTER : null); };
  snap(false);
  const KEYS = { KeyR: 'turn', KeyC: 'drop', Delete: 'remove', Backspace: 'remove' };
  const typing = (ev) => ev.target?.closest?.('input,textarea');
  // First of all, so that the game does not hear the keys: it would start with Enter.
  addEventListener('keydown', (ev) => {
    if (!on) { if (ev.code === 'KeyB' && !ev.repeat && !ev.metaKey && !ev.ctrlKey) acts.edit(); return; }
    ev.stopImmediatePropagation(); if (typing(ev)) return;
    if ((ev.metaKey || ev.ctrlKey) && ev.code === 'KeyZ') { ev.preventDefault(); acts[ev.shiftKey ? 'redo' : 'undo'](); return; }
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (ev.key === 'Shift') snap(true); held.add(ev.code); if (ev.repeat) return;
    if (ev.code === 'Escape') choose(null); else if (ev.code === 'KeyT') acts.quarter(ev.shiftKey); else if (KEYS[ev.code]) { ev.preventDefault(); acts[KEYS[ev.code]](); }
  }, true);
  addEventListener('keyup', (ev) => { held.delete(ev.code); if (ev.key === 'Shift') snap(false); }, true);
  addEventListener('blur', () => { held.clear(); snap(false); });

  // --- the picture
  const SIDE = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const draw = (dt) => {
    const w = (a, b) => (held.has(a) ? 1 : 0) - (held.has(b) ? 1 : 0), ahead = w('KeyW', 'KeyS'), side = w('KeyD', 'KeyA'), up = w('KeyE', 'KeyQ');
    if (ahead || side || up) {
      camera.getWorldDirection(dir).setY(0).normalize(); SIDE.crossVectors(dir, UP);
      fly(dir.multiplyScalar(ahead).addScaledVector(SIDE, side).addScaledVector(UP, up).normalize(), SPEED * dt);
    }
    camera.updateMatrixWorld(); followThing(); pipe.render(dt);
    renderer.setRenderTarget(null); renderer.clearDepth(); renderer.render(over, camera);
  };
  let was = 0;
  const loop = (time) => { const dt = clamp((time - was) / 1000, 0.001, 0.1); was = time; draw(dt); };

  panel = addPanel({ room: id, acts, about, LOOSE, HANGABLE, state: () => ({
    message, kept, waiting: waiting().length, undo: past.length, redo: future.length, changes: count(draft), text: textOf(id, draft),
  }) });
  $('#cover').classList.add('off'); f.S.playing = false; f.pick(0); look(); showAll(); over.visible = true; renderer.setAnimationLoop(loop);
  kept = save(id, draft); refresh();
  if (lost) say(`The room has changed since. ${lost} earlier ${lost === 1 ? 'change' : 'changes'} no longer fit and ${lost === 1 ? 'was' : 'were'} left out.`);
  return { draft, things, models, parts, acts, choose, moveTo, commit, slide, under, waiting, valueOf, builtAt, warn, space, gizmo, draw, eye, look, over, chosen: () => chosen, on: () => on };
}
