// A folding board that stands on the floor, with today's beers on both sides.
import * as THREE from 'three';
import { picture, write } from '../toys.js';

const step = (y, z) => [-1, 1].map((s) => [0, y, s * z, 0.42, 0.13, 0.035]);
export default {
  model: 'standing_chalkboard_01', mass: 9, rel: 0.5, low: 0.2, finish,
  parts: [...step(-0.625, 0.325), ...step(-0.365, 0.26), ...step(-0.105, 0.195), ...step(0.155, 0.13), ...step(0.415, 0.08), ...step(0.62, 0.05)],
};

const chalk = (g, W, H) => {
  g.fillStyle = '#1d211f'; g.fillRect(0, 0, W, H); const font = '"Chalkboard SE", "Comic Sans MS", cursive';
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.008 + (i % 5) * 0.004})`; g.beginPath(); g.ellipse((i * 137) % W, (i * 211) % H, 90, 24, i, 0, 7); g.fill(); }
  write(g, 'ON TAP', W / 2, 80, 84, '#f3e7c0', font); g.fillStyle = '#d99a2b'; g.fillRect(90, 134, W - 180, 5);
  [['Lager', '4.7'], ['Pilsner', '5.0'], ['Wheat', '5.2'], ['Red ale', '5.8'], ['Stout', '6.1'], ['Porter', '7.5']].forEach(([a, b], i) => {
    const y = 208 + i * 72; g.font = `bold 48px ${font}`; g.textBaseline = 'middle'; g.fillStyle = i % 2 ? '#f1ede0' : '#f0cf83'; g.textAlign = 'left'; g.fillText(a, 58, y); g.textAlign = 'right'; g.fillText(`${b}%`, W - 58, y);
  });
  write(g, 'Mind the flood!', W / 2, H - 70, 44, '#e58a6b', font);
};
function finish(m) {
  if (m.userData.written) return; m.userData.written = true;
  const map = picture(512, 756, chalk), look = new THREE.MeshStandardMaterial({ map, roughness: 0.95 }), slope = Math.atan2(0.236, 1.11);
  // The two panes lean against each other: from z 0.298 at the foot to 0.062 at the top.
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.765, 1.13), look);
    p.name = 'menu'; p.receiveShadow = true; p.rotation.set(-slope, s < 0 ? Math.PI : 0, 0, 'YXZ'); p.position.set(0.0135, 0.881, s * 0.182); m.add(p);
  }
}
