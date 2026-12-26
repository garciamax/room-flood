// An office desk with a cupboard of drawers on either side of the knees. One sits on the -z side of it.
import * as THREE from 'three';
import { merge, random, assemble } from '../shapes.js';
import { carpenter } from '../timber.js';
import { bead, parts, upright } from '../toys.js';

const X = 0.76, Z = 0.38, H = 0.77, SIDE = 0.4;    // half its length and depth, its height, how wide the drawers are
const MID = [0, H / 2, 0];
export default {
  mass: 58, rel: 0.36, make,
  parts: parts(MID, [-X, X, H - 0.05, H, -Z, Z], [-X + 0.03, -X + 0.03 + SIDE, 0, H - 0.05, -Z + 0.03, Z - 0.03],
    [X - 0.03 - SIDE, X - 0.03, 0, H - 0.05, -Z + 0.03, Z - 0.03]),
};

async function make(K) {
  const wood = await K.surf('wood_table_001', { color: new THREE.Color(1.35, 1.75, 1.15), roughness: 0.85 }, { porous: 0.35 });
  const { beam } = carpenter(random(411)), list = [], knobs = [], x = X - 0.03, z = Z - 0.03;
  list.push(beam(-X, X, H - 0.034, H, -Z, Z), beam(-X + 0.012, X - 0.012, H - 0.05, H - 0.034, -Z + 0.012, Z - 0.012));
  for (const s of [-1, 1]) {
    const a = s < 0 ? -x : x - SIDE, b = a + SIDE;
    list.push(beam(a, b, 0.07, H - 0.05, -z, z), beam(a - 0.012, b + 0.012, 0, 0.07, -z - 0.012, z + 0.012));
    for (const [y0, y1] of [[0.1, 0.36], [0.375, 0.54], [0.555, 0.7]]) {   // the drawers
      list.push(beam(a + 0.02, b - 0.02, y0, y1, -z - 0.014, -z));
      list.push(beam(a + 0.045, b - 0.045, y0 + 0.025, y1 - 0.025, -z - 0.019, -z - 0.013));
      const m = (a + b) / 2, y = (y0 + y1) / 2;
      knobs.push(upright(0.007, 0.022, 0, 0, 0, 12).rotateX(Math.PI / 2).translate(m, y, -z - 0.028), bead(0.014, m, y, -z - 0.042));
    }
    // framed panels on the outside
    const e = s * x, f = e + s * 0.012, u = Math.min(e, f), v = Math.max(e, f);
    list.push(beam(u, v, 0.09, 0.15, -z, z), beam(u, v, H - 0.12, H - 0.05, -z, z), beam(u, v, 0.15, H - 0.12, -z, -z + 0.07), beam(u, v, 0.15, H - 0.12, z - 0.07, z));
  }
  list.push(beam(-x + SIDE, x - SIDE, 0.12, H - 0.05, z - 0.03, z - 0.012));
  const f = [z, z + 0.012];
  list.push(beam(-x, x, 0.09, 0.15, ...f), beam(-x, x, H - 0.12, H - 0.05, ...f));
  for (const c of [-x, -x / 3 - 0.03, x / 3 - 0.03, x - 0.07]) list.push(beam(c, c + 0.07, 0.15, H - 0.12, ...f));
  const g = assemble([K.mats.brass, ...knobs]); merge(list, wood, g); return g;
}
