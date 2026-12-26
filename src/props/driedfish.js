// A dried roach, as it comes with beer. It lies on its side.
import * as THREE from 'three';
import { merge, plain } from '../shapes.js';
import { cut, swept } from '../toys.js';

export default { mass: 0.09, rel: 0.5, make, parts: [[0.02, 0, 0, 0.095, 0.011, 0.034], [-0.1, 0, 0, 0.034, 0.005, 0.03]] };

// Upright first: x to the nose, y to the back.
const shade = (g, f) => {
  g = plain(g); const p = g.attributes.position, a = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) f(c, p.getX(i), p.getY(i), p.getZ(i)).toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
};
const BACK = new THREE.Color('#5d4a2c'), SIDE = new THREE.Color('#c6a566'), BELLY = new THREE.Color('#d8b98a'), FIN = new THREE.Color('#8d4a22');

function make(K) {
  const body = swept([[-0.0835, 0.002, 0, 0.0008], [-0.082, 0.002, 0, 0.0095], [-0.055, 0.002, 0, 0.014], [-0.015, 0.002, 0, 0.029], [0.025, 0.002, 0, 0.0335], [0.065, 0, 0, 0.029], [0.095, -0.002, 0, 0.0185], [0.112, -0.003, 0, 0.0085], [0.1165, -0.003, 0, 0.001]], 70, 28, 0.32);
  const scales = (c, x, y) => {
    const row = Math.round(x / 0.0055), s = 0.5 + 0.5 * Math.cos((x / 0.0055) * 6.283), t = 0.5 + 0.5 * Math.cos((y / 0.0055 + (row % 2) * 0.5) * 6.283);
    c.copy(SIDE).lerp(BACK, THREE.MathUtils.smoothstep(y, 0.004, 0.026)).lerp(BELLY, THREE.MathUtils.smoothstep(-y, 0.01, 0.026));
    if (x < 0.066) c.multiplyScalar(0.72 + 0.32 * s * t); else c.lerp(BACK, 0.25);
    if (Math.abs(Math.hypot(x - 0.066, y * 0.7) - 0.001) < 0.0035 || Math.abs(x - 0.066 - y * y * 9) < 0.0016) c.multiplyScalar(0.45);
    return c;
  };
  const fin = (pts, z = 0.0011) => shade(cut(pts, -z, z, 0), (c, x, y) => c.copy(FIN).multiplyScalar(0.72 + 0.4 * Math.abs(Math.sin((x * 0.8 + y) * 520))));
  const list = [shade(body, scales),
    fin([[-0.078, 0.005], [-0.132, 0.034], [-0.127, 0.012], [-0.113, 0.001], [-0.127, -0.012], [-0.134, -0.031], [-0.078, -0.004]]),
    fin([[0.028, 0.032], [0.004, 0.05], [-0.012, 0.046], [-0.024, 0.024]]), fin([[-0.02, -0.022], [-0.05, -0.012], [-0.046, -0.029], [-0.032, -0.034]]),
    fin([[0.022, -0.029], [0.006, -0.045], [0, -0.042], [0.006, -0.028]])];
  for (const s of [-1, 1]) {
    list.push(shade(new THREE.SphereGeometry(0.0058, 16, 12).scale(1, 1, 0.45).translate(0.093, 0.0045, s * 0.0062), (c) => c.set('#d9c48a')));
    list.push(shade(new THREE.SphereGeometry(0.0034, 12, 10).scale(1, 1, 0.5).translate(0.0933, 0.0045, s * 0.0082), (c) => c.set('#120d08')));
    list.push(fin([[0.058, -0.008], [0.03, -0.018], [0.026, -0.01], [0.034, -0.003]], 0.0008).translate(0, 0, s * 0.0098));
  }
  const g = new THREE.Group(); merge(list.map((q) => q.rotateX(-Math.PI / 2)), K.std({ vertexColors: true, roughness: 0.42, metalness: 0.15 }, { porous: 0.3 }), g); return g;
}
