// Hewn rock: a mesh grown around a distance function, loose lumps, and a material that
// needs no texture coordinates and shows a coal seam running through the stone.
import * as THREE from 'three';

const hash = (x, y, z) => { let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export const noise = (x, y, z) => {                // smooth, 0 to 1
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), l = (a, b, t) => a + (b - a) * t;
  const e = (b, c) => l(hash(i, j + b, k + c), hash(i + 1, j + b, k + c), u);
  return l(l(e(0, 0), e(1, 0), v), l(e(0, 1), e(1, 1), v), w);
};
// Coal breaks along flat cleats, so its face is made of small blocks.
export const cleats = (x, y, z) => { const w = noise(x * 1.7, y * 1.7, z * 1.7) * 1.4; return hash(Math.floor(x * 4.2 + w), Math.floor(y * 6 + w), Math.floor(z * 4.2 - w)); };
// Rounded box, negative inside: x0,x1,y0,y1,z0,z1, corner radius.
export const slab = (b, r) => (x, y, z) => {
  const q = Math.abs(x - (b[0] + b[1]) / 2) - (b[1] - b[0]) / 2 + r, s = Math.abs(y - (b[2] + b[3]) / 2) - (b[3] - b[2]) / 2 + r, t = Math.abs(z - (b[4] + b[5]) / 2) - (b[5] - b[4]) / 2 + r;
  return Math.hypot(Math.max(q, 0), Math.max(s, 0), Math.max(t, 0)) + Math.min(Math.max(q, s, t), 0) - r;
};
export const joint = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };   // max with a soft corner

// Surface nets: one vertex per cell the surface passes through. sd is negative in the air; the rock faces it.
export function cave(sd, [ax, ay, az], [bx, by, bz], step) {
  const n = [bx - ax, by - ay, bz - az].map((l) => Math.ceil(l / step) + 1), [nx, ny, nz] = n, st = [1, nx, nx * ny], f = new Float32Array(nx * ny * nz), id = new Int32Array(f.length).fill(-1);
  for (let k = 0, c = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) f[c++] = sd(ax + i * step, ay + j * step, az + k * step);
  const pos = [], nor = [], idx = [], o = [0, 1, nx, nx + 1, st[2], st[2] + 1, st[2] + nx, st[2] + nx + 1];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = i + j * nx + k * st[2], v = o.map((q) => f[c + q]), air = v.filter((q) => q < 0).length; if (!air || air === 8) continue;
    let x = 0, y = 0, z = 0, m = 0;
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) { if (a & b || v[a] < 0 === v[a | b] < 0) continue; const t = v[a] / (v[a] - v[a | b]); x += (a & 1) + (b === 1 ? t : 0); y += ((a >> 1) & 1) + (b === 2 ? t : 0); z += (a >> 2) + (b === 4 ? t : 0); m++; }
    const g = [1, 2, 4].map((b) => v.reduce((s, q, a) => s + (a & b ? -q : q), 0)), l = Math.hypot(...g) || 1;
    id[c] = pos.length / 3; pos.push(ax + (i + x / m) * step, ay + (j + y / m) * step, az + (k + z / m) * step); nor.push(g[0] / l, g[1] / l, g[2] / l);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const c = i + j * nx + k * st[2];
    for (let d = 0; d < 3; d++) {
      const open = f[c] < 0; if (open === f[c + st[d]] < 0) continue;
      const u = st[(d + 1) % 3], v = st[(d + 2) % 3], a = id[c - u - v], b = id[c - v], e = id[c], g = id[c - u];
      if (open) idx.push(a, e, b, a, g, e); else idx.push(a, b, e, a, e, g);
    }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx); return geo;
}

// A broken lump with flat faces, and texture coordinates in metres.
export function lump(r, seed, x = 0, y = 0, z = 0, detail = 1) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, uv = g.attributes.uv, h = (i) => hash(seed, i, 7), turn = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(h(1) * 6, h(2) * 6, h(3) * 6)), v = new THREE.Vector3();
  const sx = r * (0.9 + h(4) * 0.6), sy = r * (0.65 + h(5) * 0.4), sz = r * (0.8 + h(6) * 0.5);
  const cuts = Array.from({ length: 9 }, (_, i) => [new THREE.Vector3(h(i * 4 + 20) - 0.5, h(i * 4 + 21) - 0.5, h(i * 4 + 22) - 0.5).normalize(), 0.5 + h(i * 4 + 23) * 0.35]);   // each break leaves a flat face
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); for (const [n, d] of cuts) { const o = v.dot(n) - d; if (o > 0) v.addScaledVector(n, -o); }
    v.multiplyScalar(0.96 + 0.08 * hash(seed + Math.round(v.x * 40), Math.round(v.y * 40), Math.round(v.z * 40))); v.set(v.x * sx, v.y * sy, v.z * sz).applyMatrix4(turn); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i)), q = p.getX(i), s = p.getY(i), t = p.getZ(i); if (b > a && b > c) uv.setXY(i, q + h(8), t + h(9)); else if (a > c) uv.setXY(i, t + h(8), s + h(9)); else uv.setXY(i, q + h(8), s + h(9)); }
  g.translate(x, y, z); return g;
}

// Turn a flooded standard material into rock mapped from three sides. seam: height of the coal's floor and roof.
export function rocky(mat, coal, [lo, hi]) {
  const flood = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    flood(s, r); Object.assign(s.uniforms, { tCoal: { value: coal.map }, tCoalN: { value: coal.normalMap }, uSeam: { value: new THREE.Vector2(lo, hi) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRockN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRockN = normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', /* glsl */`#include <common>
        varying vec3 vRockN; uniform sampler2D tCoal, tCoalN; uniform vec2 uSeam;
        vec3 sides(sampler2D t, vec3 p, vec3 b){ return texture2D(t, p.zy).rgb * b.x + texture2D(t, p.xz).rgb * b.y + texture2D(t, p.xy).rgb * b.z; }
        vec3 bumps(sampler2D t, vec3 p, vec3 b, vec3 n){
          vec3 x = texture2D(t, p.zy).xyz * 2. - 1., y = texture2D(t, p.xz).xyz * 2. - 1., z = texture2D(t, p.xy).xyz * 2. - 1.;
          return normalize(vec3(abs(x.z) * n.x, x.y + n.y, x.x + n.z) * b.x + vec3(y.x + n.x, abs(y.z) * n.y, y.y + n.z) * b.y + vec3(z.xy + n.xy, abs(z.z) * n.z) * b.z); }`)
      .replace('#include <map_fragment>', /* glsl */`
        vec3 rN = normalize(vRockN), rB = pow(abs(rN), vec3(5.)); rB /= rB.x + rB.y + rB.z; vec3 rP = vFloodW * .42, rQ = vFloodW * .55;
        float rW = vnoise(vFloodW.xz * 1.3) * .16 + vnoise(vFloodW.xz * 6.) * .05 + vFloodW.x * .02, rY = vFloodW.y - rW;
        float rSeam = smoothstep(uSeam.x - .015, uSeam.x + .015, rY) * smoothstep(uSeam.y + .015, uSeam.y - .015, rY);
        rSeam *= 1. - smoothstep(.0, .012, .022 - abs(rY - mix(uSeam.x, uSeam.y, .62)));                                    // a thin band of dirt in the coal
        vec3 rS = sides(map, rP, rB); float rL = dot(rS, vec3(.3, .6, .1)), rust = vnoise(vec2((vFloodW.x + vFloodW.z) * 1.7, vFloodW.y * .6)) * .7 + vnoise((vFloodW.xz + vFloodW.yy) * 5.) * .3;
        rS = mix(vec3(rL) * vec3(.95, .98, 1.), rS, .25) * mix(.62, 1., vnoise(vec2(vFloodW.y * 9. + rW * 20., rW * 9.)));      // beds of shale
        rS = mix(rS, rL * vec3(1.15, .52, .17), smoothstep(.6, .82, rust) * .5);                                            // iron seeping out
        vec3 rC = sides(tCoal, rQ, rB); float rG = vnoise(vec2(rY * 38., rW * 14.));
        diffuseColor.rgb *= mix(rS, rC * .5, rSeam);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.92, mix(.7, .36, smoothstep(.45, .7, rG)), rSeam);')   // bright and dull bands of coal
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(mix(bumps(normalMap, rP, rB, rN), bumps(tCoalN, rQ, rB, rN), rSeam), 0.)).xyz);');
  };
  mat.customProgramCacheKey = () => 'rock'; return mat;
}
