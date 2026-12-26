// A beer mat of thick cardboard.
import * as THREE from 'three';
import { merge } from '../shapes.js';
import { picture, write } from '../toys.js';

const R = 0.048, T = 0.006;
export default { mass: 0.014, rel: 0.35, shape: 'cylinder', make };

function make(K) {
  const map = picture(256, 256, (g) => {
    const disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(128, 128, r, 0, 7); g.fill(); };
    disc(190, '#efe3c2'); disc(118, '#9c2418'); disc(106, '#efe3c2'); disc(100, '#d9921f');
    g.fillStyle = '#fff6dc'; g.beginPath(); g.roundRect(88, 66, 62, 100, 8); g.fill(); g.strokeStyle = '#fff6dc'; g.lineWidth = 10; g.beginPath(); g.arc(152, 118, 22, -1.5, 1.5); g.stroke();
    g.fillStyle = '#b5560d'; g.fillRect(96, 94, 46, 64); write(g, 'BEER', 128, 194, 34, '#9c2418', 'Georgia, serif');
  });
  const disc = new THREE.CylinderGeometry(R, R, T, 32).translate(0, T / 2, 0), g = new THREE.Group();
  const uv = disc.attributes.uv, n = disc.attributes.normal;       // plain cardboard round the edge
  for (let i = 0; i < uv.count; i++) if (Math.abs(n.getY(i)) < 0.5) uv.setXY(i, 0.02, 0.02);
  merge([disc], K.std({ map, roughness: 0.85 }, { porous: 0.5 }), g); return g;
}
