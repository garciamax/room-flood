// What turns with the bell, and the rope that turns it.
import * as THREE from 'three';
import { merge, random } from '../../shapes.js';
import { carpenter } from '../../timber.js';
import { rod } from '../../toys.js';
import { ARM, AXLE, SIDE, WHEEL } from './layout.js';

const END = 0.75, GRIP = [1.25, 1.95];             // the end of the rope, and the woollen part one holds

// Headstock and wheel, added to the bell itself. Heights count from the middle of the bell.
export function dressBell(mesh, { oak, iron }) {
  const { beam } = carpenter(random(5151)), wood = [], metal = [], y = ARM;
  wood.push(beam(-0.1, 0.1, 0.5, 0.86, -0.66, 0.66), beam(-0.075, 0.075, 0.86, 0.98, -0.34, 0.34));
  for (const z of [-0.09, 0.09]) for (const s of [-1, 1]) {   // straps from the loops over the beam
    metal.push(new THREE.BoxGeometry(0.014, 0.62, 0.04).translate(s * 0.108, 0.68, z));
    metal.push(new THREE.BoxGeometry(0.23, 0.014, 0.04).translate(0, 0.99, z));
  }
  for (const s of [-1, 1]) metal.push(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 16).rotateX(Math.PI / 2).translate(0, y, s * 0.77));
  // a wheel of wood with a groove for the rope
  for (const [r, t, z] of [[WHEEL - 0.02, 0.016, -0.022], [WHEEL - 0.035, 0.02, 0], [WHEEL - 0.02, 0.016, 0.022]]) wood.push(new THREE.TorusGeometry(r, t, 8, 72).translate(0, y, SIDE + z));
  for (let i = 0; i < 6; i++) wood.push(beam(-0.022, 0.022, 0.02, WHEEL - 0.03, -0.016, 0.016).rotateZ((i * Math.PI) / 3 + 0.26).translate(0, y, SIDE));
  merge(wood, oak, mesh); merge(metal, iron, mesh);
}

export function addRope(scene, K, { iron }) {
  const hemp = K.std({ color: 0x86714c, roughness: 0.95 }, { porous: 0.5 });
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 10).translate(0, -0.5, 0), hemp);
  line.position.set(WHEEL, AXLE, SIDE); line.castShadow = line.receiveShadow = true; scene.add(line);
  const end = new THREE.Group(); end.position.set(WHEEL, 0, SIDE); scene.add(end);
  const [a, b] = GRIP, n = 7, wool = [0xa3271f, 0xe9e2d0, 0x2c4a7c].map((color) => [K.std({ color, roughness: 1 }, { porous: 0.6 })]);
  for (let i = 0; i < n; i++) {
    const r = 0.028 - 0.008 * Math.abs(i / (n - 1) - 0.5) * 2, l = (b - a) / n;
    wool[i % 3].push(new THREE.CylinderGeometry(r, r, l, 16).translate(0, a + (i + 0.5) * l, 0));
  }
  for (const [mat, ...list] of wool) merge(list, mat, end);
  merge([new THREE.SphereGeometry(0.03, 14, 10).scale(1, 1.3, 1).translate(0, END, 0)], hemp, end);
  // the bearings on the frame
  merge([-1, 1].flatMap((s) => [new THREE.BoxGeometry(0.2, 0.08, 0.12).translate(0, AXLE - 0.03, s * 0.8), rod(0.012, [-0.075, AXLE - 0.06, s * 0.8], [-0.075, AXLE + 0.05, s * 0.8], 8), rod(0.012, [0.075, AXLE - 0.06, s * 0.8], [0.075, AXLE + 0.05, s * 0.8], 8)]), iron, scene);
  const ring = (angle) => { const up = WHEEL * angle; end.position.y = up; line.scale.y = AXLE - END - up; };
  ring(0); return ring;
}
