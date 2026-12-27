// A real mirror on a wall: the room drawn once more from behind it, water included.
import * as THREE from 'three';
import { ROOM, PROBE } from './config.js';
import { LITE } from './device.js';

const n = new THREE.Vector3(), p = new THREE.Vector3(), d = new THREE.Vector3(), up = new THREE.Vector3(), pl = new THREE.Plane(), v = new THREE.Vector4(), q = new THREE.Vector4();
const flip = (a, N) => a.addScaledVector(N, -2 * a.dot(N));

// Place camera m as the image of c behind the plane through `at` facing N, and clip whatever lies behind that plane.
export function reflect(c, m, at, N, gap) {
  m.position.copy(c.position).sub(at); flip(m.position, N).add(at);
  flip(c.getWorldDirection(d), N); flip(up.set(0, 1, 0).applyQuaternion(c.quaternion), N); m.up.copy(up); m.lookAt(d.add(m.position)); m.updateMatrixWorld();
  m.projectionMatrix.copy(c.projectionMatrix); pl.setFromNormalAndCoplanarPoint(N, at); pl.constant += gap; pl.applyMatrix4(m.matrixWorldInverse); v.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant);
  const e = m.projectionMatrix.elements; q.set((Math.sign(v.x) + e[8]) / e[0], (Math.sign(v.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); v.multiplyScalar(2 / v.dot(q));
  e[2] = v.x; e[6] = v.y; e[10] = v.z + 1; e[14] = v.w; m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
}

const vec = (a) => `vec3(${a.map((x) => x.toFixed(3)).join(', ')})`;
// Without a drawing of its own (phones, reflections in the water) it shows the photograph the room is lit with, fitted to the walls.
export const glassMaterial = () => new THREE.ShaderMaterial({
  uniforms: { tG: { value: null }, tEnv: { value: null }, uVP2: { value: new THREE.Matrix4() }, uOn: { value: 0 } },
  vertexShader: 'varying vec3 vP, vN; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform sampler2D tG; uniform samplerCube tEnv; uniform mat4 uVP2; uniform float uOn; varying vec3 vP, vN;
    void main(){ vec3 c; if (uOn > .5) { vec4 s = uVP2 * vec4(vP, 1.); c = texture2D(tG, s.xy / s.w * .5 + .5).rgb; }
      else { vec3 R = reflect(normalize(vP - cameraPosition), normalize(vN)), t = max((${vec([ROOM.x0, 0, ROOM.z0])} - vP) / R, (${vec([ROOM.x1, ROOM.h, ROOM.z1])} - vP) / R); c = textureLod(tEnv, vP + R * min(t.x, min(t.y, t.z)) - ${vec(PROBE)}, 0.).rgb; }
      gl_FragColor = vec4(min(c, vec3(30.)) * vec3(.9, .93, .92), 1.); }`,
});

export class Glass {
  // waters: the surfaces of the main view as [mesh, on()], drawn here in a plainer way
  constructor(mesh, camera, waters, uniforms, head) {
    this.mesh = mesh; this.cam = new THREE.PerspectiveCamera(); this.vp = new THREE.Matrix4(); this.box = new THREE.Box3().setFromObject(mesh); this.view = new THREE.Frustum();
    this.at = mesh.getWorldPosition(new THREE.Vector3()); this.N = new THREE.Vector3(0, 0, 1).transformDirection(mesh.matrixWorld);
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }); this.u = mesh.material.uniforms; this.u.tG.value = this.rt.texture; this.u.uVP2.value = this.vp; this.on = false;
    mesh.onBeforeRender = (r, s, cam) => { this.u.uOn.value = this.on && cam === camera ? 1 : 0; mesh.material.uniformsNeedUpdate = true; };
    this.scene = new THREE.Scene(); this.uCam = { value: this.cam.position };
    this.waters = waters.map(([m, on]) => {
      const w = new THREE.Mesh(m.geometry, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, defines: m.material.defines, uniforms: { ...m.material.uniforms, ...uniforms, uVP: { value: this.vp }, uCam: this.uCam, tEnv: this.u.tEnv }, vertexShader: m.material.vertexShader,
        fragmentShader: head + /* glsl */`varying vec3 vP; uniform samplerCube tEnv;
          #ifdef CUP
          uniform vec4 uRing; uniform vec3 uCup;
          #endif
          void main(){
            #ifdef CUP
            if (ringK(vP.xz, uRing, uCup.x) > .9) discard;
            #endif
            vec4 w = texture2D(uWater, floodUV(vP.xz)); if (w.w < .002) discard; vec3 V = normalize(uCam - vP), N = normalize(vec3(-w.x, 1., -w.y)); float F = .02 + .98 * pow(1. - max(.03, abs(dot(N, V))), 5.), foam = 1. - exp(-texture2D(uAux, floodUV(vP.xz)).z), sun = sunWindow(vP);
            soak(vP); float solid = 1. - exp(-(gCloud + (uMixed > .5 ? dot(gSigma, vec3(.33)) : 0.)) * w.w);
            vec3 c = mix(gScatter * AMB * uAmb * 1.2 + murk(w.w, 0., N, sun), textureLod(tEnv, reflect(-V, N), 1.).rgb, F) + foam * gFroth * (vec3(.6, .64, .64) * SHADE * uAmb * .3 + uSunColor * sun * .05); gl_FragColor = vec4(c, clamp(F + foam * .6 + max((1. - exp(-w.w * 1.2)) * .6, solid), 0., 1.)); }` }));
      w.frustumCulled = false; this.scene.add(w); return [w, on];
    });
  }
  resize(w, h) { this.rt.setSize(Math.round(w * 0.8), Math.round(h * 0.8)); }

  render(r, scene, camera) {
    this.on = false; if (LITE) return;
    p.copy(camera.position).sub(this.at); if (p.dot(this.N) < 0.02) return;
    this.view.setFromProjectionMatrix(this.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); if (!this.view.intersectsBox(this.box)) return;
    // only the part of the screen the mirror covers
    let a = 1, b = -1, c = 1, e = -1; for (let i = 0; i < 8; i++) { q.set(i & 1 ? this.box.max.x : this.box.min.x, i & 2 ? this.box.max.y : this.box.min.y, i & 4 ? this.box.max.z : this.box.min.z, 1).applyMatrix4(this.vp); if (q.w < 0.05) { a = c = -1; b = e = 1; break; } a = Math.min(a, q.x / q.w); b = Math.max(b, q.x / q.w); c = Math.min(c, q.y / q.w); e = Math.max(e, q.y / q.w); }
    reflect(camera, this.cam, this.at, this.N, -0.004); this.vp.multiplyMatrices(camera.projectionMatrix, this.cam.matrixWorldInverse);
    const { width: W, height: H } = this.rt, X = (t) => Math.min(1, Math.max(0, t * 0.5 + 0.5)), x0 = Math.floor(X(-b) * W) - 2, y0 = Math.floor(X(c) * H) - 2;   // a mirror image has left and right swapped
    this.rt.scissorTest = true; this.rt.scissor.set(Math.max(0, x0), Math.max(0, y0), Math.ceil((X(-a) - X(-b)) * W) + 4, Math.ceil((X(e) - X(c)) * H) + 4);
    this.mesh.visible = camera.visible = false; r.setRenderTarget(this.rt); r.clear(); r.render(scene, this.cam); camera.visible = true;   // the hose is held by the camera, and nobody else is in the mirror
    for (const [w, on] of this.waters) w.visible = on(); r.render(this.scene, this.cam); this.mesh.visible = true; this.on = true;
  }
}
