// A china mug with two toothbrushes in it.
import * as THREE from 'three';
import { assemble, lathe } from '../shapes.js';

export default { mass: 0.25, rel: 1.9, make };

const SIDE = [[0.001, 0], [0.031, 0], [0.035, 0.004], [0.038, 0.095], [0.036, 0.097], [0.0345, 0.095], [0.0315, 0.008], [0.001, 0.008]];
const brush = (lean, z) => {                       // the handle and the bristles
  const m = new THREE.Matrix4().makeRotationZ(lean).setPosition(lean * 0.12, 0.012, z);
  return [new THREE.CapsuleGeometry(0.0042, 0.15, 4, 10).translate(0, 0.08, 0).applyMatrix4(m),
    new THREE.BoxGeometry(0.012, 0.026, 0.009).translate(0.008, 0.15, 0).applyMatrix4(m)];
};

function make(K) {
  const china = K.std({ color: 0xf5f3ee, roughness: 0.09 }, { porous: 0 });
  const green = K.std({ color: 0x1d4a42, roughness: 0.12 }, { porous: 0 });
  const white = K.std({ color: 0xf6f3ec, roughness: 0.95 }, { porous: 0.35 });
  const [a, a2] = brush(-0.22, 0.008), [b, b2] = brush(0.24, -0.008);
  return assemble([china, lathe(SIDE, 40)], [K.mats.red, a], [green, b], [white, a2, b2]);
}
