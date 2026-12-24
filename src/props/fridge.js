// A sealed box: it lifts off long before the room is full, and lies down.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { assemble } from '../shapes.js';

export default { mass: 58, rel: 0.17, low: 0.2, make };

const W = 0.62, H = 1.58, FREEZER = 0.41;           // the freezer is the door on top
const block = (a, b, c, r, x, y, z) => new RoundedBoxGeometry(a, b, c, 5, r).translate(x, y, z);

function make(K) {
  const enamel = K.std({ color: 0xa5301f, roughness: 0.2 }, { porous: 0 });
  const rubber = K.std({ color: 0x2a2a28, roughness: 0.7 }, { porous: 0.1 });
  const chrome = K.std({ color: 0xdde1e2, roughness: 0.13, metalness: 1 }, { porous: 0 });
  const door = H - FREEZER - 0.012;
  const handle = (y0, y1) => [
    new THREE.CapsuleGeometry(0.012, y1 - y0, 6, 16).translate(-0.235, (y0 + y1) / 2, 0.362),
    ...[y0, y1].map((y) =>
      new THREE.CylinderGeometry(0.009, 0.012, 0.045, 14).rotateX(Math.PI / 2).translate(-0.235, y, 0.338)),
  ];
  const badge = new THREE.CapsuleGeometry(0.008, 0.13, 4, 12).rotateZ(Math.PI / 2).translate(0.15, 1.5, 0.32);
  const coil = [];                                 // on the back
  for (let i = 0; i < 13; i++) {
    const g = new THREE.CylinderGeometry(0.005, 0.005, W - 0.12, 8).rotateZ(Math.PI / 2);
    coil.push(g.translate(0, 0.35 + i * 0.09, -0.334));
  }
  for (const s of [-1, 1]) {
    coil.push(new THREE.CylinderGeometry(0.006, 0.006, 1.12, 8).translate(s * (W / 2 - 0.06), 0.89, -0.334));
  }
  return assemble(
    [enamel,
      block(W, H, 0.55, 0.05, 0, 0.83, -0.05),
      block(W, door, 0.09, 0.04, 0, 0.04 + door / 2, 0.275),
      block(W, FREEZER, 0.09, 0.04, 0, 1.62 - FREEZER / 2, 0.275)],
    [rubber,
      new THREE.BoxGeometry(W - 0.07, 1.5, 0.012).translate(0, 0.83, 0.228),
      new THREE.BoxGeometry(W - 0.1, 0.04, 0.4).translate(0, 0.02, -0.04)],
    [chrome, ...handle(0.8, 1.1), ...handle(1.27, 1.42), badge],
    [K.mats.dark, ...coil],
  );
}
