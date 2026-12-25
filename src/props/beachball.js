// A beach ball full of air, 40 cm across, in six colours.
import * as THREE from 'three';
import { picture } from '../toys.js';

const R = 0.2, SIX = ['#e23b2e', '#f6f3ea', '#f3b50c', '#1f78c8', '#f6f3ea', '#3aa655'];
export default { mass: 0.6, rel: 0.018, shape: 'ball', make };

function make(K) {
  const map = picture(K.LITE ? 384 : 768, 256, (g, w, h) => {
    SIX.forEach((c, i) => { g.fillStyle = c; g.fillRect((i * w) / 6, 0, w / 6 + 1, h); });
    g.fillStyle = 'rgba(0,0,0,.16)'; SIX.forEach((_, i) => g.fillRect((i * w) / 6 - 1, 0, 2, h));
    g.fillStyle = '#f6f3ea'; for (const y of [0, h - 16]) g.fillRect(0, y, w, 16);
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 28).rotateX(0.9), K.std({ map, roughness: 0.16 }, { porous: 0 }));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.004, 16).translate(0, R, 0).rotateX(0.9), K.std({ color: 0xf6f3ea, roughness: 0.3 }, { porous: 0 }));
  for (const o of [m, cap]) o.castShadow = o.receiveShadow = true;
  return new THREE.Group().add(m, cap);
}
