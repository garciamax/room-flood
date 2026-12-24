// A rolled-up towel: the spiral shows at both ends.
import * as THREE from 'three';
import { assemble, lathe, stretch, terry } from '../shapes.js';

export default { mass: 0.5, rel: 0.5, shape: 'cylinder', make };

const SIDE = [[0.001, -0.168], [0.055, -0.17], [0.068, -0.166], [0.0705, -0.155], [0.0705, 0.155], [0.068, 0.166], [0.055, 0.17], [0.001, 0.168]];
const spiral = (y, s) => {
  const c = [];
  for (let i = 0; i <= 90; i++) {
    const a = i * 0.21, r = 0.012 + i * 0.00058; c.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 180, 0.0052, 8);
  return stretch(g.scale(1, s, 1).translate(0, y * (1 - s), 0), 1.2, 0.03);
};

async function make(K) {
  const cloth = await terry(K, 0xeadfca);
  return assemble([cloth, stretch(lathe(SIDE, 48), 0.44, 0.36), spiral(0.168, 0.8), spiral(-0.168, 0.8)]);
}
