// Gathers shapes by material, so that each material becomes one mesh, and lays pictures on them true to size.
import * as THREE from 'three';
import { merge, plain } from '../../shapes.js';

// Texture coordinates in metres, from the side a face looks to.
export function planar(shape) {
  const g = plain(shape), p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {          // a whole triangle at a time, or the picture would be smeared
    const k = [0, 1, 2].map((j) => i + j), sum = (f) => Math.abs(k.reduce((a, j) => a + n[f](j), 0));
    const x = sum('getX'), y = sum('getY'), z = sum('getZ');
    for (const j of k) uv.set(y > x && y > z ? [p.getX(j), p.getZ(j)] : x > z ? [p.getZ(j), p.getY(j)] : [p.getX(j), p.getY(j)], j * 2);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}

export const brick = (x0, x1, y0, y1, z0, z1) => planar(
  new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));

export function gather(scene) {
  const all = new Map();
  const keep = (mat, ...list) => { if (!all.has(mat)) all.set(mat, []); all.get(mat).push(...list.map(plain)); };
  const slab = (mat, ...sides) => keep(mat, brick(...sides));
  const done = () => { for (const [mat, list] of all) merge(list, mat, scene); };
  return { keep, slab, done };
}

// A sheet of cloth or anything else bent: at(u, v) gives a point, u and v from 0 to 1.
export function sheet(nu, nv, at, su = 1, sv = 1) {
  const g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position, uv = g.attributes.uv;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const k = j * (nu + 1) + i; p.setXYZ(k, ...at(i / nu, j / nv)); uv.setXY(k, (i / nu) * su, (j / nv) * sv);
  }
  g.computeVertexNormals(); return g;
}
