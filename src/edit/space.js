// Where there is room for a thing: what a line meets, what a thing touches, and how far it falls. It asks the shapes
// of the physics engine one by one. The engine's own search only knows places from its last step, and here it stands.
import * as THREE from 'three';

const DOWN = { x: 0, y: -1, z: 0 }, STILL = { x: 0, y: 0, z: 0 };
const INSIDE = 0.01;                              // this deep in something else counts as being inside of it
const TALL = 1.6;                                 // what is as high as this is a wall, lower it is furniture

export function makeSpace(phys) {
  const { world, R } = phys, solid = (c) => c.collisionGroups() !== 0;
  const fixed = []; world.forEachCollider((c) => { if (!c.parent()) fixed.push(c); });
  const shapes = (B) => Array.from({ length: B.rb.numColliders() }, (_, i) => B.rb.collider(i)).filter(solid);
  const near = (B, skip, all) => phys.bodies.filter((b) => b !== B && b !== skip && (all || b.pos.distanceTo(B.pos) < b.rad + B.rad));

  // The first thing a line meets: { t, normal, body }. list: which fixed shapes count.
  const ray = (o, d, { except = null, things = true, list = fixed } = {}) => {
    const r = new R.Ray(o, d); let best = null;
    const ask = (c, body) => {
      const h = c.castRayAndGetNormal(r, best?.t ?? 50, true); if (!h || h.timeOfImpact <= 0) return;
      best = { t: h.timeOfImpact, normal: new THREE.Vector3().copy(h.normal), body };
    };
    for (const c of list) ask(c, null);
    if (things) for (const b of phys.bodies) if (b !== except) for (const c of shapes(b)) ask(c, b);
    if (best) best.point = new THREE.Vector3().copy(d).multiplyScalar(best.t).add(o);
    return best;
  };
  const walls = fixed.filter((c) => { const e = c.shape.halfExtents; return !e || e.y * 2 >= TALL; });

  const put = (B, pos) => {
    B.rb.setTranslation({ x: pos.x, y: pos.y, z: pos.z }, false); world.propagateModifiedBodyPositionsToColliders(); phys.sync(B);
  };
  const deep = (c, o) => { const k = c.contactCollider(o, 0); return k ? -k.distance : 0; };
  // What a thing is inside of: a body, true for a part of the room, or null.
  const inside = (B, limit = INSIDE) => {
    const mine = shapes(B);
    for (const c of fixed) if (mine.some((m) => deep(m, c) > limit)) return true;
    for (const b of near(B)) { const other = shapes(b); if (mine.some((m) => other.some((o) => deep(m, o) > limit))) return b; }
    return null;
  };
  // Lifts a thing out of what it is in, then lets it down onto what is below. false: it finds no place.
  const drop = (B) => {
    const from = B.pos.clone(), at = from.clone(), mine = shapes(B);
    for (let i = 0; inside(B, 0.0005); i++) {
      if (i > 60) { put(B, from); return false; }
      at.y += 0.04; put(B, at);
    }
    let fall = 20;
    const others = [...fixed, ...near(B, null, true).filter((b) => Math.hypot(b.pos.x - at.x, b.pos.z - at.z) < b.rad + B.rad).flatMap(shapes)];
    for (const m of mine) for (const o of others) {
      const h = m.castCollider(DOWN, o, STILL, 0, fall, true); if (h) fall = Math.min(fall, h.time_of_impact);
    }
    if (fall >= 20) { put(B, from); return false; }
    at.y -= fall - 0.001; put(B, at); return true;
  };
  return { fixed, walls, ray, put, inside, drop };
}
