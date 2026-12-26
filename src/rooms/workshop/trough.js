// Coopered oak timber-soaking trough with iron bands and brass workshop tap, plus the burst west pipe.
import * as THREE from 'three';
import { bowl, loft, ringPoint } from '../../basins.js';
import { merge, random } from '../../shapes.js';
import { carpenter } from '../../timber.js';
import { rod, swept, upright } from '../../lean.js';
import { LEAK, TROUGH } from './layout.js';

export function addTrough(scene, K, mats) {
  const B = TROUGH, y = B.rim, end = Math.min(...B.half) - 0.012;
  const { std } = K, { copper, brass, steel, dark } = K.mats;
  const { iron, darkOak } = mats;
  const { beam } = carpenter(random(14209));

  // Inner soaked oak and outer coopered stave shell (shell: true so spilling water darkens the outside).
  const outer = std({ map: darkOak.map, normalMap: darkOak.normalMap, roughnessMap: darkOak.roughnessMap, roughness: 1, color: 0xa6774b }, { porous: 0.55, shell: true });
  const lip = std({ map: darkOak.map, normalMap: darkOak.normalMap, roughnessMap: darkOak.roughnessMap, roughness: 1, color: 0xab7e53 }, { porous: 0.45 });
  const inner = std({ map: darkOak.map, normalMap: darkOak.normalMap, roughnessMap: darkOak.roughnessMap, roughness: 1, color: 0x62452b }, { porous: 0.65 });

  const inside = Array.from({ length: 20 }, (_, i) => {
    const o = B.wall + B.slope * (1 - Math.cos(((i + 1) / 20) * (Math.PI / 2)));
    return [o, bowl(B, o)];
  });
  const out = [[end, 0.3], [0.05, 0.3], [0.032, 0.32], [0.022, 0.38], [0.008, y - 0.03]];
  const rim = [[0.002, y - 0.015], [0, y - 0.004], [0.012, y], [B.wall * 0.85, y], [B.wall * 0.96, y - 0.004]];
  const [skin, top, bowlMesh] = loft(B, [...out, ...rim, ...inside, [end, B.floor]], [out.length - 1, out.length + rim.length - 1], 112);
  for (const [g, m] of [[skin, outer], [top, lip], [bowlMesh, inner]]) merge([g], m, scene);

  // Forged iron barrel hoops around the oak staves.
  const hoops = [];
  for (const hy of [0.44, 0.7]) {
    const pts = Array.from({ length: 65 }, (_, i) => {
      const [px, pz] = ringPoint(B, -0.004, (i / 64) * Math.PI * 2);
      return new THREE.Vector3(px, hy, pz);
    });
    const curve = new THREE.CatmullRomCurve3(pts, true);
    hoops.push(new THREE.TubeGeometry(curve, 96, 0.011, 8, true));
  }
  merge(hoops, iron, scene);

  // Sturdy oak trestle stand under the trough so floodwater passes cleanly underneath.
  const [cx, cz] = B.at, stand = [];
  for (const sx of [-0.56, 0.56]) {
    const x = cx + sx;
    for (const sz of [-0.26, 0.26]) stand.push(beam(x - 0.045, x + 0.045, 0, 0.33, cz + sz - 0.045, cz + sz + 0.045, 1.3));
    stand.push(beam(x - 0.04, x + 0.04, 0.14, 0.21, cz - 0.26, cz + 0.26, 1.3));
  }
  stand.push(beam(cx - 0.56, cx + 0.56, 0.15, 0.22, cz - 0.04, cz + 0.04, 1.3));
  merge(stand, darkOak, scene);

  // Wall-mounted copper supply riser and gooseneck brass tap on the north wall (z = -3).
  const zWall = -3;
  const pipeG = [
    rod(0.018, [cx, 0, zWall + 0.05], [cx, 1.12, zWall + 0.05], 18),
    rod(0.018, [cx, 1.12, zWall + 0.05], [cx, 1.12, zWall + 0.24], 18),
  ];
  const brassG = [
    upright(0.036, 0.025, cx, 1.12, zWall + 0.015, 20),
    new THREE.SphereGeometry(0.028, 16, 12).translate(cx, 1.12, zWall + 0.05),
    new THREE.SphereGeometry(0.026, 16, 12).translate(cx, 1.12, zWall + 0.16),
    swept([
      [cx, 1.12, zWall + 0.22, 0.015],
      [cx, 1.14, zWall + 0.32, 0.014],
      [cx, 1.12, zWall + 0.38, 0.013],
      [cx, 1.05, zWall + 0.38, 0.014],
    ], 16, 14),
  ];
  merge(pipeG, copper, scene);
  merge(brassG, brass, scene);
  merge([rod(0.01, [cx, 0.5, zWall], [cx, 0.5, zWall + 0.05], 10)], steel, scene);
  merge([upright(0.011, 0.012, cx, 1.048, zWall + 0.38, 14)], dark, scene);

  // Turning brass cross-handle for the trough tap.
  const handle = new THREE.Group();
  handle.position.set(cx, 1.175, zWall + 0.16);
  scene.add(handle);
  const hg = [new THREE.CylinderGeometry(0.012, 0.012, 0.04, 16)];
  for (const a of [0, Math.PI / 2]) hg.push(new THREE.CylinderGeometry(0.007, 0.007, 0.11, 12).rotateZ(Math.PI / 2).rotateY(a));
  for (let i = 0; i < 4; i++) hg.push(new THREE.SphereGeometry(0.011, 12, 10).translate(Math.cos(i * 1.5708) * 0.055, 0, Math.sin(i * 1.5708) * 0.055));
  merge(hg, brass, handle);
  return handle;
}

// Burst overhead shop water main on the west wall. Returns its stopcock wheel.
export function addLeak(scene, K, high) {
  const { x, z, burst, valve } = LEAK, { copper, brass, steel, dark } = K.mats;
  const pipe = [
    rod(0.032, [x, 0, z], [x, high - 0.16, z], 24),
    rod(0.026, [x, high - 0.18, -2.95], [x, high - 0.18, 2.95], 20),
  ];
  const fittings = [
    new THREE.SphereGeometry(0.046, 16, 12).translate(x, high - 0.18, z),
    ...[0.06, valve - 0.09, valve + 0.09, burst - 0.08, burst + 0.08].map((y) => upright(0.042, 0.045, x, y, z, 24)),
  ];
  const clips = [0.55, 1.7, 2.85].flatMap((y) => [
    rod(0.011, [-4, y, z], [x, y, z], 10),
    upright(0.038, 0.022, x, y, z, 22),
  ]);
  merge(pipe, copper, scene);
  merge(fittings, brass, scene);
  merge(clips, steel, scene);
  merge([swept([
    [x + 0.026, burst - 0.05, z, 0.001],
    [x + 0.03, burst, z, 0.013],
    [x + 0.026, burst + 0.05, z, 0.001],
  ], 12, 10)], dark, scene);
  return K.addWheel(x + 0.11, valve, z);
}
