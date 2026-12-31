// Where the water comes from: a street main that blows the lid off a manhole, a torn downpipe, and a weather
// dial that makes it rain.
import * as THREE from 'three';
import { picture } from '../../toys.js';
import { DOWNPIPE, HOLE, HYDRANT, WEATHER, YARD } from './layout.js';

export async function addWaterWorks(scene, K, { iron, rust }) {
  const { box, cyl } = K, { dark, brass } = K.mats, add = (g, mat, x, y, z) => {
    const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m;
  };
  // --- the open manhole: a frame round a black shaft, and its lid beside it
  const { x, z, r } = HOLE, hole = add(new THREE.CircleGeometry(r, 40), dark, x, 0.004, z); hole.rotation.x = -Math.PI / 2;
  const rim = [[r, 0], [r, 0.012], [r + 0.02, 0.016], [r + 0.08, 0.012], [r + 0.09, 0]].map((p) => new THREE.Vector2(...p));
  add(new THREE.LatheGeometry(rim.reverse(), 48), iron, x, 0.001, z);
  await K.load(['water_manhole_cover']);
  const lid = K.put('water_manhole_cover', 0, 0, 0), b = new THREE.Box3().setFromObject(lid), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
  const k = (r * 2 + 0.08) / Math.max(s.x, s.z), g = new THREE.Group(); lid.position.sub(c); g.add(lid); g.scale.setScalar(k);
  g.position.set(x + 0.72, (s.y * k) / 2 + 0.004, z + 0.34); g.rotation.y = 0.5; scene.add(g);

  // --- the wheel of the main, on a riser at the north wall
  const [hx, hy, hz] = HYDRANT, n = YARD.z0;
  cyl(0.05, hy, rust, hx, hy / 2, n + 0.07); cyl(0.075, 0.03, iron, hx, 0.02, n + 0.08); cyl(0.07, 0.14, iron, hx, hy, n + 0.07);
  const valve = K.addWheel(hx, hy, hz); valve.rotation.y = 0;

  // --- the torn end of the downpipe, with a rod to clear it. The pipe above it belongs to the wall
  const D = DOWNPIPE, wall = YARD.z1, elbow = new THREE.CatmullRomCurve3([[0, 0.5, 0], [0, 0.2, 0], [0.04, 0.05, -0.05], [0.12, 0, -0.2]].map((p) => new THREE.Vector3(...p)));
  const zinc = K.std({ color: 0x8b9294, roughness: 0.5, metalness: 0.7, side: THREE.DoubleSide }, { porous: 0.05 });
  add(new THREE.TubeGeometry(elbow, 24, 0.06, 20), zinc, D.x, D.y, D.z);
  for (const y of [0.62, 0.3]) cyl(0.067, 0.03, iron, D.x, D.y + y, D.z);
  cyl(0.06, 1.0, zinc, D.x, 0.72, D.z); cyl(0.067, 0.03, iron, D.x, 1.18, D.z);
  const [cx, cy, cz] = D.clean, rod = K.addWheel(cx, cy, cz - 0.02); rod.rotation.y = Math.PI; rod.scale.setScalar(0.8);
  box(cx - 0.1, cx + 0.1, cy - 0.1, cy + 0.1, wall - 0.06, wall, iron);

  // --- the weather dial
  const [wx, wy, wz] = WEATHER, face = picture(256, 256, (q) => {
    q.fillStyle = '#efe6cf'; q.fillRect(0, 0, 256, 256); q.translate(128, 128); q.strokeStyle = q.fillStyle = '#2a2420'; q.lineWidth = 3;
    for (let i = 0; i <= 20; i++) { const a = -2.3 + (i / 20) * 4.6, l = i % 5 ? 98 : 88; q.beginPath(); q.moveTo(Math.sin(a) * l, -Math.cos(a) * l); q.lineTo(Math.sin(a) * 108, -Math.cos(a) * 108); q.stroke(); }
    q.font = 'bold 21px Georgia, serif'; q.textAlign = 'center'; q.fillText('RAIN', -46, -30); q.fillText('FAIR', 48, -30); q.font = '15px Georgia, serif'; q.fillText('CHANGE', 0, -66);
  });
  const body = cyl(0.15, 0.05, brass, wx, wy, n + 0.025, Math.PI / 2); body.name = 'weather dial';
  const plate = add(new THREE.CircleGeometry(0.133, 40), K.std({ map: face, roughness: 0.4 }, { porous: 0 }), wx, wy, n + 0.052);
  plate.castShadow = false;
  const needle = new THREE.Group(); needle.position.set(wx, wy, wz + 0.02); scene.add(needle);
  box(-0.004, 0.004, -0.03, 0.1, 0, 0.004, dark, 1, needle); cyl(0.01, 0.012, brass, 0, 0, 0.004, Math.PI / 2, 0, needle);
  needle.position.z = n + 0.056;
  const turn = (id, open) => {
    if (id === 'rain') needle.rotation.z = -0.7 + open * 1.5;
    if (id === 'downpipe') rod.rotation.z = open * 4;
  };
  turn('rain', 0);
  return { valve, turn };
}
