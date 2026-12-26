// A travelling trunk of dark boards with steel corners, hoops and a hasp.
import * as THREE from 'three';
import { assemble, random } from '../shapes.js';
import { carpenter } from '../timber.js';
import { block, rod } from '../toys.js';

const X = 0.46, Z = 0.26, H = 0.54, LID = 0.38;    // half its length and depth, its height, where the lid begins
export default { mass: 34, rel: 0.34, make };

async function make(K) {
  const wood = await K.surf('rough_wood', { color: 0x8a6040 }, { porous: 0.45 });
  const strap = await K.surf('rough_wood', { color: 0x573c2a }, { porous: 0.45 });
  const steel = K.std({ color: 0x857f73, roughness: 0.5, metalness: 0.6 }, { porous: 0 });
  const { beam } = carpenter(random(907)), boards = [], hoops = [], metal = [], x = X - 0.012, z = Z - 0.012;
  const rows = [[0.012, 0.13], [0.133, 0.253], [0.256, LID - 0.003], [LID + 0.003, 0.455], [0.458, H - 0.03]];
  for (const [a, b] of rows) boards.push(beam(-x, x, a, b, -z, z));
  for (let i = 0; i < 4; i++) { const w = (2 * z) / 4; boards.push(beam(-x, x, H - 0.03, H - 0.008, -z + i * w + 0.0015, -z + (i + 1) * w - 0.0015)); }
  // hoops of darker wood, round the box and over the lid
  for (const c of [-X + 0.03, -0.14, 0.14, X - 0.03]) {
    for (const [a, b] of [[0, LID - 0.004], [LID + 0.004, H]]) for (const s of [-1, 1]) hoops.push(beam(c - 0.03, c + 0.03, a, b, Math.min(s * z, s * Z), Math.max(s * z, s * Z)));
    hoops.push(beam(c - 0.03, c + 0.03, H - 0.012, H, -Z, Z));
  }
  for (const s of [-1, 1]) for (const [a, b] of [[0, 0.045], [LID - 0.05, LID - 0.004], [LID + 0.004, LID + 0.05], [H - 0.045, H]]) {
    hoops.push(beam(Math.min(s * x, s * X), Math.max(s * x, s * X), a, b, -Z, Z));
  }
  for (const a of [-1, 1]) for (const c of [-1, 1]) for (const y of [0.026, LID - 0.03, LID + 0.03, H - 0.026]) {
    const u = a * (X - 0.028), w = c * (Z - 0.028);
    metal.push(block(u - 0.031, u + 0.031, y - 0.028, y + 0.028, w - 0.031, w + 0.031, 0.003));
  }
  metal.push(block(-0.045, 0.045, LID + 0.005, LID + 0.085, Z - 0.003, Z + 0.006, 0.003), block(-0.02, 0.02, LID - 0.05, LID + 0.03, Z, Z + 0.011, 0.003));
  metal.push(block(-0.045, 0.045, LID - 0.085, LID - 0.005, Z - 0.003, Z + 0.004, 0.003), new THREE.TorusGeometry(0.014, 0.004, 8, 18).rotateY(Math.PI / 2).translate(0, LID - 0.035, Z + 0.012));
  const grips = [];
  for (const s of [-1, 1]) {                       // a rope to lift it by at either end
    const pts = [[0, -0.09], [0.026, -0.05], [0.03, 0], [0.026, 0.05], [0, 0.09]].map(([o, c]) => [s * (X + o * 0.6), 0.27 - o * 1.6, c]);
    pts.slice(1).forEach((p, i) => grips.push(rod(0.009, pts[i], p, 8)));
    for (const c of [-0.09, 0.09]) metal.push(block(s * X - 0.008, s * X + 0.008, 0.25, 0.29, c - 0.02, c + 0.02, 0.003));
  }
  const rope = K.std({ color: 0x86714c, roughness: 0.95 }, { porous: 0.5 });
  return assemble([wood, ...boards], [strap, ...hoops], [steel, ...metal], [rope, ...grips]);
}
