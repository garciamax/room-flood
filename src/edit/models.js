// The models that a room has put somewhere for good: pictures, clocks, lamps, crockery on a shelf. Which of them hang
// on a wall, how they sit on it, and a see-through copy that shows where one would go.
import * as THREE from 'three';
import { ROOM, SOLIDS, clamp } from '../config.js';
import { touches } from './parts.js';

const { x0, x1, z0, z1, h } = ROOM;
const mm = (v) => Math.round(v * 1000) / 1000, GAP = 0.06;
const box = new THREE.Box3(), v = new THREE.Vector3(), o = new THREE.Vector3(), d = new THREE.Vector3();

// What can be added to a wall. The shelf is a board of its own; the others are models with their back at z = 0.
export const HANGABLE = [
  ['shelf', 'Shelf'], ['hanging_picture_frame_01', 'Picture, upright'], ['hanging_picture_frame_02', 'Picture, wide'],
  ['wall_clock', 'Clock'], ['industrial_wall_lamp', 'Wall lamp (gives no light yet)'], ['power_box_01', 'Fuse box'], ['dartboard', 'Dartboard'],
];
export const SHELF = { long: 0.9, deep: 0.22, thick: 0.03 };
const TITLES = { ...Object.fromEntries(HANGABLE), industrial_wall_lamp: 'Wall lamp', hanging_industrial_lamp: 'Hanging lamp', modern_ceiling_lamp_01: 'Ceiling lamp' };
export const titleOf = (n) => TITLES[n] ?? n.replace(/_\d+$/, '').replaceAll('_', ' ');

export const placeOf = (m) => [...m.position.toArray(), m.rotation.y].map((c) => c || 0);
export const putAt = (m, [x, y, z, a]) => { m.position.set(x, y, z); m.rotation.y = a; m.updateMatrixWorld(true); };
export const boundsOf = (m) => { box.setFromObject(m); return [box.min.x, box.max.x, box.min.y, box.max.y, box.min.z, box.max.z]; };

// The walls of the room: which way each faces, and how far something is from it.
const SIDES = [[1, 0, (b) => b[0] - x0], [-1, 0, (b) => x1 - b[1]], [0, 1, (b) => b[4] - z0], [0, -1, (b) => z1 - b[5]]];
const sideOf = (b) => SIDES.map(([x, z, far]) => ({ n: new THREE.Vector3(x, 0, z), far: Math.abs(far(b)) })).sort((p, q) => p.far - q.far)[0];

// wall, ceiling, free: it stands on something, or stuck: furniture whose shape the water and the things know.
export function kindOf(m) {
  const b = boundsOf(m), { n, far } = sideOf(b);
  const solid = SOLIDS.some(({ box: s, round: r }) => {
    const t = s ?? [r[0] - r[2], r[0] + r[2], r[1] - r[2], r[1] + r[2], r[3]];
    return b[2] < 0.1 && touches(b, [t[0], t[1], 0, t[4], t[2], t[3]]);
  });
  if (solid || b[2] < 0.02) return { where: 'stuck' };
  if (b[3] > h - 0.12 && b[2] > h / 2) return { where: 'ceiling' };
  const deep = n.x ? b[1] - b[0] : b[5] - b[4];
  if (far < GAP && deep < 0.35) return { where: 'wall', normal: n };
  return { where: 'free' };
}

const yaw = (n) => Math.atan2(n.x, n.z);
// Puts models on walls. view: knows the surface one sees, which can lie before the one things bump into.
export function makeHanger(space, view) {
  const surface = (at, n, mesh) => {
    o.copy(at).addScaledVector(n, 0.3); d.copy(n).negate();
    const hit = space.ray(o, d, { things: false, list: space.walls }); if (!hit || hit.t > 0.8) return null;
    const shown = mesh?.visible; if (mesh) mesh.visible = false;   // or it would be hung on itself
    o.copy(hit.point).addScaledVector(n, 0.24);
    const seen = view.refine(o, d, { t: 0.24 }); if (mesh) mesh.visible = shown;
    return seen && seen.normal.dot(n) > 0.9 ? seen.point : hit.point;
  };
  // it: { size: its box when it stands at 0, 0, 0 without a turn, spin: how it is turned on its wall, mesh }.
  const hang = (it, at, n) => {
    const a = yaw(n) + (it.spin ?? 0), b = it.size.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(a));
    const p = v.copy(at).clone(), side = n.z ? 'x' : 'z', [lo, hi] = n.z ? [x0, x1] : [z0, z1];
    p[side] = clamp(p[side], lo - b.min[side], hi - b.max[side]); p.y = clamp(p.y, 0.05 - b.min.y, h - 0.02 - b.max.y);
    const on = surface(p, n, it.mesh) ?? p, back = -Math.min(b.min.dot(n), b.max.dot(n));
    const away = on.dot(n) + back + 0.001 - p.dot(n); p.addScaledVector(n, away);
    return [mm(p.x), mm(p.y), mm(p.z), a];
  };
  // The wall that a line from the eye ends on. Where it meets the floor first, the wall behind that.
  const aim = (from, dir) => {
    const hit = space.ray(from, dir, { things: false, list: space.walls });
    if (hit && Math.abs(hit.normal.y) < 0.2) return { point: hit.point, normal: hit.normal };
    const tx = dir.x > 0 ? (x1 - from.x) / dir.x : dir.x < 0 ? (x0 - from.x) / dir.x : 1e9;
    const tz = dir.z > 0 ? (z1 - from.z) / dir.z : dir.z < 0 ? (z0 - from.z) / dir.z : 1e9, t = Math.min(tx, tz);
    const normal = tx < tz ? new THREE.Vector3(-Math.sign(dir.x), 0, 0) : new THREE.Vector3(0, 0, -Math.sign(dir.z));
    return t < 1e8 ? { point: new THREE.Vector3().copy(from).addScaledVector(dir, t), normal } : null;
  };
  return { hang, aim };
}

// The box of a shelf on a wall, its middle as near to `at` as can be.
export function shelfAt(at, n) {
  const { long, deep, thick } = SHELF, along = n.z ? 'x' : 'z', [lo, hi] = n.z ? [x0, x1] : [z0, z1];
  const c = clamp(at[along], lo + long / 2, hi - long / 2), y = clamp(at.y, 0.1, h - 0.1), side = [c - long / 2, c + long / 2];
  const out = n.x ? at.x : at.z, s = n.x || n.z, depth = s > 0 ? [out, out + deep] : [out - deep, out];
  return [...(n.x ? depth : side), y - thick / 2, y + thick / 2, ...(n.x ? side : depth)].map(mm);
}

// A copy of a model that needs no light and lets the room through.
export function ghostOf(mesh) {
  const g = mesh.clone(); g.visible = true; g.position.set(0, 0, 0); g.rotation.y = 0;
  const lights = []; g.traverse((m) => {
    if (m.isLight) lights.push(m); if (!m.isMesh) return;
    const was = [m.material].flat()[0];
    m.material = new THREE.MeshBasicMaterial({ map: was.map ?? null, color: was.color ?? 0xffffff, transparent: true, opacity: 0.6, depthTest: false });
  });
  lights.forEach((l) => l.removeFromParent()); return g;
}
export const sizeOf = (ghost) => { ghost.updateMatrixWorld(true); return new THREE.Box3().setFromObject(ghost); };
export const turnOf = (n) => yaw(n);
