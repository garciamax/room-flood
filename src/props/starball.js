// A rubber ball, 22 cm across: yellow, with a blue band and a red star on either side.
import * as THREE from 'three';
import { picture } from '../toys.js';

const R = 0.11;
export default { mass: 0.3, rel: 0.055, shape: 'ball', make };

function make(K) {
  const N = K.LITE ? 512 : 1024, map = picture(N, N / 2, (g, w, h) => {
    const im = g.createImageData(w, h), soft = Math.PI / h, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
    const cover = (d) => Math.min(1, Math.max(0, d / soft + 0.5)), F = Math.PI / 5, OUT = 0.98, IN = 0.42;
    // How far inside the star: its edge is straight from a tip to the next notch.
    const ex = IN * Math.cos(F) - OUT, ey = IN * Math.sin(F), el = Math.hypot(ex, ey);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const t = ((j + 0.5) / h) * Math.PI, pole = Math.min(t, Math.PI - t); let c = [246, 184, 12];
      const a = Math.abs((((i / w) * Math.PI * 2 + (t > 1.57 ? F : 0)) % (2 * F)) - F);
      const x = pole * Math.cos(F - a), y = pole * Math.sin(F - a);
      c = mix(c, [205, 32, 24], cover((y * ex - (x - OUT) * ey) / el));
      c = mix(c, [22, 74, 168], cover(0.3 - Math.abs(t - Math.PI / 2)));
      im.data.set([...c, 255], (j * w + i) * 4);
    }
    g.putImageData(im, 0, 0);
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(R, 56, 40).rotateX(1.1), K.std({ map, roughness: 0.28 }, { porous: 0 }));
  m.castShadow = m.receiveShadow = true; return new THREE.Group().add(m);
}
