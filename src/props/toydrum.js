// A tin drum, 24 cm across, with two sticks on top.
import * as THREE from 'three';
import { painted } from '../shapes.js';
import { bead, ringed, rod, upright } from '../lean.js';

const R = 0.115, H = 0.15;
export default { mass: 0.6, rel: 0.12, shape: 'cylinder', make, parts: [[0, -0.0085, 0, R, H / 2, R]] };

function make(K) {
  const red = [upright(R - 0.004, H - 0.01, 0, H / 2, 0, 56)], gold = [], skin = [], cord = [], wood = [], n = 10;
  for (const y of [0.008, H - 0.008]) gold.push(ringed(R - 0.002, 0.0075).rotateX(Math.PI / 2).translate(0, y, 0));
  for (const y of [0.002, H - 0.002]) skin.push(upright(R - 0.006, 0.004, 0, y, 0, 52));
  const at = (i, y) => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * R, y, Math.sin(a) * R]; };
  for (let i = 0; i < n; i++) {
    cord.push(rod(0.0024, at(i, 0.018), at(i + 0.5, H - 0.018), 8), rod(0.0024, at(i + 0.5, H - 0.018), at(i + 1, 0.018), 8));
    gold.push(bead(0.005, ...at(i, 0.02), [1, 1, 1], 10), bead(0.005, ...at(i + 0.5, H - 0.02), [1, 1, 1], 10));
  }
  for (const s of [-1, 1]) {
    wood.push(rod(0.0045, [-0.1, H + 0.0085, s * 0.03 - 0.02], [0.082, H + 0.0085, s * 0.012 + 0.015], 12), bead(0.0085, 0.086, H + 0.0085, s * 0.012 + 0.0155, [1.4, 1, 1], 14));
  }
  return painted(K, [['#c4281c', red], ['#d8a634', gold], ['#f3ead4', skin], ['#f7f3e8', cord], ['#b67a3e', wood]], { roughness: 0.28, metalness: 0.15 });
}
