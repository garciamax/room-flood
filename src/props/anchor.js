// An Admiralty anchor of forged iron, 1.3 m tall, standing on its crown. The arms reach out along x, and the stock
// lies across them, along z, as it does on a real one: it turns the anchor so that a fluke digs in.
import * as THREE from 'three';
import { merge } from '../shapes.js';
import { bead, block, ringed, rod, swept } from '../lean.js';
import { cut, parts } from '../toys.js';

const H = 1.3, ARM = 0.44, STOCK = 0.42, AT = 1.06;   // its height, the reach of an arm, half the stock and where it is
export default {
  mass: 58, rel: 7.4, low: 0.2, make,
  parts: parts([0, H / 2, 0],
    [-0.06, 0.06, 0, 0.13, -0.045, 0.045], [-0.03, 0.03, 0.13, 1.17, -0.03, 0.03],
    [-0.028, 0.028, AT - 0.028, AT + 0.028, -STOCK, STOCK], [-0.075, 0.075, 1.17, H, -0.014, 0.014],
    ...[-1, 1].flatMap((s) => [
      side(s, 0.06, 0.2, 0.03, 0.13, 0.03), side(s, 0.2, 0.33, 0.09, 0.24, 0.03), side(s, 0.29, ARM, 0.2, 0.44, 0.075),
    ])),
};
function side(s, a, b, y0, y1, z) { return [Math.min(s * a, s * b), Math.max(s * a, s * b), y0, y1, -z, z]; }

function make(K) {
  const iron = K.std({ color: 0x24272a, roughness: 0.62, metalness: 0.55 }, { porous: 0.1 }), list = [];
  // the shank: square with blunt corners, thinner towards the top
  const shank = block(-0.034, 0.034, 0.06, 1.17, -0.03, 0.03, 0.011), p = shank.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1.12 - 0.3 * p.getY(i); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  shank.computeVertexNormals(); list.push(shank, block(-0.05, 0.05, 0, 0.12, -0.043, 0.043, 0.014));
  // both arms in one sweep, thick at the crown and pointed at the bills
  const arc = [[0.424, 0.436, 0.004], [0.4, 0.375, 0.017], [0.36, 0.275, 0.024], [0.28, 0.165, 0.03], [0.16, 0.085, 0.036]];
  const line = [...arc.map(([x, y, r]) => [-x, y, 0, r]), [0, 0.055, 0, 0.042], ...arc.toReversed().map(([x, y, r]) => [x, y, 0, r])];
  list.push(swept(line, 96, 16));
  // the palms: shields that face the shank, seen from it as wide as a hand is long
  const palm = [[0, -0.115], [0.06, -0.085], [0.074, -0.02], [0.05, 0.06], [0, 0.125], [-0.05, 0.06], [-0.074, -0.02], [-0.06, -0.085]];
  for (const s of [-1, 1]) {
    list.push(cut(palm, -0.008, 0.008, 0.003).rotateY(-Math.PI / 2).rotateZ(-0.36).translate(0.365, 0.33, 0));
    if (s < 0) list.at(-1).rotateY(Math.PI);
  }
  // the stock, with a ball at either end, a collar, and the key that holds it
  list.push(rod(0.019, [0, AT, 0.034 - STOCK], [0, AT, STOCK - 0.034], 18));
  for (const s of [-1, 1]) list.push(bead(0.034, 0, AT, s * (STOCK - 0.034), [1, 1, 1], 18), rod(0.028, [0, AT, s * 0.03], [0, AT, s * 0.052], 18));
  list.push(block(-0.04, 0.04, AT - 0.045, AT + 0.045, -0.034, 0.034, 0.01), rod(0.006, [0, AT - 0.055, 0.07], [0, AT + 0.055, 0.07], 8));
  // the ring at the top
  list.push(rod(0.026, [0, 1.165, -0.032], [0, 1.165, 0.032], 18), ringed(0.063, 0.0115).translate(0, H - 0.0745, 0));
  const g = new THREE.Group(); merge(list, iron, g); return g;
}
