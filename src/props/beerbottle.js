// A brown half-litre bottle with a crown cap. It is empty, so it bobs.
import * as THREE from 'three';
import { lathe, merge, painted } from '../shapes.js';
import { picture, write } from '../toys.js';

const H = 0.262, R = 0.0335;
const SIDE = [[0.001, 0], [R - 0.005, 0], [R, 0.005], [R, 0.148], [R - 0.002, 0.16], [0.026, 0.18], [0.0165, 0.2], [0.0138, 0.222], [0.013, 0.248], [0.001, 0.248]];
const CAP = [[0.001, 0.241], [0.0158, 0.241], [0.0152, 0.246], [0.0138, 0.254], [0.012, 0.256], [0.001, 0.2565]];
// glass, cap: colours. paper, ink, band: the label's. text: one short word.
export const bottle = ({ glass, cap, paper, ink, band, text }) => ({
  mass: 0.42, rel: 0.55, low: 0.15,
  parts: [[0, -0.05, 0, R, 0.0805, R], [0, 0.072, 0, 0.0125, 0.058, 0.0125]],
  make: (K) => {
    const g = painted(K, [[glass, lathe(SIDE, 24)], [cap, lathe(CAP, 20)], [paper, lathe([[0.0141, 0.2], [0.0168, 0.2], [0.0145, 0.221], [0.0137, 0.221]], 20)]], { roughness: 0.09 });
    const map = picture(512, 192, (c, w, h) => {
      c.fillStyle = paper; c.fillRect(0, 0, w, h); c.fillStyle = band; c.fillRect(0, 0, w, 18); c.fillRect(0, h - 18, w, 18);
      for (const x of [w / 4, (3 * w) / 4]) {
        c.fillStyle = band; c.beginPath(); c.ellipse(x, h / 2, 104, 58, 0, 0, 7); c.fill();
        c.strokeStyle = paper; c.lineWidth = 4; c.beginPath(); c.ellipse(x, h / 2, 95, 49, 0, 0, 7); c.stroke();
        write(c, text, x, h / 2 + 3, 46, ink, 'Georgia, serif');
      }
    });
    merge([new THREE.CylinderGeometry(R + 0.0004, R + 0.0004, 0.078, 24, 1, true).translate(0, 0.082, 0)], K.std({ map, roughness: 0.6 }, { porous: 0.3 }), g);
    return g;
  },
});
export default bottle({ glass: '#3b1a07', cap: '#c9a03a', paper: '#f2e6c4', ink: '#f6ead0', band: '#8c1f17', text: 'LAGER' });
