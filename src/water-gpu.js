// GPU half of the water: a fine wave equation for ripples, the combined normal map
// and the caustic map. All of it lives in floor-plan space.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { NX, NZ, DOMAIN, SPREAD, BASINS, LIQUID } from './config.js';
import { U, COMMON, LATHER, lathered } from './shared.js';
import { LITE } from './device.js';
import { LAYERS } from './filling.js';

export const RES = [NX, NZ].map((n) => n * (LITE ? 4 : 6));       // 1152 x 720, on phones 768 x 480
const long = (n) => Math.round((n * NX) / 192), deep = (n) => Math.round((n * NZ) / 120);
const GRAIN = `vec2(${(170 * SPREAD).toFixed(1)}, ${((106 * DOMAIN.d) / 6).toFixed(1)})`;
const quadV = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const MAXS = 2300;

const rt = (w, h, type = THREE.HalfFloatType, format = THREE.RGBAFormat) => new THREE.WebGLRenderTarget(w, h, { type, format, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });

export class WaterGPU {
  constructor(renderer, sim) {
    this.r = renderer; this.sim = sim;
    // Most phones cannot blend between the pixels of a 32-bit texture. There, materials
    // read a 16-bit copy and only the surface shape uses the exact values.
    const smooth = !LITE && renderer.extensions.has('OES_texture_float_linear');
    const tex = (a) => { const t = new THREE.DataTexture(a, NX, NZ, THREE.RGBAFormat, THREE.FloatType); t.magFilter = t.minFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter; t.needsUpdate = true; return t; };
    this.texA = tex(sim.texA); this.texB = tex(sim.texB);
    this.ping = rt(...RES, THREE.HalfFloatType, THREE.RGFormat); this.pong = this.ping.clone();
    this.combined = rt(...RES); this.caustic = rt(...(LITE ? [long(800), deep(500)] : [long(1200), deep(750)]), THREE.HalfFloatType, THREE.RedFormat); this.caustic.texture.generateMipmaps = true; this.caustic.texture.minFilter = THREE.LinearMipmapLinearFilter;
    U.uWater.value = this.combined.texture; U.uAux.value = this.texA; U.uFlow.value = this.texB; this.exact = { value: this.texA };
    this.maps = [this.texA, this.texB]; if (BASINS.length) { this.texC = tex(sim.texC); this.combined2 = this.combined.clone(); U.uWater2.value = this.combined2.texture; U.uAux2.value = this.texC; this.maps.push(this.texC); }
    if (!smooth) {
      this.half = this.maps.map(() => rt(NX, NZ)); if (this.texC) U.uAux2.value = this.half[2].texture; U.uAux.value = this.half[0].texture; U.uFlow.value = this.half[1].texture;
      this.copyM = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, depthTest: false, vertexShader: quadV, fragmentShader: 'uniform sampler2D t; void main(){ gl_FragColor = texelFetch(t, ivec2(gl_FragCoord.xy), 0); }' });
    }
    U.uCaustic.value = this.caustic.texture;

    this.stepM = new THREE.ShaderMaterial({
      uniforms: { ...U, uState: { value: null }, uDt: { value: 0 } }, depthTest: false, vertexShader: quadV,
      fragmentShader: COMMON + /* glsl */`
        varying vec2 vUv; uniform sampler2D uState; uniform float uDt;
        const vec2 px = 1. / vec2(${RES[0]}., ${RES[1]}.);
        float bed(vec2 uv){ return texture2D(uFlow, uv).z; }
        void main(){
          vec4 a = topAux(PLAN(vUv)); vec4 f = texture2D(uFlow, vUv);
          if (a.y < .002) { gl_FragColor = vec4(0.); return; }
          vec2 uv = vUv - f.xy * uDt / vec2(${DOMAIN.w.toFixed(3)}, ${DOMAIN.d.toFixed(3)});
          vec2 s = texture2D(uState, uv).rg; float lap = 0.;
          for (int i = 0; i < 4; i++) {
            vec2 o = i == 0 ? vec2(px.x, 0.) : i == 1 ? vec2(-px.x, 0.) : i == 2 ? vec2(0., px.y) : vec2(0., -px.y);
            lap += (bed(vUv + o) > a.x ? s.r : texture2D(uState, uv + o).r) - s.r;
          }
          float dx = ${(DOMAIN.w / RES[0]).toFixed(6)}, c2 = min(.30, a.y * 9.81);
          s.g += uDt * c2 * lap / (dx * dx);
          float turb = clamp(length(f.xy) * .5 + a.z * ${(0.7 / LIQUID.keep).toFixed(3)}, 0., 2.);
          float n = vnoise(vUv * ${GRAIN} + uTime * vec2(2.1, -1.7)) - vnoise(vUv * ${GRAIN} + 40. - uTime * vec2(1.6, 2.3));
          #ifdef MIXED                                 // what is thick has no fine ripples
          medium();
          s.g += n * uDt * (.006 + turb * .5) * (1. - gCalm);
          s.g *= exp(-uDt * (1.1 + gCalm * 30.)); s.r = (s.r + s.g * uDt) * exp(-uDt * (.55 + gCalm * 12.));
          #else
          s.g += n * uDt * (.006 + turb * .5);
          s.g *= exp(-uDt * 1.1); s.r = (s.r + s.g * uDt) * exp(-uDt * .55);
          #endif
          gl_FragColor = vec4(clamp(s, -.05, .05), 0., 1.);
        }` });

    this.combineM = new THREE.ShaderMaterial({
      uniforms: { ...U, uExact: this.exact, uState: { value: null } }, depthTest: false, vertexShader: quadV,
      fragmentShader: COMMON + LATHER + /* glsl */`
        varying vec2 vUv; uniform sampler2D uState, uExact;
        const vec2 px = 1. / vec2(${RES[0]}., ${RES[1]}.); const ivec2 N = ivec2(${NX}, ${NZ});
        vec4 W(float t){ float a = 1. - t; return vec4(a*a*a, 3.*t*t*t - 6.*t*t + 4., 3.*a*a*a - 6.*a*a + 4., t*t*t) / 6.; }
        vec4 D(float t){ float a = 1. - t; return vec4(-a*a, 3.*t*t - 4.*t, -(3.*a*a - 4.*a), t*t) / 2.; }
        void main(){
          vec2 p = vUv * vec2(N) - .5, f = fract(p); ivec2 b = ivec2(floor(p));
          vec4 wx = W(f.x), wy = W(f.y), dx = D(f.x), dy = D(f.y); vec3 r = vec3(0.);
          for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) {
            float e = texelFetch(uExact, clamp(b + ivec2(i-1, j-1), ivec2(0), N - 1), 0).x;
            r += e * vec3(wx[i] * wy[j], dx[i] * wy[j], wx[i] * dy[j]);
          }
          vec2 g = r.yz / ${(DOMAIN.w / NX).toFixed(4)};
          float h = texture2D(uAux, vUv).y; ivec2 ci = clamp(ivec2(vUv * vec2(N)), ivec2(0), N - 1);
          vec2 ac = texelFetch(uAux, ci, 0).xy; float hc = ac.y, bc = texelFetch(uFlow, ci, 0).z; if (hc > .0004 && ac.x >= bc) r.x = max(r.x, bc + min(hc, .012));  // keep sheets on top of step edges
          float l = texture2D(uState, vUv - vec2(px.x,0.)).r, R = texture2D(uState, vUv + vec2(px.x,0.)).r;
          float d = texture2D(uState, vUv - vec2(0.,px.y)).r, t = texture2D(uState, vUv + vec2(0.,px.y)).r;
          g += vec2(R - l, t - d) / ${(2 * DOMAIN.w / RES[0]).toFixed(6)} * smoothstep(.001, .03, h);
          #ifdef LATHER                                // it is never flat
          vec2 q = PLAN(vUv), fl = texture2D(uFlow, vUv).xy; const vec2 e = vec2(.012, 0.);
          float up = .09 * min(uLather, 1.) * smoothstep(0., .15, h), l0 = heapsAt(q, fl);
          g += up * vec2(heapsAt(q + e.xy, fl) - l0, heapsAt(q + e.yx, fl) - l0) / e.x; r.x += up * l0;   // only up: below the level the walls look wet
          if (uStripe.a > 0.) {
            vec2 D = 1. / vec2(${DOMAIN.w.toFixed(3)}, ${DOMAIN.d.toFixed(3)});
            float v0 = texture2D(uFlow, vUv).a, vx = texture2D(uFlow, vUv + e.xy * D).a, vy = texture2D(uFlow, vUv + e.yx * D).a;
            float wide = .5 / max(length(vec2(vx, vy) - v0) / e.x, 1.);
            float high = .22 * wide * smoothstep(.03, .09, wide) * smoothstep(0., .12, h), r0 = ropes(v0, q);
            g += high * vec2(ropes(vx, q + e.xy) - r0, ropes(vy, q + e.yx) - r0) / e.x; r.x += high * r0;
            // Its rim, smoother than the cells it is counted in, and round down to the floor. What stands higher is a wall.
            float in4 = 0., deep = 0.;
            for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) {
              ivec2 n = clamp(b + ivec2(i-1, j-1), ivec2(0), N - 1);
              float hn = texelFetch(uExact, n, 0).y; deep = max(deep, hn);
              if (hn > .004 || texelFetch(uFlow, n, 0).z > max(r.x - .01, bc + .06)) in4 += wx[i] * wy[j];
            }
            if (bc < r.x + .06) {                      // not in a wall, which would be covered up to its top
            h = in4 < .18 ? 0. : max(h, deep * min(in4, .5));
            r.x = mix(bc + .01, max(r.x, bc + .01), sqrt(smoothstep(.18, .9, in4)));   // above the unevenness of the floor
            g *= mix(.25, 1., smoothstep(.45, 1., in4));   // the steps of the cells would show as dents
            }
          }
          #endif
          gl_FragColor = vec4(clamp(g, -6., 6.), r.x + texture2D(uState, vUv).r, h);
        }` });

    if (this.texC) { const { vertexShader, fragmentShader, uniforms } = this.combineM; this.combine2 = new THREE.ShaderMaterial({ depthTest: false, vertexShader, fragmentShader, uniforms: { ...uniforms, uAux: U.uAux2, uExact: { value: this.texC } } }); }

    // splats: volume-neutral dimples stamped into the ripple field
    const sg = new THREE.BufferGeometry();
    this.sp = new THREE.BufferAttribute(new Float32Array(MAXS * 4), 4).setUsage(THREE.DynamicDrawUsage);
    sg.setAttribute('s', this.sp); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
    this.splatPts = new THREE.Points(sg, new THREE.ShaderMaterial({
      depthTest: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation,
      vertexShader: `attribute vec4 s; varying float a; void main(){ a = s.w; vec2 u = (s.xy - vec2(${DOMAIN.x.toFixed(3)}, ${DOMAIN.z.toFixed(3)})) / vec2(${DOMAIN.w.toFixed(3)}, ${DOMAIN.d.toFixed(3)});
        gl_Position = vec4(u * 2. - 1., 0., 1.); gl_PointSize = max(4., s.z * ${(RES[0] / DOMAIN.w * 4).toFixed(2)}); }`,
      fragmentShader: `varying float a; void main(){ vec2 p = (gl_PointCoord - .5) * 4.; float r = dot(p, p); if (r > 4.) discard; gl_FragColor = vec4(a * (1. - r) * exp(-r), 0., 0., 0.); }`,
    }));
    this.splatPts.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.splatPts); this.cam = new THREE.Camera();

    // caustics: refract a grid of light onto a plane, brightness = area compression
    const cg = new THREE.PlaneGeometry(1, 1, ...(LITE ? [long(340), deep(212)] : [long(560), deep(350)]));
    this.causticM = new THREE.ShaderMaterial({
      uniforms: { ...U, uD: { value: 0.5 } }, depthTest: false, side: THREE.DoubleSide, transparent: true,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: COMMON + /* glsl */`
        uniform float uD; varying vec2 vOld, vNew;
        void main(){
          vec2 g = topWater(PLAN(uv)).xy; vec3 n = normalize(vec3(-g.x, 1., -g.y));
          vec3 r = refract(-SUN_L, n, .75), r0 = -SUN_W; r.y = min(r.y, -.15);
          vec2 size = vec2(${DOMAIN.w.toFixed(3)}, ${DOMAIN.d.toFixed(3)});
          vOld = uv * size; vNew = vOld + clamp(r.xz / -r.y - r0.xz / -r0.y, -1.5, 1.5) * uD;
          gl_Position = vec4(vNew / size * 2. - 1., 0., 1.);
        }`,
      fragmentShader: /* glsl */`varying vec2 vOld, vNew;
        float A(vec2 a, vec2 b){ return abs(a.x * b.y - a.y * b.x); }
        void main(){ float c = A(dFdx(vOld), dFdy(vOld)) / max(1e-9, A(dFdx(vNew), dFdy(vNew))); gl_FragColor = vec4(min(c, 9.), 0., 0., 1.); }` });
    const m = new THREE.Mesh(cg, this.causticM); m.frustumCulled = false; this.cScene = new THREE.Scene(); this.cScene.add(m);
    this.fsq = new FullScreenQuad();
  }

  pass(m, target) { this.fsq.material = m; this.r.setRenderTarget(target); this.fsq.render(this.r); }

  tint() {
    const { filling } = this.sim, { on, stained } = filling; U.uMixed.value = on ? 1 : 0; U.uStained.value = stained ? 1 : 0; U.uLather.value = 0;
    if (on) {
      const { sigma, cloud, body, calm, scatter, own, froth, lather, stripe } = filling.look(); U.uLather.value = lather; U.uStripe.value.set(...stripe);
      U.uLiqA.value.set(...sigma, cloud); U.uLiqB.value.set(...body, calm); U.uLiqC.value.set(...scatter, own); U.uLiqF.value.set(...froth);
      // The ripples get a shader of their own too. One with a switch will not do: the noise in it comes out different
      // after the smallest change to it, and with it all the light under water.
      const { vertexShader, fragmentShader, uniforms } = this.stepM;
      this.stepMixed ??= new THREE.ShaderMaterial({ depthTest: false, vertexShader, fragmentShader, uniforms, defines: { MIXED: 1 } });
    }
    // Until there is a stain, a single empty pixel stands in. Made here and not at the start: three.js draws a
    // random number for every texture, and the rooms, built after this class, would get other patterns.
    if (!stained) {
      if (!this.blank) { this.blank = new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1); this.blank.needsUpdate = true; }
      U.uStain.value = this.blank; return;
    }
    if (!this.stain) {
      this.stain = new THREE.DataArrayTexture(filling.data, NX, NZ, LAYERS); this.stain.magFilter = this.stain.minFilter = THREE.LinearFilter;
      this.stain.unpackAlignment = 4; this.stain.needsUpdate = true;
    } else if (filling.dirty.size) { for (const l of filling.dirty) this.stain.addLayerUpdate(l); this.stain.needsUpdate = true; }
    filling.dirty.clear(); U.uStain.value = this.stain;
  }

  update(dt, splats) {
    this.tint();
    const { r } = this, auto = r.autoClear;
    for (const t of this.maps) t.needsUpdate = true;
    r.autoClear = false;
    if (this.half) this.maps.forEach((t, i) => { this.copyM.uniforms.t.value = t; this.pass(this.copyM, this.half[i]); });
    // In a dry room all these maps are empty and nobody looks at them. Once more after the last water is gone, then rest.
    const dry = !this.sim.hasWater && !this.texC, rest = dry && this.dry; this.dry = dry;
    if (rest) { for (const S of splats) S.length = 0; r.autoClear = auto; r.setRenderTarget(null); return; }
    let n = 0; const a = this.sp.array;
    for (const S of splats) { for (let i = 0; i + 3 < S.length && n < MAXS; i += 4) { a.set([S[i], S[i + 1], S[i + 2], S[i + 3]], n * 4); n++; } S.length = 0; }
    if (n) {
      this.sp.clearUpdateRanges(); this.sp.addUpdateRange(0, n * 4); this.sp.needsUpdate = true; this.splatPts.geometry.setDrawRange(0, n);
      r.setRenderTarget(this.ping); r.render(this.scene, this.cam);
    }
    const k = Math.min(4, Math.max(1, Math.ceil(dt * (LITE ? 80 : 120))));
    for (let i = 0; i < k; i++) {
      this.stepM.uniforms.uDt.value = dt / k; this.stepM.uniforms.uState.value = this.ping.texture;
      this.pass(U.uMixed.value ? this.stepMixed : this.stepM, this.pong); [this.ping, this.pong] = [this.pong, this.ping];
    }
    this.combineM.uniforms.uState.value = this.ping.texture; this.pass(U.uLather.value ? lathered(this.combineM) : this.combineM, this.combined); if (this.combine2) { this.combine2.uniforms.uState = this.combineM.uniforms.uState; this.pass(this.combine2, this.combined2); }
    this.causticM.uniforms.uD.value = Math.min(1.1, Math.max(0.12, this.sim.meanDepth));
    r.setRenderTarget(this.caustic); r.setClearColor(0, 0); r.clear(); r.render(this.cScene, this.cam);
    r.setRenderTarget(null); r.autoClear = auto;
  }

  clear() { for (const t of [this.ping, this.pong]) { this.r.setRenderTarget(t); this.r.setClearColor(0, 0); this.r.clear(); } this.r.setRenderTarget(null); }
}
