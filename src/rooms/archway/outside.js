// The fire wall in the west, the poplar in its corner, and the town behind the wall.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { random } from '../../shapes.js';
import { picture } from '../../toys.js';
import { DOOR } from '../../config.js';
import { liftSky } from './facades.js';
import { FIREWALL, TREE, YARD } from './layout.js';

export async function addFirewall(scene, K, { brick, stone, iron }) {
  const { box } = K, { x0, z0, z1 } = YARD, h = FIREWALL;
  box(x0 - 0.38, x0, 0.5, h, z0 - 0.24, z1 + 0.24, brick, 0.55);
  box(x0 - 0.38, x0, 0, 0.5, z0 - 0.24, z1 + 0.24, stone, 0.5);
  box(x0 - 0.46, x0 + 0.08, h, h + 0.07, z0 - 0.24, z1 + 0.24, stone, 0.5);
  // iron pins with wire on the coping
  const pins = [];
  for (let z = z0 + 0.1; z < z1; z += 1.18) pins.push(new THREE.CylinderGeometry(0.012, 0.014, 0.5, 8).rotateZ(-0.3).translate(x0 - 0.1, h + 0.3, z));
  for (const [u, y] of [[-0.12, 0.24], [-0.06, 0.4], [-0.02, 0.52]]) {
    pins.push(new THREE.CylinderGeometry(0.004, 0.004, z1 - z0, 5).rotateX(Math.PI / 2).translate(x0 + u, h + y, 0));
  }
  const m = new THREE.Mesh(mergeGeometries(pins), iron); m.castShadow = true; scene.add(m);
}

// Bark in one mesh, leaves in another: small bent cards round the ends of the twigs.
export async function addTree(scene, K) {
  const rnd = random(77), wood = [], tips = [], UP = new THREE.Vector3(0, 1, 0);
  const grow = (from, dir, len, r, depth) => {
    const parts = depth > 2 ? 3 : 2; let p = from.clone(), d = dir.clone();
    for (let i = 0; i < parts; i++) {
      const l = len / parts, a = r * (1 - (i / parts) * 0.35), b = r * (1 - ((i + 1) / parts) * 0.35), to = p.clone().addScaledVector(d, l);
      const g = new THREE.CylinderGeometry(b, a, l * 1.03, depth > 2 ? 14 : depth > 1 ? 8 : 5, 1, true), q = new THREE.Quaternion().setFromUnitVectors(UP, d), uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * Math.max(1, Math.round(a * 12)), (uv.getY(k) + i) * l * 0.7);
      wood.push(g.applyQuaternion(q).translate((p.x + to.x) / 2, (p.y + to.y) / 2, (p.z + to.z) / 2));
      if (depth < 2) tips.push(to.clone());
      p = to; d.add(new THREE.Vector3(rnd(-0.12, 0.12), rnd(0, 0.12), rnd(-0.12, 0.12))).normalize();
      if (depth) for (let n = depth > 2 ? 2 : 2; n--;) {
        const t = rnd(0, 6.283), out = rnd(0.6, 1.15), e = new THREE.Vector3(Math.cos(t) * out, 0.8, Math.sin(t) * out).add(d.clone().multiplyScalar(0.4)).normalize();
        grow(p, e, len * rnd(0.5, 0.68), b * 0.55, depth - 1);
      }
    }
  };
  // The trunk is straight up to where the first branches leave it, above the water.
  const { x, z, r } = TREE, foot = [[r * 1.02, 3.4], [r * 1.0, 1.2], [r * 1.06, 0.4], [r * 1.3, 0.06], [r * 1.5, 0]];
  const stem = stretchV(new THREE.LatheGeometry(foot.reverse().map((p) => new THREE.Vector2(...p)), 20)).translate(x, 0, z);
  grow(new THREE.Vector3(x, 3.36, z), new THREE.Vector3(0.06, 1, 0.08).normalize(), 4.4, r * 1.0, 4);
  const bark = await K.surf('rough_wood', { color: 0x8d8778 }, { porous: 0.5 });
  // What is above the yard's ground floor never gets wet, and takes the sun without the water's help.
  const { map, normalMap, roughnessMap } = bark, look = { map, normalMap, roughnessMap, color: 0x8d8778 };
  const dry = liftSky(new THREE.MeshStandardMaterial(look));
  for (const [g, mat] of [[stem, bark], [mergeGeometries(wood.map((o) => o.toNonIndexed())), dry]]) {
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; scene.add(m);
  }

  const card = new THREE.PlaneGeometry(0.46, 0.46), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const each = K.LITE ? 2 : 4, leaves = new THREE.InstancedMesh(card, leafMaterial(), tips.length * each), c = new THREE.Color();
  tips.forEach((p, i) => {
    for (let k = 0; k < each; k++) {
      q.setFromEuler(e.set(rnd(-1.2, 1.2), rnd(0, 6.28), rnd(-1, 1))); const s = rnd(0.7, 1.3);
      m4.compose(new THREE.Vector3(p.x + rnd(-0.28, 0.28), p.y + rnd(-0.25, 0.25), p.z + rnd(-0.28, 0.28)), q, new THREE.Vector3(s, s, s));
      leaves.setMatrixAt(i * each + k, m4); leaves.setColorAt(i * each + k, c.setHSL(rnd(0.17, 0.26), rnd(0.35, 0.55), rnd(0.42, 0.6)));
    }
  });
  leaves.castShadow = true; leaves.receiveShadow = true; scene.add(leaves);
}
const stretchV = (g) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 2.4); return g; };

// A handful of leaves on one card. They hang high above the water, so they need not know about it.
function leafMaterial() {
  const rnd = random(5), map = picture(256, 256, (g) => {
    for (let i = 0; i < 16; i++) {
      g.save(); g.translate(rnd(45, 211), rnd(45, 211)); g.rotate(rnd(0, 6.28)); const s = rnd(20, 32), v = Math.round(rnd(150, 235));
      g.fillStyle = `rgb(${v},${v},${Math.round(v * 0.8)})`;
      g.beginPath(); g.moveTo(0, -s); g.bezierCurveTo(s * 0.95, -s * 0.2, s * 0.7, s * 0.75, 0, s * 0.8); g.bezierCurveTo(-s * 0.7, s * 0.75, -s * 0.95, -s * 0.2, 0, -s); g.fill();
      g.strokeStyle = 'rgba(60,70,20,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -s); g.lineTo(0, s); g.stroke(); g.restore();
    }
  });
  return liftSky(new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75 }));
}

// The house behind the fire wall, a few roofs, and the street outside the gate, which is seen for a moment only.
export function addBeyond(scene, K) {
  const windows = (w, h, base, rows, cols, seed) => {
    const rnd = random(seed);
    return picture(w, h, (g) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,250,235' : '50,42,36'},.035)`; g.fillRect(rnd(0, w), rnd(0, h), rnd(10, 120), rnd(20, 200)); }
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const cw = w / cols, ch = h / rows, x = c * cw + cw * 0.3, y = r * ch + ch * 0.22, a = cw * 0.4, b = ch * 0.54;
        g.fillStyle = 'rgba(255,248,230,.55)'; g.fillRect(x - 6, y - 6, a + 12, b + 14);
        const s = g.createLinearGradient(x, y, x + a, y + b); s.addColorStop(0, '#5a6b78'); s.addColorStop(1, '#222a30'); g.fillStyle = s; g.fillRect(x, y, a, b);
        g.fillStyle = '#d8d0c0'; g.fillRect(x + a / 2 - 2, y, 4, b); g.fillRect(x, y + b * 0.3, a, 4);
      }
    });
  };
  const plain = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, ...o });
  const house = (x, z, wide, high, deep, map, roof) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(deep, high, wide), plain({ map })); m.position.set(x - deep / 2, high / 2, z); scene.add(m);
    const s = new THREE.Shape([[-deep / 2 - 0.4, 0], [deep / 2 + 0.4, 0], [0, 2.4]].map((p) => new THREE.Vector2(...p)));
    const g = new THREE.ExtrudeGeometry(s, { depth: wide + 0.6, bevelEnabled: false }), r = new THREE.Mesh(g, plain({ color: roof, metalness: 0.2, roughness: 0.6 }));
    r.position.set(x - deep / 2, high, z - wide / 2 - 0.3); scene.add(r);
  };
  house(-19, -6, 17, 11.5, 9, windows(1024, 768, '#b9a07a', 4, 7, 11), 0x5c4038);
  house(-23, 11, 15, 14, 9, windows(1024, 768, '#a8968c', 5, 6, 23), 0x49504e);
  // the street
  const d = DOOR, T = 0.24, dim = K.std({ color: 0x6b655b, roughness: 0.9 });
  for (const s of [-1, 1]) K.box(d.x + 0.12, d.end + T, 0, 4, s > 0 ? d.z1 : d.z0 - T, s > 0 ? d.z1 + T : d.z0, dim);
  K.box(d.x + 0.12, d.end + T, d.y1, d.y1 + T, d.z0, d.z1, dim);
  const view = new THREE.Mesh(new THREE.PlaneGeometry(d.z1 - d.z0, d.y1), new THREE.MeshBasicMaterial({ map: windows(512, 512, '#8f8577', 2, 3, 41), color: 0x8a8f94 }));
  view.rotation.y = -Math.PI / 2; view.position.set(d.end, d.y1 / 2, 0); scene.add(view);
}
