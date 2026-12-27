// Paint and mud that sticks to things. Many things share one material, so a thing that gets dirty takes a copy of
// its own, with the same shader and two more numbers: the colour, and the line below which it is dirty.
import * as THREE from 'three';

const n = new THREE.Vector3();

function dress(B) {
  const skin = (B.skin = { colour: { value: new THREE.Vector4(0, 0, 0, 0) }, line: { value: new THREE.Vector4() } }), copies = new Map();
  const own = (m) => {
    if (!m.userData.flood) return m;
    if (!copies.has(m)) {
      const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey;
      c.shadowSide = m.shadowSide; c.userData.coat = skin; copies.set(m, c);
    }
    return copies.get(m);
  };
  B.mesh.traverse((o) => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material); });
}

export function coatThings(bodies) {
  for (const B of bodies) {
    if (!B.coat && !B.skin) continue;
    if (!B.skin) { if (B.coat.a[3] === 0) continue; dress(B); }
    const { colour, line } = B.skin, C = B.coat; if (!C?.n) { colour.value.set(0, 0, 0, 0); continue; }
    const [r, g, b, a] = C.a; colour.value.set(r * r, g * g, b * b, a);
    n.copy(C.n).applyQuaternion(B.quat); line.value.set(n.x, n.y, n.z, C.d + n.dot(B.pos));
  }
}
