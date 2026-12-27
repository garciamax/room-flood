// Uniforms and GLSL shared by every material that has to know about the water.
import * as THREE from 'three';
import { DOMAIN, SUN, NX, NZ, ROOM, DOOR, LIGHT, LIQUID } from './config.js';
import { SUN_THROUGH } from './opening.js';
import { BASIN_GLSL } from './basins.js';
import { TABLE, LAYER, TOP } from './blend.js';

const g = (n) => Number(n).toFixed(4);
const L = new THREE.Vector3(...SUN).normalize();

export const U = {
  uWater: { value: null },                 // hi-res: gradient.xy, surface, depth
  uAux: { value: null },                   // sim-res: surface, depth, foam, wet line
  uFlow: { value: null },                  // sim-res: velocity.xy
  uWater2: { value: null }, uAux2: { value: null },   // the same two for the insides of baths and sinks
  uCaustic: { value: null },
  uSunShadow: { value: new THREE.Matrix4() },
  uSunColor: { value: new THREE.Color(1, 0.88, 0.72).multiplyScalar(17) },
  uSigma: { value: new THREE.Vector3(...(LIGHT.sigma ?? [0.42, 0.13, 0.11])) },
  uScatter: { value: new THREE.Color(...(LIGHT.scatter ?? [0.05, 0.115, 0.105])) },
  uTime: { value: 0 },
  uMix: { value: null }, uMixed: { value: 0 },        // what is in the water, and whether anything is; see blend.js
  uLiqA: { value: TABLE.a }, uLiqB: { value: TABLE.b }, uLiqC: { value: TABLE.c }, uLiqF: { value: TABLE.f },
};
const CLEAN = { colour: { value: new THREE.Vector4(0, 0, 0, 0) }, line: { value: new THREE.Vector4(0, 0, 0, 0) } };

export const COMMON = /* glsl */`
#define FLOOD
uniform sampler2D uWater, uAux, uFlow, uCaustic;
uniform vec3 uSunColor, uSigma, uScatter;
uniform float uTime;
const vec3 SUN_L = vec3(${g(L.x)}, ${g(L.y)}, ${g(L.z)});
const vec3 SUN_W = vec3(${g(L.x / 1.333)}, ${g(Math.sqrt(1 - (L.x * L.x + L.z * L.z) / 1.7769))}, ${g(L.z / 1.333)}); // refracted, still pointing at the light
#define PLAN(uv) ((uv) * vec2(${g(DOMAIN.w)}, ${g(DOMAIN.d)}) + vec2(${g(DOMAIN.x)}, ${g(DOMAIN.z)}))
vec2 floodUV(vec2 xz){ return clamp((xz - vec2(${g(DOMAIN.x)}, ${g(DOMAIN.z)})) / vec2(${g(DOMAIN.w)}, ${g(DOMAIN.d)}), vec2(${g(0.5 / NX)}, ${g(0.5 / NZ)}), vec2(${g(1 - 0.5 / NX)}, ${g(1 - 0.5 / NZ)})); }
${BASIN_GLSL}
// Fraction of the sun visible from p through the opening.
float sunWindow(vec3 p){
  if (p.x > ${g(ROOM.x1)}) return 0.0;
  ${SUN_THROUGH.trim()}
}
float causticAt(vec2 xz, float depth){
  float c = texture2D(uCaustic, floodUV(xz)).r;
  return mix(1.0, c, smoothstep(0.0, 0.22, depth));
}
const vec3 TINT = vec3(${LIQUID.tint.map(g)}), BODY = vec3(${LIQUID.body.map(g)}), WHITE = vec3(${LIQUID.white.map(g)}), SHADE = vec3(${LIQUID.shade.map(g)});   // of drops, and of foam
// The medium light goes through now. Call clearWater, soak or soakPath before waterT and murk.
uniform highp sampler2DArray uMix; uniform float uMixed; uniform mat4 uLiqA[2], uLiqB[2], uLiqC[2], uLiqF[2];
vec3 gSigma, gScatter, gBody, gFroth; float gCloud, gCalm, gOwn;       // gOwn: the share of the room's own liquid
void clearWater(){ gSigma = uSigma; gScatter = uScatter; gBody = vec3(0.); gFroth = WHITE; gCloud = gCalm = 0.; gOwn = 1.; }
void mix2(vec4 u, vec4 v){                             // the shares of liquids 1 to 4, and 5 to 7
  vec4 a = uLiqA[0] * u + uLiqA[1] * v, b = uLiqB[0] * u + uLiqB[1] * v; float w = max(0., 1. - dot(u, vec4(1.)) - dot(v, vec4(1.)));
  gSigma = uSigma * w + a.rgb; gScatter = uScatter * w; gCloud = a.a; gCalm = b.a; gOwn = w;
  gFroth = WHITE * w + (uLiqF[0] * u + uLiqF[1] * v).rgb; gBody = (uLiqC[0] * u + uLiqC[1] * v).rgb / max(gCloud, 1e-5);
}
void soakPath(vec3 a, vec3 b, int n){                  // the average of n places from a to b
  clearWater(); if (uMixed < .5) return;
  vec4 u = vec4(0.), v = vec4(0.);
  for (int i = 0; i < n; i++) {
    vec3 p = mix(a, b, (float(i) + .5) / float(n)); float l = mixLayer(p); vec2 uv = floodUV(p.xz);
    vec4 q = texture(uMix, vec3(uv, l)), r = texture(uMix, vec3(uv, l + 1.)); u += q * q; v += r * r;
  }
  mix2(u / float(n), vec4(v.xyz / float(n), 0.));
}
void soak(vec3 p){
  clearWater(); if (uMixed < .5) return;
  float l = mixLayer(p); vec2 uv = floodUV(p.xz); vec4 u = texture(uMix, vec3(uv, l)), v = texture(uMix, vec3(uv, l + 1.));
  mix2(u * u, vec4(v.xyz * v.xyz, 0.));
}
vec3 waterT(float len){ return exp(-(gSigma + gCloud) * len); }
vec4 stainOf(vec4 t){ vec3 c = t.rgb / max(t.a, .004); return vec4(c * c, t.a); }
// Splashes on the wall or ceiling this point belongs to, if it is within a hand's breadth of one.
vec4 wallStain(vec3 p){
  vec3 lo = vec3(${g(ROOM.x0)}, 0., ${g(ROOM.z0)}), hi = vec3(${g(ROOM.x1)}, ${g(TOP)}, ${g(ROOM.z1)}), k = clamp((p - lo) / (hi - lo), .003, .997);
  vec4 d = vec4(p.x - lo.x, hi.x - p.x, p.z - lo.z, hi.z - p.z); float m = min(min(d.x, d.y), min(d.z, d.w));
  if (m > .07) return p.y > ${g(ROOM.h - 0.07)} ? stainOf(texture(uMix, vec3(k.xz, ${g(LAYER.ceiling)}))) : vec4(0.);
  float s = m == d.x ? 0. : m == d.y ? 1. : m == d.z ? 2. : 3.;
  return stainOf(texture(uMix, vec3(s < 2. ? k.z : k.x, k.y, ${g(LAYER.walls)} + s)));
}
float hash12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash12(i), hash12(i+vec2(1,0)), f.x), mix(hash12(i+vec2(0,1)), hash12(i+vec2(1,1)), f.x), f.y); }
`;

// Teach a standard material about wetness, caustics, refracted sunlight and corners.
// shell: the outside of a vessel, which has nothing to do with the water in it.
export function floodify(mat, { porous = 0.45, grime = 0, shell = false } = {}) {
  if (mat.userData.flood || !mat.isMeshStandardMaterial) return mat;
  mat.userData.flood = true; mat.shadowSide = THREE.DoubleSide;
  mat.onBeforeCompile = function (s) {
    const coat = this?.userData?.coat ?? CLEAN;
    Object.assign(s.uniforms, U, { uCoat: coat.colour, uCoatLine: coat.line, uPorous: { value: porous }, uGrime: { value: grime }, uShell: { value: +shell } });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFloodW, vFloodL;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvFloodW = (modelMatrix * vec4(transformed, 1.0)).xyz; vFloodL = transformed * length(modelMatrix[0].xyz);');
    const lights = THREE.ShaderChunk.lights_fragment_begin
      .replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= fSunT;')
      .replace('vDirectionalShadowCoord[ i ] )', 'fShadow )');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${COMMON}\nvarying vec3 vFloodW, vFloodL; uniform vec4 uCoat, uCoatLine; uniform float uPorous, uGrime, uShell; uniform mat4 uSunShadow;`)
      .replace('#include <roughnessmap_fragment>', /* glsl */`#include <roughnessmap_fragment>
        vec3 fW = vFloodW; vec4 fA = uShell > .5 ? texture2D(uAux, floodUV(fW.xz)) : auxAt(fW);
        if (uGrime > 0.) {                             // slime up to an old water line, streaks above it
          vec2 gp = vec2(fW.x + fW.z, fW.y); float gn = vnoise(gp * vec2(2.3, 1.1)) * .55 + vnoise(gp * vec2(11., 3.)) * .3 + vnoise(fW.xz * 9. + fW.y * 14.) * .15;
          float gl = smoothstep(.55, -.35, fW.y - uGrime - (gn - .5) * .9), gs = smoothstep(.56, .8, vnoise(vec2(gp.x * 6., fW.y * .5)) * .7 + gn * .3);
          diffuseColor.rgb *= mix(vec3(1.), vec3(.30, .34, .20), gl * (.55 + .45 * gn)) * mix(1., .55, gs);
          roughnessFactor *= mix(1., .55, max(gl, gs * .7));
        }
        soak(fW);
        if (uMixed > .5) {                             // what other liquids left on the floor, the walls and the things
          float sn = vnoise(fW.xz * 23. + fW.y * 17.) * .6 + vnoise((fW.xy + fW.zz) * 61.) * .4; vec4 st = vec4(0.);
          vec2 suv = floodUV(fW.xz); float line = texture(uMix, vec3(suv, 1.)).a * ${g(TOP + 0.05)} - .05;
          if (uCoat.a > 0.) {
            float cn = vnoise(vFloodL.xz * 29. + vFloodL.y * 19.);
            st = vec4(uCoat.rgb, uCoat.a * smoothstep(.008, -.008, dot(fW, uCoatLine.xyz) - uCoatLine.w + (cn - .5) * .03)); sn = cn;
          } else {
            st = stainOf(texture(uMix, vec3(suv, ${g(LAYER.floor)}))); st.a *= smoothstep(.012, -.012, fW.y - line + (sn - .5) * .02);
            vec4 wl = wallStain(fW); if (wl.a > st.a) st = wl;
          }
          st.a = clamp(st.a + (sn - .5) * 2.4 * st.a * (1. - st.a), 0., 1.);
          diffuseColor.rgb = mix(diffuseColor.rgb, st.rgb, st.a);
        }
        float fDepth = fA.y > 0.0015 ? fA.x - fW.y : -1.0;
        float fUnder = smoothstep(-0.002, 0.004, fDepth);
        float fN = vnoise(fW.xz * 7. + fW.y * 5.) * .05 + vnoise((fW.xz + fW.yy) * 31.) * .015;
        float fWet = max(fUnder, smoothstep(-0.03, 0.02, fA.w + fN - .02 - fW.y) * step(-.5, fA.w));
        diffuseColor.rgb *= mix(vec3(1.), vec3(.62,.6,.58), fWet * uPorous * 1.6);
        roughnessFactor = mix(roughnessFactor, min(roughnessFactor, .16), fWet * .8 * (1. - fUnder));
        fDepth = max(fDepth, 0.0);
        vec3 fSunT = vec3(1.0); vec3 fP = fW; vec4 fShadow;
        if (fUnder > 0.0) {
          float t = fDepth / SUN_W.y; vec3 e = fW + SUN_W * t;
          fSunT = mix(vec3(1.), waterT(t) * causticAt(e.xz, fDepth) * .97, fUnder);
          fP = mix(fW, e - SUN_L * t, fUnder);
        }`)
      .replace('#include <lights_fragment_begin>', /* glsl */`
        vec3 fNw = inverseTransformDirection(normal, viewMatrix);
        fShadow = uSunShadow * vec4(fP + fNw * .012, 1.0);
        ${lights}
        // light bounced off the surface dances over walls and ceiling
        if (fUnder < 1.0 && fW.x < ${g(ROOM.x1)}) {
          vec2 wuv; float t = (fW.y - fA.x) / SUN_L.y; vec3 w = fW + vec3(SUN_L.x, -SUN_L.y, SUN_L.z) * t;
          float eta = topAux(w.xz).x; t = (fW.y - eta) / SUN_L.y; w = fW + vec3(SUN_L.x, -SUN_L.y, SUN_L.z) * t;
          vec4 wa = topAux(w.xz);
          if (w.z > ${g(ROOM.z0)} && t > 0.0 && wa.y > .002) {
            float c = texture2D(uCaustic, floodUV(w.xz)).r;
            float nl = max(0., dot(fNw, vec3(SUN_L.x, -SUN_L.y, SUN_L.z)));
            reflectedLight.directDiffuse += diffuseColor.rgb * uSunColor * (.045 * RECIPROCAL_PI * 2.2) * nl * sunWindow(vec3(w.x, eta, w.z)) * c * smoothstep(.002, .03, wa.y);
          }
        }`)
      .replace('#include <aomap_fragment>', /* glsl */`#include <aomap_fragment>
        vec3 fD0 = fW - vec3(${g(ROOM.x0)}, 0., ${g(ROOM.z0)}), fD1 = vec3(${g(ROOM.x1)}, ${g(ROOM.h)}, ${g(ROOM.z1)}) - fW;
        vec3 fO = pow(1. - clamp(min(fD0, fD1) / .8, 0., 1.), vec3(2.)) * (1. - abs(fNw)) * .32;
        vec3 fAmb = vec3((1. - fO.x) * (1. - fO.y) * (1. - fO.z)) * mix(vec3(1.), waterT(fDepth * 1.3), fUnder);
        if (fW.x > ${g(DOOR.x + 0.02)}) fAmb *= .25;
        reflectedLight.indirectDiffuse *= fAmb; reflectedLight.indirectSpecular *= fAmb * mix(1., .25, fUnder);`);
  };
  mat.customProgramCacheKey = () => 'flood';
  return mat;
}
