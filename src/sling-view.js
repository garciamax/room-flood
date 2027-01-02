// Draws the ropes of slings.js: straight while they pull, and in a bow as soon as they hang slack.
import * as THREE from 'three';

const ROWS = 12, AROUND = 8, THICK = 0.011;
const d = new THREE.Vector3(), down = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3();
const p = new THREE.Vector3(), n = new THREE.Vector3(), way = new THREE.Vector3();

function bend(mesh, { hook, tie, long }) {
  d.subVectors(tie, hook); const far = d.length() || 1e-3, { position, normal } = mesh.geometry.attributes;
  down.set(0, -1, 0).addScaledVector(d, d.y / (far * far));       // as far down as is possible across the rope
  if (down.lengthSq() < 1e-4) down.set(0, 0, 1); down.normalize();
  const sag = Math.sqrt(Math.max(0, long - far) * far * 0.375);
  for (let i = 0; i <= ROWS; i++) {
    const t = i / ROWS, bow = 4 * sag * t * (1 - t);
    p.copy(hook).addScaledVector(d, t).addScaledVector(down, bow);
    way.copy(d).addScaledVector(down, 4 * sag * (1 - 2 * t)).normalize();
    u.crossVectors(way, down).normalize(); w.crossVectors(u, way);
    for (let k = 0; k <= AROUND; k++) {
      const a = (k / AROUND) * Math.PI * 2, j = i * (AROUND + 1) + k;
      n.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a));
      normal.setXYZ(j, n.x, n.y, n.z); position.setXYZ(j, p.x + n.x * THICK, p.y + n.y * THICK, p.z + n.z * THICK);
    }
  }
  position.needsUpdate = normal.needsUpdate = true;
}

// Returns what a room's build() gives back as `slings`. It is called with the list after every step.
export function slingView(scene, mat) {
  const made = [], were = [];
  return (list) => list.flatMap((s) => s.ropes).forEach((r, i) => {
    if (!made[i]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, AROUND, ROWS), mat);
      m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
      made[i] = m; were[i] = new THREE.Vector3(1e9, 0, 0);
    }
    if (were[i].distanceToSquared(r.tie) < 1e-10) return;
    were[i].copy(r.tie); bend(made[i], r);
  });
}
