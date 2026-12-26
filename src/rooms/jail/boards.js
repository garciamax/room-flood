// Boards of planed pine. The scan shows nine planks side by side; every board here is cut from one of them, so the
// grain runs through it from end to end and the seams are real gaps.
import * as THREE from 'three';

const STRIPS = [[0.012, 0.125], [0.142, 0.242], [0.258, 0.36], [0.38, 0.465], [0.482, 0.568], [0.584, 0.69], [0.705, 0.79], [0.806, 0.892], [0.908, 0.985]];
const SCALE = 0.46;                                // of the scan, for every metre of board

export function sawyer(rnd) {
  // A board of length l, width w and thickness t with its edges taken off, standing up, its face to +z.
  const board = (l, w, t, soft = 0.004) => {
    const a = w / 2, e = [[-a, 0], [-a, t - soft], [-a + soft, t], [a - soft, t], [a, t - soft], [a, 0]];
    const [v0, v1] = STRIPS[Math.floor(rnd(0, STRIPS.length - 0.001))], u0 = rnd(), way = rnd() < 0.5 ? 1 : -1, pos = [], uv = [];
    const at = (i, y) => { pos.push(e[i][0], y, e[i][1]); const s = (e[i][0] + a) / w; uv.push(u0 + y * SCALE * way, 1 - (v0 + (v1 - v0) * (way > 0 ? s : 1 - s))); };
    for (let i = 0; i < 5; i++) for (const [k, y] of [[i, 0], [i + 1, 0], [i, l], [i + 1, 0], [i + 1, l], [i, l]]) at(k, y);
    for (const [y, flip] of [[0, 0], [l, 1]]) for (let i = 1; i < 5; i++) for (const k of flip ? [0, i, i + 1] : [0, i + 1, i]) at(k, y);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals(); return g;
  };
  // A wall of them, from a to b, y0 to y1. place(x, y, z) turns the wall's own axes into the room's.
  const wall = (a, b, y0, y1, wide, turn, list, holes = []) => {
    const n = Math.max(1, Math.round((b - a) / wide)), w = (b - a) / n;
    for (let i = 0; i < n; i++) {
      const x = a + (i + 0.5) * w, t = 0.022 + rnd(0, 0.005), cut = [[y0, y1]];
      for (const [h0, h1, k0, k1] of holes) if (x > h0 && x < h1) cut.splice(0, 1, [y0, k0], [k1, y1]);
      for (const [c0, c1] of cut) if (c1 - c0 > 0.01) list.push(board(c1 - c0, w - 0.007, t).translate(x, c0, 0).applyMatrix4(turn));
    }
  };
  return { board, wall };
}
