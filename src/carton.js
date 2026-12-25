// Printed cardboard boxes that toys are sold in. They stand upright with the front to +z.
// size: [wide, high, deep]. front(g, w, h) paints the front and the back, side the four narrow faces.
import * as THREE from 'three';
import { picture, write } from './toys.js';

export function carton(K, [W, H, D], front, { paper, ink, text }) {
  const px = K.LITE ? 256 : 512, fw = Math.round(px * W / Math.max(W, H)), fh = Math.round(px * H / Math.max(W, H));
  const e = Math.max(16, Math.round(D / W * fw)), w = fw + e, h = fh + e;
  const map = picture(w, h, (g) => {               // front at the top left, a strip for the sides and one for the top
    g.fillStyle = paper; g.fillRect(0, 0, w, h);
    g.save(); g.beginPath(); g.rect(0, 0, fw, fh); g.clip(); g.scale(fw / 512, fw / 512);
    front(g, 512, (512 * fh) / fw); g.restore();
    const size = Math.min(e * 0.62, (fw * 1.5) / text.length); write(g, text, fw / 2, fh + e / 2, size, ink);
    g.save(); g.translate(fw + e / 2, fh / 2); g.rotate(Math.PI / 2);
    write(g, text, 0, 0, Math.min(e * 0.62, (fh * 1.5) / text.length), ink); g.restore();
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; g.strokeRect(1, 1, fw - 2, fh - 2);
  });
  const g = new THREE.BoxGeometry(W, H, D), uv = g.attributes.uv, u = fw / w, v = 1 - fh / h;
  for (let i = 0; i < 24; i++) {
    const f = i >> 2, a = uv.getX(i), b = uv.getY(i);   // the faces come as +x, -x, +y, -y, +z, -z
    if (f < 2) uv.setXY(i, u + a * (1 - u), v + b * (1 - v)); else if (f < 4) uv.setXY(i, a * u, b * v); else uv.setXY(i, a * u, v + b * (1 - v));
  }
  const m = new THREE.Mesh(g.translate(0, H / 2, 0), K.std({ map, roughness: 0.38 }, { porous: 0.35 }));
  m.castShadow = m.receiveShadow = true; return new THREE.Group().add(m);
}

// Things that several of the boxes show.
export const rays = (g, w, h, a, b, x = w / 2, y = h * 0.55) => {
  g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b;
  for (let i = 0; i < 12; i++) {
    const k = (i * Math.PI) / 6; g.beginPath(); g.moveTo(x, y);
    g.lineTo(x + Math.cos(k) * 900, y + Math.sin(k) * 900); g.lineTo(x + Math.cos(k + 0.26) * 900, y + Math.sin(k + 0.26) * 900); g.fill();
  }
};
export const title = (g, text, x, y, size, ink, edge) => {
  g.save(); g.lineJoin = 'round'; g.lineWidth = size * 0.2; g.strokeStyle = edge;
  g.font = `bold ${size}px Arial Rounded MT Bold, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.strokeText(text, x, y); g.restore(); write(g, text, x, y, size, ink);
};
export const badge = (g, text, x, y, r, paper, ink) => {
  g.fillStyle = paper; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); write(g, text, x, y + r * 0.06, r * 0.8, ink);
};
