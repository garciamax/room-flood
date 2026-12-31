// Shows the taps the player puts up, and the see-through one that says where the next would go. See spigots.js.
// Nothing is made before the first tap or before the tool is picked: until then the room is as it always was.
import * as THREE from 'three';
import { SPIGOT } from './spigot-params.js';
import { makeSpigot, makeGhost } from './spigot-model.js';
import { LITE } from './device.js';

const TAP = 5;                                    // the tool
const OWN = 1;                                    // a layer only the player's eye sees: no mirror and no water shows it
const NEAR = 0.25;                                // so far may what one sees be from what things bump into
const BUNCH = 32;                                 // triangles that share a box

const p = new THREE.Vector3(), d = new THREE.Vector3(), M = new THREE.Matrix4();
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Vector3();
const N3 = new THREE.Matrix3();

// --- where a line meets what is drawn
// THREE.Raycaster tries every triangle of a mesh, and a whole street front can be one mesh. So neighbours in the list
// of triangles share a box, made when a line first comes near, and only those in the boxes it crosses are tried.
const bunches = new WeakMap();
function boxesOf(g) {
  if (bunches.has(g)) return bunches.get(g);
  const pos = g.attributes.position, { index } = g, n = Math.floor((index ?? pos).count / 3);
  const box = new Float32Array(Math.ceil(n / BUNCH) * 6);
  for (let i = 0; i < box.length; i += 6) { box.fill(Infinity, i, i + 3); box.fill(-Infinity, i + 3, i + 6); }
  for (let t = 0; t < n * 3; t++) {
    const v = index ? index.getX(t) : t, o = Math.floor(t / 3 / BUNCH) * 6;
    for (let k = 0; k < 3; k++) {
      const x = pos.getComponent(v, k);
      if (x < box[o + k]) box[o + k] = x;
      if (x > box[o + 3 + k]) box[o + 3 + k] = x;
    }
  }
  const made = { box, n }; bunches.set(g, made); return made;
}

// Does the line o + d * t go through the box at i, for a t from lo to hi?
function crosses(box, i, o, d, lo, hi) {
  for (let k = 0; k < 3; k++) {
    const x = o.getComponent(k), v = d.getComponent(k), l = box[i + k] - 1e-5, h = box[i + 3 + k] + 1e-5;
    if (Math.abs(v) < 1e-12) { if (x < l || x > h) return false; continue; }
    const s = (l - x) / v, e = (h - x) / v;
    lo = Math.max(lo, Math.min(s, e)); hi = Math.min(hi, Math.max(s, e)); if (lo > hi) return false;
  }
  return true;
}

// The first triangle between lo and hi, or null. n: the way it faces, in the frame of the mesh.
function meet(g, side, o, d, lo, hi) {
  const { box, n } = boxesOf(g), pos = g.attributes.position, { index } = g; let best = null;
  for (let i = 0; i < box.length; i += 6) {
    if (!crosses(box, i, o, d, lo, hi)) continue;
    const from = (i / 6) * BUNCH, to = Math.min(n, from + BUNCH);
    for (let t = from * 3; t < to * 3; t += 3) {
      const [u, v, w] = index ? [index.getX(t), index.getX(t + 1), index.getX(t + 2)] : [t, t + 1, t + 2];
      a.fromBufferAttribute(pos, u);
      b.fromBufferAttribute(pos, v).sub(a); c.fromBufferAttribute(pos, w).sub(a);
      const det = b.dot(q.crossVectors(d, c));     // above 0: seen from the front
      if (!det || (side === THREE.FrontSide && det < 0) || (side === THREE.BackSide && det > 0)) continue;
      a.subVectors(o, a); const r = a.dot(q) / det; if (r < 0 || r > 1) continue;
      a.cross(b); const s = d.dot(a) / det; if (s < 0 || r + s > 1) continue;
      const far = c.dot(a) / det; if (far < lo || far > hi) continue;
      hi = far; best = { t: far, n: (best?.n ?? new THREE.Vector3()).crossVectors(b, c) };
    }
  }
  return best;
}

// Glass, leaves and letters stuck on a wall are no hold for a tap.
const solid = (m) => !(m.transmission > 0) && !m.alphaTest && !(m.transparent && m.opacity < 0.5);
const first = (m) => (Array.isArray(m) ? m[0] : m);

export class SpigotView {
  // room: what its build() returns. The door leaf and the wheel turn, so nothing can sit on them.
  constructor(scene, camera, spigots, room = {}, renderer = null) {
    Object.assign(this, { scene, camera, spigots, renderer, skip: new Set([camera, room.door, room.valve]) });
    this.shown = new Map(); this.ghost = null; this.walls = null; this.things = new WeakMap();
  }

  // --- the meshes
  step(tool) {
    const { shown, spigots } = this, { list, aim } = spigots;
    for (const [t, m] of shown) if (!list.includes(t)) { m.group.removeFromParent(); shown.delete(t); }
    for (const t of list) {
      if (!shown.has(t)) { const m = makeSpigot(LITE); shown.set(t, m); this.scene.add(m.group); }
      const { group, set, stand } = shown.get(t); stand(t.pipe, SPIGOT.scale); group.position.copy(t.pos); group.quaternion.copy(t.quat);
      group.scale.setScalar(SPIGOT.scale); set(t.open, SPIGOT.turns);
    }
    if (tool !== TAP && !this.ghost) return;
    this.ghost ??= this.haunt(); const { group, set, stand } = this.ghost;
    group.visible = tool === TAP && !!aim; if (!group.visible) return;
    stand(aim.pipe, SPIGOT.scale); group.position.copy(aim.pos); group.quaternion.copy(aim.quat); group.scale.setScalar(SPIGOT.scale); set(aim.ok);
  }

  haunt() {
    const g = makeGhost(LITE); this.camera.layers.enable(OWN);
    g.group.traverse((o) => { o.layers.set(OWN); o.castShadow = false; o.receiveShadow = true; });
    this.scene.add(g.group);
    // The first tap would hold up the picture for some frames until its shaders are ready. So make them now.
    this.renderer?.compileAsync(makeSpigot(LITE).group, this.camera, this.scene); return g;
  }

  // --- the surface one sees, near where the line met the shape things bump into. false: there is none
  refine(origin, dir, hit) {
    const B = hit.body?.mesh; let best = null, on = null;
    const lo = Math.max(0, hit.t - NEAR); let hi = hit.t + NEAR;
    if (B) B.updateWorldMatrix(true, true);
    for (const o of B ? this.partsOf(B) : (this.walls ??= this.fixed())) {
      const { mesh, was } = o, m = first(mesh.material); if (!solid(m)) continue;
      if (was && !was.equals(mesh.matrixWorld)) continue;     // it has turned since: a handle, a bell, a grille
      const g = mesh.geometry, I = o.inv ?? M.copy(mesh.matrixWorld).invert();
      p.copy(origin).applyMatrix4(I); d.copy(dir).applyMatrix3(N3.setFromMatrix4(I));   // t stays in metres
      if (!crosses(o.box, 0, p, d, lo, hi) || !this.seen(mesh)) continue;
      const f = meet(g, m.side, p, d, lo, hi); if (f) { best = f; hi = f.t; on = mesh; }
    }
    if (!best) return false;
    const normal = best.n.applyNormalMatrix(N3.getNormalMatrix(on.matrixWorld));
    if (normal.dot(dir) > 0) normal.negate();
    return { point: new THREE.Vector3().copy(dir).multiplyScalar(best.t).add(origin), normal };
  }

  seen(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }

  // The meshes of a thing, or of the room without its things, each with a box round all of it.
  meshes(root, still) {
    const out = [], visit = (o) => {
      if (this.skip.has(o) || (o !== root && o.userData.body) || o.layers.mask !== 1 || o.name === 'shapes') return;
      if (still && [...this.shown.values()].some((m) => m.group === o)) return;
      if (o.isMesh && !o.isInstancedMesh && o.geometry.attributes.position) {
        const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox();
        const { min, max } = g.boundingBox, part = { mesh: o, box: [...min.toArray(), ...max.toArray()] };
        if (still) { part.was = o.matrixWorld.clone(); part.inv = part.was.clone().invert(); }
        out.push(part);
      }
      for (const child of o.children) visit(child);
    };
    visit(root); return out;
  }

  fixed() { this.scene.updateMatrixWorld(); return this.meshes(this.scene, true); }

  partsOf(mesh) {
    if (!this.things.has(mesh)) this.things.set(mesh, this.meshes(mesh, false));
    return this.things.get(mesh);
  }
}
