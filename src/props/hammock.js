// A sailor's hammock with its bed in it: canvas 1.8 m long, drawn together by cords to a ring at either end. It is
// slung between two hooks, see slings.js, and keeps the shape that it has with somebody's bedding in it.
import * as THREE from 'three';
import { merge, terry } from '../shapes.js';
import { bead, ringed, rod, swept } from '../lean.js';
import { noise } from '../rock.js';

const E = 1.05, D = 0.8, P = 1.6;                  // from the middle to a ring, how deep it hangs, and its curve
const LONG = 0.88, MID = 0.41;                    // half the canvas, and the middle of it all above its lowest point
const sag = (x) => D * (Math.abs(x) / E) ** P;
const ease = (x) => (x / LONG) ** 2;
const ARC = 1.25;

// A place on the canvas: x along it, v across from -1 to 1, up: so far above the cloth.
const at = (x, v, up = 0) => {
  const wide = 0.33 - 0.06 * ease(x), deep = 0.18 - 0.07 * ease(x);
  const fold = Math.sin(v * 19) * 0.009 * ease(x) ** 2;
  const a = v * ARC, s = Math.sin(a) / Math.sin(ARC), c = (1 - Math.cos(a)) / (1 - Math.cos(ARC));
  return [x, sag(x) + deep * c + fold + up * (1 - 0.35 * v * v), (wide - up * Math.abs(v) * 0.5) * s];
};

// Cloth that lies on it. lift(x, v): how far above the canvas.
const sheet = (x0, x1, reach, lift, nx, nv, s = 5) => {
  const g = new THREE.PlaneGeometry(1, 1, nx, nv), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = x0 + (p.getX(i) + 0.5) * (x1 - x0), v = -p.getY(i) * 2 * reach, l = lift(x, v / reach);
    p.setXYZ(i, ...at(x, v, l)); uv.setXY(i, x * s, v * 0.4 * s);
  }
  g.computeVertexNormals(); return g;
};

const edge = (t, n) => Math.max(0, 1 - Math.abs(t) ** n) ** 0.5;

// Boxes along the curve to lie in, and a low side to either hand, so that what is laid in it stays there.
const floor = [-0.68, -0.37, 0, 0.37, 0.68].map((x) => {
  const y = Math.min(sag(Math.abs(x) - 0.17), sag(x)), top = sag(x) + 0.07;
  return [x, (y + top) / 2 - MID, 0, x ? 0.17 : 0.2, (top - y) / 2, 0.24];
});
const side = [-1, 1].flatMap((s) => [-0.5, 0, 0.5].map((x) => [x, sag(x) + 0.13 - MID, s * 0.285, 0.25, 0.07, 0.03]));

export default {
  mass: 9, rel: 0.42, low: 0.35, make, parts: [...floor, ...side],
  ends: [[-E, D - MID, 0], [E, D - MID, 0]],
};

async function make(K) {
  const cloth = { porous: 0.6 }, both = { side: THREE.DoubleSide };
  const canvas = await K.surf('hessian_230', { color: new THREE.Color(1.25, 1.16, 0.98), ...both }, cloth);
  const tick = await K.surf('hessian_230', { color: 0xb9ad98, ...both }, cloth);
  const wool = await terry(K, 0x5e1f1b);
  const rope = K.std({ color: 0x9a7b4c, roughness: 0.95 }, cloth), g = new THREE.Group();
  merge([sheet(-LONG, LONG, 1, () => 0, 64, 24)], canvas, g);

  const cords = [];
  for (const s of [-1, 1]) {
    cords.push(swept(Array.from({ length: 15 }, (_, i) => [...at(-LONG + (i / 7) * LONG, s), 0.008]), 60, 8));
    cords.push(swept(Array.from({ length: 13 }, (_, i) => [...at(s * LONG, i / 6 - 1), 0.007]), 48, 8));
    cords.push(ringed(0.028, 0.007).rotateY(Math.PI / 2).rotateZ(s * 0.9).translate(s * E, D, 0));
    for (let i = 0; i < 11; i++) {
      const [x, y, z] = at(s * LONG, i / 5 - 1);
      cords.push(rod(0.0035, [x, y, z], [s * (E - 0.02), D - 0.02, z * 0.06], 6));
    }
    cords.push(bead(0.016, s * (E - 0.025), D - 0.025, 0, [1, 1, 1], 12));
  }
  merge(cords, rope, g);

  // a straw bed, a pillow at the one end and a blanket thrown over the other
  const bed = (x, v) => 0.006 + 0.062 * edge(x / 0.8, 8) * edge(v, 6) * (0.85 + 0.3 * noise(x * 9, v * 3, 4));
  const pillow = (x, v) => {
    const t = (x + 0.6) / 0.17; if (Math.abs(t) > 1) return 0.05;
    return 0.055 + 0.085 * edge(t, 2.4) * edge(v, 4) * (0.9 + 0.2 * noise(x * 14, v * 4, 1));
  };
  const blanket = (x, v) => bed(x, v * 0.72) + 0.012 + 0.03 * noise(x * 11 + v * 2, v * 3.4, 8) + 0.02 * Math.exp(-(((x + 0.2) / 0.05) ** 2));
  merge([sheet(-0.8, 0.8, 0.74, bed, 48, 16), sheet(-0.775, -0.425, 0.6, pillow, 22, 18)], tick, g);
  merge([sheet(-0.24, 0.79, 0.93, blanket, 60, 30, 1)], wool, g);
  return g;
}
