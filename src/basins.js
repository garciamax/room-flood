// Baths, sinks and toilets: vessels standing free of the floor. The water inside is a second
// layer over the same floor plan, so that the flood on the floor can pass underneath.
//
// Seen from above a vessel is a superellipse: at (centre), half (sizes), n (2 is an oval, more is
// squarer). Its rings are named by how far they lie inside the outline: 0 is the outer edge of the rim,
// `wall` its inner edge, and over the next `slope` metres the bowl drops from `rim` to `floor`.
// shift moves the opening, which leaves a wider ledge on one side.
import * as THREE from 'three';
import { BASINS } from './config.js';

const g = (n) => Number(n).toFixed(4);

// Middle and half sizes of a ring.
export const ring = (B, o) => { const k = Math.min(1, Math.max(0, o / B.wall)), [sx, sz] = B.shift ?? [0, 0]; return [B.at[0] + sx * k, B.at[1] + sz * k, B.half[0] - o, B.half[1] - o]; };
export const ringPoint = (B, o, a) => { const [x, z, p, q] = ring(B, o), c = Math.cos(a), s = Math.sin(a), r = (Math.abs(c / p) ** B.n + Math.abs(s / q) ** B.n) ** (-1 / B.n); return [x + c * r, z + s * r]; };
const within = (B, o, x, z) => { const [cx, cz, p, q] = ring(B, o); return Math.abs((x - cx) / p) ** B.n + Math.abs((z - cz) / q) ** B.n <= 1; };
// Which ring a point lies on; -1 outside.
export const inset = (B, x, z) => {
  if (!within(B, 0, x, z)) return -1;
  let lo = 0, hi = Math.min(...B.half) - 0.01; if (within(B, hi, x, z)) return hi;
  for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; within(B, m, x, z) ? (lo = m) : (hi = m); } return lo;
};
export const bowl = (B, o) => { if (o < B.wall) return B.rim; const s = Math.min(1, (o - B.wall) / B.slope); return B.rim - (B.rim - B.floor) * Math.sqrt(1 - (1 - s) ** 2); };

// Skin of a vessel through a list of [ring, height], cut into pieces at the given steps so that each can have its own material.
export function loft(B, profile, cuts = [], seg = 112, closed = false) {   // closed: a ring like a seat, with no middle to fill in
  const n = profile.length, pos = [], uv = []; let len = 0;
  profile.forEach(([o, y], i) => { if (i) len += Math.hypot(o - profile[i - 1][0], y - profile[i - 1][1]); for (let j = 0; j < seg; j++) { const [x, z] = ringPoint(B, o, (j / seg) * Math.PI * 2); pos.push(x, y, z); uv.push((j / seg) * 2, len); } });
  if (!closed) for (const i of [0, n - 1]) { const [x, z] = ring(B, profile[i][0]); pos.push(x, profile[i][1], z); uv.push(1, i ? len : 0); }
  const quads = (a, b) => { const ix = []; if (!closed) for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; if (!a) ix.push(n * seg, j, k); if (b === n - 1) ix.push(n * seg + 1, (n - 1) * seg + k, (n - 1) * seg + j); } for (let i = a; i < b; i++) for (let j = 0; j < seg; j++) { const k = (j + 1) % seg, p = i * seg + j, q = i * seg + k; ix.push(p, p + seg, q, q, p + seg, q + seg); } return ix; };
  const full = new THREE.BufferGeometry(); full.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); full.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); full.setIndex(quads(0, n - 1)); full.computeVertexNormals();
  const at = [0, ...cuts, n - 1]; return at.slice(1).map((b, i) => { const p = full.clone(); p.setIndex(quads(at[i], b)); return p.toNonIndexed(); });
}

// The layer a point belongs to: auxAt for a point in space, topAux and topWater for whatever is seen from above.
export const BASIN_GLSL = BASINS.length ? /* glsl */`
uniform sampler2D uWater2, uAux2;
float ringK(vec2 p, vec4 b, float n){ vec2 q = max(abs(p - b.xy) / b.zw, vec2(1e-4)); return q.x > 1.5 || q.y > 1.5 ? 2. : pow(pow(q.x, n) + pow(q.y, n), 1. / n); }
bool inCup(vec3 p){ return ${BASINS.map((B) => `(p.y > ${g(B.floor - 0.03)} && ringK(p.xz, vec4(${[...B.at, ...B.half].map(g)}), ${g(B.n)}) < 1.)`).join(' || ')}; }
vec4 auxAt(vec3 p){ return inCup(p) ? texture2D(uAux2, floodUV(p.xz)) : texture2D(uAux, floodUV(p.xz)); }
vec4 topAux(vec2 p){ return auxAt(vec3(p.x, 9., p.y)); }
vec4 topWater(vec2 p){ return inCup(vec3(p.x, 9., p.y)) ? texture2D(uWater2, floodUV(p)) : texture2D(uWater, floodUV(p)); }
` : /* glsl */`
vec4 auxAt(vec3 p){ return texture2D(uAux, floodUV(p.xz)); }
vec4 topAux(vec2 p){ return texture2D(uAux, floodUV(p)); }
vec4 topWater(vec2 p){ return texture2D(uWater, floodUV(p)); }
`;

// A patch of surface over one vessel, with texture coordinates of the whole floor plan.
export function patch(B, D, step) {
  const [x, z] = B.at, [a, b] = B.half, geo = new THREE.PlaneGeometry(1, 1, Math.ceil((2 * a) / step), Math.ceil((2 * b) / step)), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x - a + 2 * a * uv.getX(i) - D.x) / D.w, (z - b + 2 * b * uv.getY(i) - D.z) / D.d);
  return geo;
}
export const cupUniforms = (B) => ({ uRing: { value: new THREE.Vector4(...B.at, ...B.half) }, uCup: { value: new THREE.Vector3(B.n, B.rim, B.wall) } });
// Water below the rim ends inside the wall of the vessel, a film on top of it at the edge.
export const CUP_CLIP = /* glsl */`{ float k = ringK(vP.xz, uRing, uCup.x); if (length(vP.xz - uRing.xy) * (1. / max(k, .01) - 1.) < (vP.y > uCup.y - .004 ? .02 : uCup.z * .8)) discard; }`;

// What runs over the rim falls as a sheet that tears into strands on the way down.
export function curtain(B, uniforms, head) {
  const seg = 220, rows = 14, pos = [], nrm = [], uv = [], ix = []; let s = 0, last;
  for (let j = 0; j <= seg; j++) {
    const a = (j / seg) * Math.PI * 2, p = ringPoint(B, 0.03, a), q = ringPoint(B, 0.03, a + 0.01), t = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...t); if (last) s += Math.hypot(p[0] - last[0], p[1] - last[1]); last = p;
    for (let i = 0; i <= rows; i++) { pos.push(p[0], 0, p[1]); nrm.push(t[1] / l, -t[0] / l); uv.push(s, i / rows); if (j < seg && i < rows) { const c = j * (rows + 1) + i; ix.push(c, c + 1, c + rows + 1, c + 1, c + rows + 2, c + rows + 1); } }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('out2', new THREE.Float32BufferAttribute(nrm, 2)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix);
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: head + /* glsl */`
      attribute vec2 out2; varying vec3 vP; varying vec2 vN; varying vec4 vF;
      void main(){
        vec4 a = texture2D(uAux2, floodUV(position.xz)); float h = clamp(a.x - ${g(B.rim)}, 0., .05), end = max(0., texture2D(uAux, floodUV(position.xz + out2 * .12)).x);
        float T = sqrt(max(0., ${g(B.rim)} - end) / 4.905), t = uv.y * T;
        vP = vec3(position.x, ${g(B.rim)} + h * (1. - uv.y) - 4.905 * t * t, position.z); vP.xz += out2 * (.028 * min(1., uv.y * 7.) + sqrt(9.81 * h) * .75 * t);
        vN = out2; vF = vec4(uv.x, uv.y, t, h); gl_Position = uVP * vec4(vP, 1.);
      }`,
    fragmentShader: head + /* glsl */`
      uniform sampler2D tC; uniform samplerCube tEnv; varying vec3 vP; varying vec2 vN; varying vec4 vF;
      float sheet(vec2 q){ return vnoise(q) * .6 + vnoise(q * vec2(2.7, 1.9) + 7.) * .4; }
      void main(){
        vec2 q = vec2(vF.x * 17., (vF.z - uTime) * 13.); float b = sheet(q), need = mix(.02, .82, smoothstep(.0, .9, vF.y)) - min(vF.w * 11., .36);
        float cover = smoothstep(need, need + .16, b) * smoothstep(.001, .006, vF.w); if (cover < .02) discard;
        vec3 V = normalize(uCam - vP), N = normalize(vec3(vN.x, .15, vN.y)), S = vec3(-vN.y, 0., vN.x); N *= dot(N, V) < 0. ? -1. : 1.; float fine = vnoise(vec2(vF.x * 95., q.y * .45)), loose = smoothstep(0., .25, vF.y);
        N = normalize(N + S * ((sheet(q + vec2(.3, 0.)) - b) * 1.5 + (vnoise(vec2(vF.x * 95. + .4, q.y * .45)) - fine) * .9) + vec3(0., 1., 0.) * (sheet(q + vec2(0., .4)) - b)); float nv = max(.02, dot(N, V)), F = .03 + .97 * pow(1. - nv, 4.), sun = sunWindow(vP);
        vec2 suv = gl_FragCoord.xy / uRes; vec3 nv3 = (vec4(N, 0.) * uCamW).xyz;
        medium(); vec3 through = uMixed > .5 ? waterT(.012) : vec3(1.);
        vec3 col = mix(texture2D(tC, clamp(suv - nv3.xy * .012 * loose, .001, .999)).rgb * mix(vec3(1.), TINT, gOwn) * through + BODY * gOwn * uAmb + murk(.012, 0., N, sun), textureLod(tEnv, reflect(-V, N), 1.).rgb, F);
        float white = clamp(smoothstep(.4, .85, b * .6 + fine * .5) * (.12 + .6 * loose) + (1. - smoothstep(.0, .35, cover)) * .25, 0., .8); vec3 lit = vec3(.66, .7, .7) * SHADE * uAmb * .34 + uSunColor * sun * .1;
        lit *= gFroth; white *= uMixed > .5 ? .35 + .65 * exp(-gCloud * .01) : 1.;
        col = mix(col, lit, white) + uSunColor * sun * pow(max(0., dot(N, normalize(V + SUN_L))), 120.) * .5;
        gl_FragColor = vec4(min(col, vec3(30.)), cover * mix(mix(.35, .85, max(loose * .6 + white * .5, F)), .97, 1. - min(through.b, through.r)));
        #ifdef LATHER
        gl_FragColor = mix(gl_FragColor, vec4(latherLit(N, sun, uAmb) * mix(.82, 1.05, b), cover), min(uLather, 1.));
        #endif
      }` }));
  m.frustumCulled = false; m.renderOrder = 2; return m;
}
