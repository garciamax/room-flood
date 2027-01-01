// A plumber's open wooden box with a bar to carry it by, and tools standing in it. It looks along z.
import * as THREE from 'three';
import { merge, painted } from '../shapes.js';
import { across, block, ringed, rod } from '../lean.js';

const W = 0.21, D = 0.115, T = 0.012;             // half length, half depth, thickness of the boards
export default {
  mass: 4.5, rel: 0.75, low: 0.4, make,
  parts: [
    [0, -0.09, 0, W, 0.085, D], [-W + 0.01, 0.08, 0, 0.01, 0.09, 0.04], [W - 0.01, 0.08, 0, 0.01, 0.09, 0.04],
    [0, 0.145, 0, W, 0.012, 0.012],
  ],
};

async function make(K) {
  const wood = await K.surf('plywood', { color: 0xd98a4e, roughness: 0.8 }, { porous: 0.35 });
  const end = new THREE.Shape([[-D, 0], [D, 0], [D, 0.17], [0.035, 0.345], [-0.035, 0.345], [-D, 0.17]].map((p) => new THREE.Vector2(...p)));
  const ends = [-W, W - T].map((x) => new THREE.ExtrudeGeometry(end, { depth: T, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x, 0, 0));
  const g = new THREE.Group();
  merge([
    ...ends, block(-W, W, 0.002, T, -D, D, 0.001),
    ...[-1, 1].map((s) => block(-W + T, W - T, 0.004, 0.155, s > 0 ? D - T : -D, s > 0 ? D : -D + T, 0.002)),
    rod(0.013, [-W, 0.315, 0], [W, 0.315, 0], 18),
  ], wood, g);
  const jaw = [[-0.03, 0], [0.03, 0], [0.034, 0.03], [0.016, 0.052], [0.012, 0.026], [-0.012, 0.026], [-0.016, 0.052], [-0.034, 0.03]];
  const spanner = new THREE.ExtrudeGeometry(new THREE.Shape(jaw.map((p) => new THREE.Vector2(...p))), { depth: 0.01, bevelEnabled: false });
  const tools = painted(K, [
    ['#c0c6cc', spanner.translate(-0.11, 0.215, 0.03), block(-0.12, -0.1, 0.03, 0.22, 0.03, 0.04, 0.002),
      rod(0.004, [0.02, 0.06, 0.05], [0.03, 0.2, 0.06], 10), rod(0.011, [0.1, 0.03, -0.05], [0.115, 0.25, -0.06], 16),
      ringed(0.022, 0.0035).scale(0.75, 1.5, 1).rotateY(Math.PI / 2).translate(-W - 0.006, 0.12, 0.05)],
    ['#e0392b', rod(0.013, [0.03, 0.19, 0.06], [0.036, 0.275, 0.066], 16), rod(0.014, [-0.05, 0.04, -0.06], [-0.055, 0.25, -0.07], 16)],
    ['#2c62c9', rod(0.012, [0.075, 0.04, 0.05], [0.085, 0.245, 0.06], 16)],
    ['#f2c230', across(0.03, 0.03, -0.02, 0.19, -0.02, 24), block(-0.06, 0.06, 0.03, 0.17, -0.05, 0.02, 0.006)],
    ['#3b4048', block(-0.17, 0.17, 0.012, 0.1, -0.09, 0.09, 0.006)],
  ], { roughness: 0.35, metalness: 0.25 });
  g.add(...tools.children); return g;
}
