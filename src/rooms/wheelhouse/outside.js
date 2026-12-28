// What the windows look out on: a ball round the room that shows sea and sky, worked out for every pixel from where
// it is seen, and the bow of the ship. The ship heaves a little, so the horizon moves.
import * as THREE from 'three';
import { SUN, WINDOW } from '../../config.js';
import { U } from '../../shared.js';
import { merge } from '../../shapes.js';
import { block, rod, upright } from '../../lean.js';

const [sx, sy, sz] = new THREE.Vector3(...SUN).normalize().toArray().map((v) => v.toFixed(4));

export const seaView = () => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { uTime: U.uTime },
  vertexShader: /* glsl */`
    varying vec3 vP;
    void main(){ vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
  fragmentShader: /* glsl */`
    uniform float uTime; varying vec3 vP;
    const vec3 S = vec3(${sx}, ${sy}, ${sz});
    float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= .5; } return s; }
    const vec3 HAZE = vec3(1.25, 1.38, 1.46);
    vec3 clear(vec3 d){
      float e = max(d.y, 0.), s = max(dot(d, S), 0.);
      return mix(HAZE, vec3(.2, .46, .95), 1. - exp(-e * 3.4)) + vec3(1., .8, .52) * (pow(s, 6.) * .55 + pow(s, 60.) * 1.2);
    }
    vec3 sky(vec3 d){
      vec2 p = d.xz / (max(d.y, 0.) + .16) * 1.15 + uTime * vec2(.002, .006);
      float a = fbm(p), b = fbm(p + S.xz * .22), c = smoothstep(.46, .72, a) * smoothstep(.0, .12, d.y);
      vec3 lit = mix(vec3(2.1, 2.05, 1.95), vec3(.78, .87, .98), smoothstep(.4, .8, b));
      return mix(clear(d), lit, c * .92);
    }
    // Height of the sea. Small waves are left out where they would be finer than a pixel.
    float sea(vec2 p, float far){
      vec2 q = p + vec2(0., -uTime * 3.2); float h = 0.;
      h += .55 * noise(q * vec2(.05, .11) + uTime * .12) + .26 * noise(q * vec2(.16, .3) - uTime * .2) * exp(-far * .004);
      h += .12 * noise(q * vec2(.5, .85) + uTime * .5) * exp(-far * .012) + .045 * noise(q * vec2(1.7, 2.4) - uTime * .9) * exp(-far * .03);
      return h + .016 * noise(q * 6.1 + uTime * 1.6) * exp(-far * .07);
    }
    void main(){
      vec3 d = normalize(vP - cameraPosition);
      d.y += d.z * (.011 * sin(uTime * .55)) + d.x * (.009 * sin(uTime * .37 + 1.)) ; d = normalize(d);
      if (d.y > -.0008) { gl_FragColor = vec4(sky(normalize(vec3(d.x, max(d.y, .0), d.z))), 1.); return; }
      float far = min(6.5 / -d.y, 6000.), e = .05 + far * .004; vec2 p = cameraPosition.xz + d.xz * far;
      float h = sea(p, far); vec2 g = vec2(sea(p + vec2(e, 0.), far) - h, sea(p + vec2(0., e), far) - h) / e;
      vec3 n = normalize(vec3(-g.x * 1.5, 1., -g.y * 1.5)), r = reflect(d, n); r.y = abs(r.y);
      float f = .02 + .98 * pow(1. - max(dot(n, -d), 0.), 5.); f = min(f, .75);
      vec3 col = mix(vec3(.012, .1, .14) + vec3(.02, .16, .15) * smoothstep(.45, .85, h), clear(normalize(r)), f);
      float rough = 1. - exp(-far * .02);
      col += vec3(1., .86, .62) * pow(max(dot(normalize(r), S), 0.), mix(220., 26., rough)) * mix(9., 1.1, rough);
      float cap = smoothstep(.6, .78, h + .25 * (noise(p * 1.3 + vec2(0., -uTime * 4.)) - .5)) * smoothstep(.45, .75, noise(p * vec2(.35, 1.1) + vec2(0., -uTime * 3.6)));
      col = mix(col, vec3(1.5, 1.55, 1.55), cap * .7 * exp(-far * .006));
      gl_FragColor = vec4(mix(col, HAZE, 1. - exp(-far * .0011)), 1.);
    }`,
});

export function addSea(scene, view) {
  const ball = new THREE.Mesh(new THREE.SphereGeometry(48, 48, 32), view);
  ball.position.set(0.7, 1.4, 0); scene.add(ball);
}

// The foredeck, from the front of the wheelhouse to the stem. It lies lower than the floor in here.
export function addBow(scene, { deck, wood, white, iron }) {
  const mid = (WINDOW.x0 + WINDOW.x1) / 2, from = -2.6, L = 14.5, W = 3.7, n = 28;
  const wide = (t) => W * (1 - t ** 2.6) ** 0.8, high = (t) => -1.55 + 0.75 * t ** 2;   // half its width, and its sheer
  const pos = [], uv = [], ix = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, z = from - L * t;
    for (const s of [-1, 1]) { pos.push(mid + s * wide(t), high(t), z); uv.push(z * 0.5, s * wide(t) * 0.5); }
    if (i < n) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const floor = new THREE.Mesh(g, deck); floor.receiveShadow = true; scene.add(floor);
  // the bulwark and its rail, piece by piece round the bow
  const wall = [], rail = [], dark = [], paint = [];
  const strip = (a, b, y0, y1, t) => {              // an upright board between two points of the outline
    const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), w = new THREE.BoxGeometry(t, y1 - y0, l + 0.03);
    const tilt = Math.atan2(b[1] - a[1], l);
    return w.rotateX(-tilt).rotateY(Math.atan2(dx, dz)).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + (y0 + y1) / 2, (a[2] + b[2]) / 2);
  };
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map((k) => [mid + s * wide(k / n), high(k / n), from - (L * k) / n]);
    wall.push(strip(a, b, 0, 0.78, 0.05)); rail.push(strip(a, b, 0.78, 0.84, 0.19));
    if (i % 3 === 1) wall.push(rod(0.03, [a[0] - s * 0.35, a[1], a[2]], [a[0], a[1] + 0.7, a[2]], 8));
  }
  // a hatch, the windlass, and the mast with its stays
  const y = high(0.25); paint.push(block(mid - 1, mid + 1, y - 0.1, y + 0.34, -7.4, -5.6, 0.02));
  for (let i = 0; i < 6; i++) rail.push(block(mid - 1.05, mid + 1.05, y + 0.34, y + 0.4, -7.45 + i * 0.317, -7.14 + i * 0.317, 0.01));
  const wy = high(0.72), wz = from - L * 0.72;
  dark.push(rod(0.17, [mid - 0.7, wy + 0.42, wz], [mid + 0.7, wy + 0.42, wz], 24)); for (const s of [-1, 1]) dark.push(rod(0.27, [mid + s * 0.4, wy + 0.42, wz], [mid + s * 0.5, wy + 0.42, wz], 24), block(mid + s * 0.62 - 0.06, mid + s * 0.62 + 0.06, wy - 0.1, wy + 0.65, wz - 0.25, wz + 0.25, 0.01), rod(0.11, [mid + s * 1.9, wy - 0.4, wz + 3], [mid + s * 1.9, wy + 0.15, wz + 3], 18));
  const mz = -8.6, my = high((-mz - 2.6) / L); rail.push(upright(0.13, 9, mid, my + 4.5, mz, 24, 0.09)); dark.push(upright(0.17, 0.3, mid, my + 0.15, mz, 24));
  const stem = [mid, high(1) + 0.8, from - L + 0.1], top = [mid, my + 8.6, mz];
  dark.push(rod(0.014, stem, top, 6)); for (const s of [-1, 1]) dark.push(rod(0.014, [mid + s * wide(0.4), high(0.4) + 0.8, from - L * 0.4], top, 6), rod(0.014, [mid + s * wide(0.52), high(0.52) + 0.8, from - L * 0.52], top, 6));
  for (const [list, mat] of [[wall, white], [paint, white], [rail, wood], [dark, iron]]) merge(list, mat, scene).castShadow = false;
}
