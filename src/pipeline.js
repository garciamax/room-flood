// Frame: mirror view -> opaque scene -> ambient occlusion -> water -> droplets -> bloom -> grade.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { DOMAIN, DOOR, LIGHT, BASINS, ROOM, PROBE, LIQUID } from './config.js';
import { AIR_SHAFT } from './opening.js';
import { U, COMMON, LATHER, lathered } from './shared.js';
import { patch, cupUniforms, CUP_CLIP, curtain } from './basins.js';
import { reflect, Glass } from './glass.js';
import { LITE } from './device.js';
import { Shadows } from './shadows.js';

const quadV = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const P0 = new THREE.Vector3(), UP = new THREE.Vector3();
const HF = THREE.HalfFloatType, AO = LITE ? 8 : 14, MIRROR = LITE ? 0.45 : 0.6;

const CAM = /* glsl */`
uniform mat4 uProjInv, uCamW, uVP; uniform vec3 uCam; uniform vec2 uRes; uniform float uAmb;
vec3 worldAt(vec2 uv, float d){ vec4 v = uProjInv * vec4(vec3(uv, d) * 2. - 1., 1.); return (uCamW * vec4(v.xyz / v.w, 1.)).xyz; }
const vec3 AMB = vec3(.62, .70, .74);
// What a cloudy liquid shows of itself over a distance, deep metres under a surface facing n.
vec3 murk(float len, float deep, vec3 n, float sun){
  if (gCloud <= 0.) return vec3(0.);
  vec3 lit = vec3(.68, .72, .72) * SHADE * uAmb * .62 * (.55 + .45 * n.y) * exp(-gSigma * deep * .06);
  lit += uSunColor * sun * max(0., dot(n, SUN_L)) * .12 * exp(-(gSigma + gCloud * .1) * deep);
  return gBody * lit * (1. - exp(-gCloud * len));
}
// Light scattered towards the eye inside a water segment, including shafts of sun.
vec3 inscatter(vec3 a, vec3 b, float jitter, bool shafts){
  float len = length(b - a); vec3 T = waterT(len); vec3 s = gScatter * AMB * uAmb * (1. - exp(-1.5 * len));
  if (shafts) {
    vec3 acc = vec3(0.); const int N = ${LITE ? 9 : 18}; float ds = min(len, 6.) / float(N); vec3 d = (b - a) / max(len, 1e-4);
    for (int i = 0; i < N; i++) {
      float t = (float(i) + jitter) * ds; vec3 p = a + d * t; float dep = auxAt(p).x - p.y; if (dep < 0.) continue;
      vec3 e = p + SUN_W * (dep / SUN_W.y); float open = sunWindow(e); if (open <= 0.) continue;
      float c = textureLod(uCaustic, floodUV(e.xz), 2.5).r;
      acc += waterT(t + dep / SUN_W.y) * open * c * c;
    }
    s += acc * ds * uSunColor * gScatter * .16;
  }
  return s;
}
vec3 airShaft(vec3 a, vec3 b){${AIR_SHAFT}
}`;

export class Pipeline {
  constructor(renderer, scene, camera, sim, particles) {
    Object.assign(this, { r: renderer, scene, camera, sim, particles, fsq: new FullScreenQuad(), scale: 1 });
    this.shadows = new Shadows(scene); this.mirror = new THREE.PerspectiveCamera(); this.mirrorVP = new THREE.Matrix4(); this.mirrorY = 0;
    const depth = () => { const t = new THREE.DepthTexture(4, 4, THREE.FloatType); return t; };
    const mk = (o) => new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false, ...o });
    this.A = mk({ samples: 4, depthBuffer: true, depthTexture: depth() });
    this.refl = mk({ depthBuffer: true, samples: LITE ? 0 : 2 });
    const F32 = renderer.extensions.has('EXT_color_buffer_float') ? THREE.FloatType : HF;
    this.ao = mk({ format: THREE.RedFormat, type: THREE.UnsignedByteType });
    this.lit = mk();
    this.B = mk({ depthBuffer: true, depthTexture: depth() });
    this.pd = mk({ depthBuffer: true, format: THREE.RGFormat, type: F32, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.pd2 = mk({ format: THREE.RGFormat, type: F32, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.C = mk(); this.bloom = Array.from({ length: 5 }, () => mk());

    const cu = (this.cu = { uProjInv: { value: camera.projectionMatrixInverse }, uCamW: { value: camera.matrixWorld }, uVP: { value: new THREE.Matrix4() }, uCam: { value: camera.position }, uRes: { value: new THREE.Vector2() }, uAmb: { value: LIGHT.ambient }, uFrame: { value: 0 } });
    const tex = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));
    const fs = (uniforms, fragmentShader, extra) => new THREE.ShaderMaterial({ uniforms: { ...U, ...cu, ...uniforms }, vertexShader: quadV, fragmentShader: COMMON + CAM + 'varying vec2 vUv; uniform float uFrame;\n' + fragmentShader, depthTest: false, depthWrite: false, ...extra });

    this.aoM = fs({ ...tex({ tD: this.A.depthTexture }), uProj: { value: camera.projectionMatrix } }, /* glsl */`
      uniform sampler2D tD; uniform mat4 uProj;
      vec3 vp(vec2 uv){ uv = (floor(uv * uRes + .25) + .5) / uRes; float d = texture2D(tD, uv).r; vec4 v = uProjInv * vec4(vec3(uv, d) * 2. - 1., 1.); return v.xyz / v.w; }
      void main(){
        vec3 p = vp(vUv); if (p.z < -14.) { gl_FragColor = vec4(1.); return; }
        vec2 e = 1. / uRes; vec3 r = vp(vUv + vec2(e.x,0.)) - p, l = p - vp(vUv - vec2(e.x,0.)), t = vp(vUv + vec2(0.,e.y)) - p, b = p - vp(vUv - vec2(0.,e.y));
        vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b));
        float R = .5, rad = R * uProj[1][1] * .5 / -p.z, o = 0., ph = 6.283 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
        for (int i = 0; i < ${AO}; i++) {
          float k = (float(i) + .5) / ${AO}., a = ph + float(i) * 2.399963; vec2 u = vUv + vec2(cos(a) * uRes.y / uRes.x, sin(a)) * rad * k;
          vec3 v = vp(u) - p; float vv = dot(v, v), vn = dot(v, n) - .012 + p.z * .0015;
          o += max(0., vn) / (vv + .01) * pow(max(0., 1. - vv / (R * R)), 1.5);
        }
        gl_FragColor = vec4(clamp(1. - o * ${(1.68 / AO).toFixed(3)}, 0., 1.));
      }`);

    this.litM = fs(tex({ tC: this.A.texture, tD: this.A.depthTexture, tAO: this.ao.texture }), /* glsl */`
      uniform sampler2D tC, tD, tAO;
      float lz(float d){ vec4 v = uProjInv * vec4(0., 0., d * 2. - 1., 1.); return v.z / v.w; }
      void main(){
        float z = lz(texture2D(tD, vUv).r), s = 0., w = 0.; vec2 e = 2. / uRes;
        for (int j = -2; j < 2; j++) for (int i = -2; i < 2; i++) { vec2 u = vUv + (vec2(i, j) + .5) * e; float k = 1. / (.02 + abs(lz(texture2D(tD, u).r) - z)); s += texture2D(tAO, u).r * k; w += k; }
        gl_FragColor = vec4(min(texture2D(tC, vUv).rgb, vec3(14.)) * mix(.12, 1., s / w), 1.);
      }`);

    // Base layer: scene colour plus whatever medium the camera is looking through.
    this.baseM = fs(tex({ tC: this.lit.texture, tD: this.A.depthTexture }), /* glsl */`
      uniform sampler2D tC, tD;
      void main(){
        float d = texture2D(tD, vUv).r; vec3 c = texture2D(tC, vUv).rgb, P = worldAt(vUv, d), N = worldAt(vUv, 0.);
        float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy + uFrame * 5.588, vec2(.06711056, .00583715))));
        vec4 w = topWater(N.xz);
        medium();
        if (w.w > .01 && N.y < w.z) c = c * waterT(length(P - uCam)) + inscatter(uCam, P, j, true) + murk(length(P - uCam), w.z - uCam.y, vec3(0., 1., 0.), sunWindow(vec3(uCam.x, w.z, uCam.z)));
        else c += airShaft(uCam, P);
        gl_FragColor = vec4(c, 1.); gl_FragDepth = d;
      }`, { depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth });

    const geo = new THREE.PlaneGeometry(1, 1, ...(LITE ? [288, 180] : [480, 300]));
    this.waterM = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { ...U, ...cu, ...tex({ tC: this.lit.texture, tD: this.A.depthTexture, tR: this.refl.texture, tEnv: null }), uMirror: { value: this.mirrorVP }, uMirrorY: { value: 0 } },
      vertexShader: COMMON + /* glsl */`
        uniform mat4 uVP; varying vec3 vP;
        void main(){ vP = vec3(uv.x * ${DOMAIN.w.toFixed(3)} + ${DOMAIN.x.toFixed(3)}, texture2D(uWater, uv).z, uv.y * ${DOMAIN.d.toFixed(3)} + ${DOMAIN.z.toFixed(3)}); gl_Position = uVP * vec4(vP, 1.); }`,
      fragmentShader: COMMON + LATHER + CAM + /* glsl */`
        uniform sampler2D tC, tD, tR; uniform samplerCube tEnv; uniform mat4 uMirror; uniform float uFrame, uMirrorY; varying vec3 vP;
        vec2 proj(mat4 m, vec3 p){ vec4 c = m * vec4(p, 1.); return c.xy / c.w * .5 + .5; }
        // Near the screen edge there is nothing further out to refract, so ease the offset off instead of smearing the last pixel.
        vec2 inside(vec2 a, vec2 b){ vec2 o = b - a, d = mix(a, 1. - a, step(0., o)); return clamp(a + o * min(vec2(1.), d / (2. * abs(o) + 1e-5)), .001, .999); }
        float foamTex(vec2 p){                           // bubbly cells, two scales
          float a = 0.; for (int o = 0; o < 2; o++) { vec2 q = p * (o == 0 ? ${(13 * LIQUID.grain).toFixed(1)} : ${(34 * LIQUID.grain).toFixed(1)}), i = floor(q), f = fract(q); float m = 1.;
            for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), r = g + vec2(hash12(i + g), hash12(i + g + 71.)) - f; m = min(m, dot(r, r)); }
            a += (o == 0 ? .6 : .4) * sqrt(m); } return a; }
        bool outdoors(vec2 q){ return any(lessThan(q, vec2(${ROOM.x0.toFixed(2)}, ${ROOM.z0.toFixed(2)}))) || any(greaterThan(q, vec2(${ROOM.x1.toFixed(2)}, ${ROOM.z1.toFixed(2)}))); }
        // What a ray from p meets on the walls of the room.
        vec3 onWalls(vec3 p, vec3 R){
          vec3 a = vec3(${[ROOM.x0, 0, ROOM.z0].map((v) => v.toFixed(2))}), b = vec3(${[ROOM.x1, ROOM.h, ROOM.z1].map((v) => v.toFixed(2))});
          vec3 t = max((a - p) / R, (b - p) / R);
          return textureLod(tEnv, p + R * min(t.x, min(t.y, t.z)) - vec3(${PROBE.map((v) => v.toFixed(2))}), 1.).rgb;
        }
        #ifdef CUP
        uniform vec4 uRing; uniform vec3 uCup;
        #endif
        void main(){
          #ifdef CUP
          ${BASINS.length ? CUP_CLIP : ''}
          #endif
          vec2 suv = gl_FragCoord.xy / uRes, fuv = floodUV(vP.xz); vec4 w = texture2D(uWater, fuv), ax = texture2D(uAux, fuv);
          if (w.w < .0006) discard;
          #ifdef LATHER                                // its edge is ragged, but for what has stripes
          if (uStripe.a <= 0. && w.w < .022 * min(uLather, 1.) * (vnoise(vP.xz * 9.) * .7 + vnoise(vP.xz * 31.) * .3)) discard;
          #endif
          vec3 V = uCam - vP; float dist = length(V); V /= dist;
          vec2 g = w.xy / (1. + dist * .06); vec3 n = normalize(vec3(-g.x, 1., -g.y));
          float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy + uFrame * 5.588, vec2(.06711056, .00583715))));
          bool below = gl_FrontFacing; if (below) n = -n;
          float nv = dot(n, V); if (nv < .03) { n = normalize(n + V * (.03 - nv)); nv = .03; }
          vec3 back = texture2D(tC, suv).rgb, col, R = reflect(-V, n);
          vec2 ruv = proj(uMirror, vP + R * (below ? 1.4 : 2.4)); vec2 cl = clamp(ruv, .002, .998);
          vec3 refl = mix(min(texture2D(tR, cl).rgb, vec3(30.)), textureLod(tEnv, R, 2.).rgb, smoothstep(0., .12, length(ruv - cl)));
          #ifdef CUP                                    // too high up for the mirror view: look it up on the walls of the room instead
          refl = onWalls(vP, R);
          #else                                         // a film on a worktop can ask for what the mirror view has only sky for: it looks in through the floor, and only inside the walls
          if (!below && vP.y > uMirrorY + .4) {
            vec3 P = vP + R * 2.4; float m = 2. * uMirrorY - uCam.y;
            vec2 q = mix(uCam.xz, P.xz, (uMirrorY - m) / max(P.y - m, .01));
            if (P.y < uMirrorY || outdoors(q)) refl = onWalls(vP, R);
          }
          #endif
          float sun = sunWindow(vP);
          if (!below) {
            float F = .02 + .98 * pow(1. - nv, 5.);
            vec3 T = refract(-V, n, .75); float reach = clamp(w.w / max(.12, -T.y), 0., 4.);
            vec2 uv2 = inside(suv, proj(uVP, vP + T * reach));
            vec3 Q = worldAt(uv2, texture2D(tD, uv2).r);
            if (Q.y > vP.y + .02 || dot(Q - vP, V) > 0.) {   // something floating is in the way: look just past its edge instead
              vec2 ok = suv, no = uv2; for (int i = 0; i < 8; i++) { vec2 m = (ok + no) * .5; vec3 q = worldAt(m, texture2D(tD, m).r); if (q.y > vP.y + .02 || dot(q - vP, V) > 0.) no = m; else ok = m; }
              vec2 d = (ok - suv) * uRes; float l = length(d); uv2 = suv + d / uRes * max(0., 1. - 4. / max(l, 1e-3)); Q = worldAt(uv2, texture2D(tD, uv2).r);
            }
            vec3 bg = texture2D(tC, uv2).rgb; float len = min(length(Q - vP), 7.);
            medium();
            col = bg * waterT(len) + inscatter(vP, vP + normalize(Q - vP) * len, j, w.w > .12) + murk(len, 0., n, sun);
            col = mix(col, refl, F);
            vec3 H = normalize(V + SUN_L); float nh = max(dot(n, H), 0.), a2 = .0009, dd = nh * nh * (a2 - 1.) + 1.;
            col += uSunColor * sun * min(a2 / (3.1416 * dd * dd), 90.) * .02 * max(0., dot(n, SUN_L));
          } else {
            vec3 T = refract(-V, n, 1.333); float F = 1.;
            if (dot(T, T) > .01) { float ct = dot(-n, T); F = .02 + .98 * pow(1. - clamp(ct, 0., 1.), 5.); }
            vec2 uv2 = inside(suv, proj(uVP, vP + T * 1.6)); vec3 bg = dot(T, T) > .01 ? texture2D(tC, uv2).rgb : vec3(0.);
            medium(); vec3 tir = refl * waterT(1.2) + gScatter * AMB * uAmb * .7 + murk(1.2, 0., vec3(0., 1., 0.), sun);
            col = mix(bg, tir, F);
          }
          // foam
          float cov = 1. - exp(-ax.z * 1.25); vec2 fl = texture2D(uFlow, fuv).xy;
          if (cov * 1.05 > .04 && w.w > .001) {         // below that there is none, and its bubbles cost more than all the rest here
          float t0 = fract(uTime * .8), t1 = fract(uTime * .8 + .5);
          float ft = mix(foamTex(vP.xz - fl * t0 * .5), foamTex(vP.xz + 3.7 - fl * t1 * .5), abs(t0 * 2. - 1.));
          ft = clamp(1.12 - ft * 1.3, 0., 1.); float foam = smoothstep(ft * .9 + .04, ft * .9 + .5, cov * 1.05) * smoothstep(.001, .012, w.w);
          vec3 fn = normalize(vec3(-w.x, 1.4, -w.y)); medium(); vec3 fc = vec3(.86, .9, .9) * (1.15 - ft * .55) * (vec3(.68, .72, .72) * SHADE * uAmb * .36 * (.55 + .45 * fn.y - .3 * fn.z) + uSunColor * sun * max(0., dot(fn, SUN_L)) * .12);
          fc *= gFroth;
          col = mix(col, below ? fc * .4 : fc, foam * mix(.92, ${LIQUID.cover.toFixed(3)}, gOwn));
          }
          #ifdef LATHER
          if (!below) {
            vec3 ln = normalize(vec3(-w.x, 1., -w.y)), t = turns();
            float wet = step(.001, uStripe.a), many = mix(3.5, 8., wet);   // with stripes: fresh, wet and with finer bubbles
            float cell = mix(foamTex((vP.xz - fl * t.x) * many), foamTex((vP.xz - fl * t.y) * many), t.z);
            float fine = smoothstep(5., 1., dist) * mix(1., ln.y * ln.y * ln.y, wet), dent = heapsAt(vP.xz, fl);
            vec3 lit = latherLit(ln, sun, uAmb) * mix(.84, 1.06, smoothstep(.25, .7, dent)) * (1. - mix(.24, .2, wet) * fine * smoothstep(.2, .7, cell));
            float band = wavy(texture2D(uFlow, fuv).a, vP.xz), fat = fwidth(band);
            if (wet > 0.) {
              lit *= striped(band, fat);
              float gl = pow(max(dot(ln, normalize(V + SUN_L)), 0.), 60.), rim = pow(1. - max(dot(ln, V), 0.), 4.);
              lit += uSunColor * sun * gl * .09 + vec3(.68, .72, .72) * uAmb * (rim * .22 + .1 * pow(max(ln.y, 0.), 30.) * gl);
            }
            col = mix(col, lit, min(uLather, 1.) * smoothstep(.001, .02, w.w));
          }
          #endif
          col += gScatter * ax.z * .16 * uAmb;           // entrained bubbles
          ${DOOR.lift || DOOR.dark ? `col *= mix(1., .22, smoothstep(0., .5, vP.x - ${DOOR.x.toFixed(1)}));   // no light reaches the passage` : ''}
          if (below) { medium(); col = col * waterT(dist) + inscatter(uCam, vP, j, true) + murk(dist, vP.y - uCam.y, vec3(0., 1., 0.), sun); } else col += airShaft(uCam, vP);
          gl_FragColor = vec4(mix(back, min(col, vec3(40.)), smoothstep(.0008, .005, w.w)), 1.);
        }` });
    this.water = new THREE.Mesh(geo, this.waterM); this.water.frustumCulled = false; this.wScene = new THREE.Scene(); this.wScene.add(this.water);
    this.cups = BASINS.map((B, i) => {
      const { side, vertexShader, fragmentShader, uniforms } = this.waterM, m = new THREE.ShaderMaterial({ side, vertexShader, fragmentShader, defines: { CUP: 1 }, uniforms: { ...uniforms, uWater: U.uWater2, uAux: U.uAux2, ...cupUniforms(B) } });
      const top = new THREE.Mesh(patch(B, DOMAIN, 0.015), m), fall = curtain(B, { ...U, ...cu, tC: this.waterM.uniforms.tC, tEnv: this.waterM.uniforms.tEnv }, COMMON + LATHER + CAM);
      top.frustumCulled = false; top.renderOrder = 1; this.wScene.add(top, fall); return { cup: sim.cups[i], top, fall, skin: m, sheet: fall.material };
    });

    // droplets
    const ig = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(2, 2); ig.index = q.index; ig.setAttribute('position', q.attributes.position);
    this.ib = new THREE.InstancedInterleavedBuffer(particles.d, 10, 1).setUsage(THREE.DynamicDrawUsage);
    ig.setAttribute('p', new THREE.InterleavedBufferAttribute(this.ib, 3, 0)); ig.setAttribute('v', new THREE.InterleavedBufferAttribute(this.ib, 3, 3)); ig.setAttribute('k', new THREE.InterleavedBufferAttribute(this.ib, 4, 6));
    this.ig = ig;
    const dropV = (mist) => /* glsl */`
      attribute vec3 p, v; attribute vec4 k; varying vec2 q; varying float vz, vr, vl; varying vec3 vW;
      void main(){ float mist = k.w;
        q = position.xy; vW = p; vec4 c = viewMatrix * vec4(p, 1.); vec3 vv = (viewMatrix * vec4(v, 0.)).xyz; float r = k.x * (.55 + .45 * smoothstep(.2, 1.4, -c.z)), s = length(vv.xy);
        vec2 a = s > .01 ? vv.xy / s : vec2(1., 0.); float st = ${mist ? '1. + min(s * .3, 2.)' : '1. + min(s * .75, 5.)'};
        vr = r; vl = clamp(k.y * 3., 0., 1.); bool skip = ${mist ? 'mist < .5' : 'mist > .5'};
        c.xy += (a * q.x * st + vec2(-a.y, a.x) * q.y) * r; vz = c.z;
        gl_Position = skip || c.z > -.3 ? vec4(2., 2., 2., 1.) : projectionMatrix * c;
      }`;
    this.dropM = new THREE.ShaderMaterial({ vertexShader: dropV(false), fragmentShader: `varying vec2 q; varying float vz, vr, vl; void main(){ float d = dot(q, q); if (d > 1.) discard; gl_FragColor = vec4(-vz - vr * sqrt(1. - d), vr, 0., 1.); }` });
    this.mistM = new THREE.ShaderMaterial({
      uniforms: { ...U, ...cu, tD: { value: this.B.depthTexture } }, vertexShader: dropV(true), transparent: true, depthTest: false, depthWrite: false,
      fragmentShader: COMMON + CAM + /* glsl */`uniform sampler2D tD; varying vec2 q; varying float vz, vr, vl; varying vec3 vW;
        void main(){ float d = dot(q, q); if (d > 1.) discard; vec2 uv = gl_FragCoord.xy / uRes; vec4 v = uProjInv * vec4(vec3(uv, texture2D(tD, uv).r) * 2. - 1., 1.);
          float soft = clamp((vz - v.z / v.w) / .05, 0., 1.), a = (1. - d) * (1. - d) * .34 * soft * vl;
          medium(); vec3 tone = mix(gFroth, gBody * 1.2, .5 * smoothstep(.1, .4, gCloud));
          gl_FragColor = vec4((vec3(.62, .64, .62) * SHADE * uAmb * .34 + uSunColor * sunWindow(vW) * .16) * tone, a); }` });
    this.drops = new THREE.Mesh(ig, this.dropM); this.drops.frustumCulled = false; this.dScene = new THREE.Scene(); this.dScene.add(this.drops);

    this.blurM = fs({ ...tex({ tP: null }), uDir: { value: new THREE.Vector2() }, uProj: { value: camera.projectionMatrix } }, /* glsl */`
      uniform sampler2D tP; uniform vec2 uDir; uniform mat4 uProj;
      void main(){ vec2 c = texture2D(tP, vUv).rg; if (c.r <= 0.) { gl_FragColor = vec4(0.); return; }
        float R = clamp(c.g * .9 * uProj[1][1] * .5 * uRes.y / c.r, 1., 14.), s = 0., w = 0., rs = 0.;
        for (int i = -7; i <= 7; i++) { float x = float(i) / 7.; vec2 d = texture2D(tP, vUv + uDir * x * R / uRes).rg; if (d.r <= 0.) continue;
          float dz = (d.r - c.r) / (c.g * 1.6), k = exp(-x * x * 2.5 - dz * dz); s += d.r * k; rs += d.g * k; w += k; }
        gl_FragColor = vec4(s / w, rs / w, 0., 1.); }`);

    this.compM = fs(tex({ tB: this.B.texture, tD: this.B.depthTexture, tP: this.pd.texture, tEnv: null }), LATHER + /* glsl */`
      uniform sampler2D tB, tD, tP; uniform samplerCube tEnv;
      vec3 vp(vec2 uv, float z){ vec4 v = uProjInv * vec4(uv * 2. - 1., 0., 1.); v.xyz /= v.w; return v.xyz * (z / -v.z); }
      void main(){
        vec3 c = texture2D(tB, vUv).rgb; vec2 p = texture2D(tP, vUv).rg; vec4 s = uProjInv * vec4(vec3(vUv, texture2D(tD, vUv).r) * 2. - 1., 1.);
        if (p.r > 0. && p.r < -s.z / s.w - .004) {
          vec2 e = 1. / uRes; vec3 o = vp(vUv, p.r);
          float r = texture2D(tP, vUv + vec2(e.x,0.)).r, l = texture2D(tP, vUv - vec2(e.x,0.)).r, t = texture2D(tP, vUv + vec2(0.,e.y)).r, b = texture2D(tP, vUv - vec2(0.,e.y)).r;
          vec3 dx = r > 0. && (l <= 0. || abs(r - p.r) < abs(l - p.r)) ? vp(vUv + vec2(e.x,0.), r) - o : l > 0. ? o - vp(vUv - vec2(e.x,0.), l) : vp(vUv + vec2(e.x,0.), p.r) - o;
          vec3 dy = t > 0. && (b <= 0. || abs(t - p.r) < abs(b - p.r)) ? vp(vUv + vec2(0.,e.y), t) - o : b > 0. ? o - vp(vUv - vec2(0.,e.y), b) : vp(vUv + vec2(0.,e.y), p.r) - o;
          vec3 n = normalize(cross(dx, dy)); if (n.z < 0.) n = -n;
          vec3 V = normalize(-o), W = (uCamW * vec4(o, 1.)).xyz, nw = mat3(uCamW) * n, vw = mat3(uCamW) * V;
          float nv = clamp(dot(n, V), 0., 1.), F = .05 + .95 * pow(1. - nv, 3.2); vec3 R = reflect(-vw, nw);
          vec3 bg = texture2D(tB, clamp(vUv - n.xy * .06 / max(.5, p.r), .001, .999)).rgb, env = textureLod(tEnv, R, 1.).rgb;
          float sun = sunWindow(W), nh = max(0., dot(nw, normalize(vw + SUN_L)));
          vec3 through = TINT, own = BODY * uAmb, pale = WHITE, glint = vec3(1.); medium();
          if (uMixed > .5) {                               // a stream is a few centimetres thick
            vec3 T = waterT(.03), tone = mix(gBody, T, exp(-gCloud * .03)) * .8;
            through = mix(T, TINT, gOwn); own = own * gOwn + murk(.03, 0., nw, sun); pale = mix(tone, WHITE, gOwn); glint = mix(tone, glint, gOwn);
          }
          vec3 d = mix(bg * through + own, env, F) + (vec3(.66, .7, .7) * pale * SHADE * uAmb * (.035 + .05 * max(0., nw.y)) + glint * uSunColor * sun * (.004 + .05 * (1. - nv))) + uSunColor * sun * pow(nh, 160.) * .8;
          #ifdef LATHER
          d = mix(d, latherLit(nw, sun, uAmb), min(uLather, 1.));
          #endif
          c = mix(c, d, .94);
        }
        gl_FragColor = vec4(c, 1.);
      }`);

    this.downM = fs({ ...tex({ tS: null }), uPx: { value: new THREE.Vector2() }, uKnee: { value: 0 } }, /* glsl */`uniform sampler2D tS; uniform vec2 uPx; uniform float uKnee;
      void main(){ vec3 s = vec3(0.); float W = 0.; for (int i = 0; i < 5; i++) { vec2 o = i == 4 ? vec2(0.) : vec2(i < 2 ? -1. : 1., i % 2 == 0 ? -1. : 1.); vec3 c = min(texture2D(tS, vUv + o * uPx).rgb, vec3(30.)); float l = max(c.r, max(c.g, c.b));
        if (uKnee > 0.) c *= max(0., l - uKnee) / max(l, 1e-4); float w = 1. / (1. + l * .4); s += c * w; W += w; } gl_FragColor = vec4(s / W, 1.); }`);
    this.upM = fs({ ...tex({ tS: null }), uPx: { value: new THREE.Vector2() } }, /* glsl */`uniform sampler2D tS; uniform vec2 uPx;
      void main(){ vec3 s = vec3(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) s += texture2D(tS, vUv + vec2(x, y) * uPx).rgb * float((2 - abs(x)) * (2 - abs(y))) / 16.; gl_FragColor = vec4(s, 1.); }`,
      { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });

    this.finalM = fs({ ...tex({ tC: this.C.texture, tB: this.bloom[0].texture }), uSub: { value: 0 }, uExp: { value: 1 }, uDrip: { value: 0 } }, /* glsl */`
      uniform sampler2D tC, tB; uniform float uSub, uExp, uDrip;
      vec3 aces(vec3 v){ v = mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777) * v; v = (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .432951) + .238081);
        return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602) * v, 0., 1.); }
      void main(){
        vec2 uv = vUv;
        if (uSub > 0.) uv += vec2(sin(vUv.y * 11. + uTime * 1.7), cos(vUv.x * 9. + uTime * 1.3)) * .0016 * uSub;
        if (uDrip > 0.) { vec2 q = vUv * vec2(uRes.x / uRes.y, 1.) * 7.; q.y += uTime * .25; vec2 i = floor(q), f = fract(q) - .5; float h = hash12(i); vec2 o = f - (vec2(h, fract(h * 17.)) - .5) * .6; float r = length(o * vec2(1.3, 1.)), a = smoothstep(.2, .02, r) * step(.62, h) * uDrip; uv -= o * a * .35; }
        vec3 c = texture2D(tC, uv).rgb + texture2D(tB, uv).rgb * .05; c *= uExp;
        vec2 v = vUv - .5; c *= 1. - dot(v, v) * .55; c = aces(c);
        c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c));
        c += (hash12(gl_FragCoord.xy + uFrame * 7.) - .5) * .012; gl_FragColor = vec4(c, 1.);
      }`);
  }

  // The mirror on the wall, if the room has one.
  setGlass(mesh) { mesh.material.uniforms.tEnv.value = this.waterM.uniforms.tEnv.value; this.glass = new Glass(mesh, this.camera, [[this.water, () => true], ...this.cups.map((c) => [c.top, () => !c.cup.sunk])], { uSigma: U.uSigma, uAmb: this.cu.uAmb }, COMMON + CAM); }

  setEnv(cube) { this.waterM.uniforms.tEnv.value = cube; this.compM.uniforms.tEnv.value = cube; }

  resize(w, h) {
    this.w = w = Math.max(64, Math.round(w)); this.h = h = Math.max(64, Math.round(h));
    for (const t of [this.A, this.lit, this.B, this.pd, this.pd2, this.C]) t.setSize(w, h);
    this.ao.setSize(w >> 1, h >> 1); this.refl.setSize(Math.round(w * MIRROR), Math.round(h * MIRROR));
    this.bloom.forEach((b, i) => b.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
    this.glass?.resize(w, h); this.cu.uRes.value.set(w, h);
  }

  pass(m, t) { this.fsq.material = m; this.r.setRenderTarget(t); this.fsq.render(this.r); }

  // Reflect the camera through the mean water plane and clip what lies on the far side.
  renderMirror(under) {
    const { camera: c, mirror: m, r } = this, y = this.mirrorY;
    reflect(c, m, P0.set(0, y, 0), UP.set(0, under ? -1 : 1, 0), 0.015); this.mirrorVP.multiplyMatrices(c.projectionMatrix, m.matrixWorldInverse);
    const hidden = [];
    this.scene.traverse((o) => { if (o.isMesh && o.visible && o.material?.transmission > 0) { o.visible = false; hidden.push(o); } });
    r.setRenderTarget(this.refl); r.clear(); r.render(this.scene, m);
    for (const o of hidden) o.visible = true;
  }

  render(dt) {
    const { r, camera, sim } = this;
    r.autoClear = false; this.scene.updateMatrixWorld(); this.cu.uVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.cu.uFrame.value = (this.cu.uFrame.value + 1) % 64;
    const o = {}; sim.sample(camera.position.x, camera.position.z, o); const under = o.h > 0.01 && camera.position.y < o.eta;
    const target = under ? o.eta : Math.max(0.004, sim.level); this.mirrorY += (target - this.mirrorY) * Math.min(1, dt * 12); this.waterM.uniforms.uMirrorY.value = this.mirrorY;
    const f = this.finalM.uniforms; f.uDrip.value = under ? 0 : Math.max(0, (this.was ? 1 : f.uDrip.value) - dt * 0.45); f.uSub.value = under ? 1 : 0; this.was = under; this.under = under;
    f.uExp.value += ((under ? LIGHT.under : LIGHT.exposure) - f.uExp.value) * Math.min(1, dt * 3);
    r.setClearColor(0, 1);
    // Everything is in its place now, for all the views of this frame. The first of them draws the shadows, if need be.
    // The mirror views leave out some things, and their shadows, so it matters whether there is one.
    const { shadowMap } = r; this.scene.matrixWorldAutoUpdate = false; shadowMap.autoUpdate = false;
    if (this.shadows.changed((sim.hasWater ? 1 : 0) + (this.glass?.on ? 2 : 0))) shadowMap.needsUpdate = true;
    if (sim.hasWater) this.renderMirror(under);
    if (this.glass) this.glass.render(r, this.scene, camera);
    r.setRenderTarget(this.A); r.clear(); r.render(this.scene, camera);
    shadowMap.autoUpdate = this.scene.matrixWorldAutoUpdate = true;
    this.pass(this.aoM, this.ao); this.pass(this.litM, this.lit);
    r.setRenderTarget(this.B); r.clear(); this.pass(this.baseM, this.B);
    for (const { cup, top, fall } of this.cups) { top.visible = !cup.sunk; fall.visible = cup.spill > 0.001; }
    const foamy = U.uLather.value > 0, as = (m) => (foamy ? lathered(m) : m);
    this.water.material = as(this.waterM); for (const c of this.cups) { c.top.material = as(c.skin); c.fall.material = as(c.sheet); }
    this.water.visible = sim.hasWater; r.render(this.wScene, camera);
    const n = this.particles.n; this.ig.instanceCount = n;
    if (n) {
      r.setRenderTarget(this.pd); r.setClearColor(0, 0); r.clear();
      this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, n * 10); this.ib.needsUpdate = true;
      this.drops.material = this.dropM; r.render(this.dScene, camera);
      const b = this.blurM.uniforms; b.tP.value = this.pd.texture; b.uDir.value.set(1, 0); this.pass(this.blurM, this.pd2);
      b.tP.value = this.pd2.texture; b.uDir.value.set(0, 1); this.pass(this.blurM, this.pd);
    }
    // Without drops the picture so far is the finished one.
    const C = n ? this.C : this.B; this.finalM.uniforms.tC.value = C.texture;
    if (n) { this.pass(as(this.compM), C); this.drops.material = this.mistM; r.setRenderTarget(this.C); r.render(this.dScene, camera); }
    const d = this.downM.uniforms, u = this.upM.uniforms; let src = C;
    this.bloom.forEach((b, i) => { d.tS.value = src.texture; d.uPx.value.set(1 / src.width, 1 / src.height); d.uKnee.value = i ? 0 : 0.9; this.pass(this.downM, b); src = b; });
    for (let i = this.bloom.length - 1; i > 0; i--) { const s = this.bloom[i]; u.tS.value = s.texture; u.uPx.value.set(1 / s.width, 1 / s.height); this.pass(this.upM, this.bloom[i - 1]); }
    this.pass(this.finalM, null);
  }
}
