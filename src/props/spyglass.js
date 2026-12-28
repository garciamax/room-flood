// A captain's telescope, drawn out: three brass tubes, the widest in stitched leather. 56 cm, it looks along +x.
import * as THREE from 'three';
import { assemble, lathe } from '../shapes.js';

const L = 0.28;
export default {
  mass: 0.75, rel: 1.7, make,
  parts: [[0.13, 0, 0, 0.15, 0.029, 0.029], [-0.075, 0, 0, 0.055, 0.0225, 0.0225], [-0.205, 0, 0, 0.075, 0.0195, 0.0195]],
};
const turn = (pts, n = 32) => lathe(pts, n).rotateZ(-Math.PI / 2);

function make(K) {
  const brass = K.std({ color: 0xd2a44c, roughness: 0.2, metalness: 1, side: THREE.DoubleSide }, { porous: 0 });
  const hide = K.std({ color: 0x4a2413, roughness: 0.6 }, { porous: 0.3 });
  const glass = K.std({ color: 0x10202a, roughness: 0.04 }, { porous: 0 });
  const tube = turn([
    [0.0125, -L], [0.0195, -L], [0.0205, -L + 0.004], [0.0205, -L + 0.016], [0.0165, -L + 0.022], [0.0165, -0.135],
    [0.0205, -0.133], [0.0205, -0.122], [0.0195, -0.12], [0.0195, -0.025], [0.0265, -0.022], [0.0265, 0.0],
    [0.0245, 0.002], [0.0245, 0.225], [0.029, 0.229], [0.029, L - 0.002], [0.0275, L], [0.025, L], [0.025, L - 0.02],
  ]);
  const cover = turn([[0.0245, 0.004], [0.0262, 0.005], [0.0262, 0.222], [0.0245, 0.223]]), knots = [];
  for (let i = 0; i < 26; i++) knots.push(new THREE.BoxGeometry(0.005, 0.0012, 0.0012).translate(0.012 + i * 0.008, 0.0264, 0));
  const lens = [new THREE.CircleGeometry(0.0255, 28).rotateY(Math.PI / 2).translate(L - 0.014, 0, 0),
    new THREE.CircleGeometry(0.013, 20).rotateY(-Math.PI / 2).translate(-L + 0.001, 0, 0)];
  return assemble([brass, tube, ...knots], [hide, cover], [glass, ...lens]);
}
