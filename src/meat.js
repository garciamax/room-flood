// What a butcher sells: shapes that carry their colours, and the cut face of a steak. For props and rooms alike.
import * as THREE from 'three';
import { plain, random } from './shapes.js';
import { picture } from './toys.js';
import { noise } from './rock.js';

const c = new THREE.Color();

// Colours a shape point by point. f(colour, x, y, z) sets the colour it is given.
export const shade = (g, f) => {
  g = plain(g); const p = g.attributes.position, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { f(c, p.getX(i), p.getY(i), p.getZ(i)); c.toArray(a, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
};
// Blotches between two colours. size: how large they are, in metres.
export const blotch = (g, one, two, size, bias = 0) => {
  const a = new THREE.Color(one), b = new THREE.Color(two);
  return shade(g, (o, x, y, z) => {
    const n = noise(x / size + 9, y / size + 5, z / size + 7) * 0.7 + noise(x / size * 3, y / size * 3, z / size * 3) * 0.3;
    o.copy(a).lerp(b, THREE.MathUtils.smoothstep(n + bias, 0.3, 0.7));
  });
};

// --- a steak: round the eye goes a rim of fat, and what is not eye is bone
export const STEAK = { x: 0.125, z: 0.092, y: 0.026 };
const edge = (a) => 1 - 0.1 * Math.cos(a * 2 + 0.6) + 0.07 * Math.sin(a * 3 + 1) - 0.16 * Math.max(0, Math.cos(a - 2.5)) ** 6;
const rim = (k, n = 44) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2, r = edge(a) * k; return [Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86];
});

export function steakShape() {
  const s = new THREE.Shape(rim(1).map(([x, y]) => new THREE.Vector2(x * STEAK.x, y * STEAK.z))), b = 0.005;
  const g = new THREE.ExtrudeGeometry(s, { depth: STEAK.y - 2 * b, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2 });
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / STEAK.x / 2, 0.5 + p.getY(i) / STEAK.z / 2);
  return g.rotateX(-Math.PI / 2).translate(0, b, 0);
}
export const steakFace = (K) => picture(...(K.LITE ? [128, 128] : [384, 384]), (g, W) => {
  g.scale(W / 384, W / 384); const rnd = random(4417), M = 192;
  const path = (list) => { g.beginPath(); list.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](M + x * M, M - y * M)); g.closePath(); };
  g.fillStyle = '#e9d3b4'; g.fillRect(0, 0, 384, 384);
  g.save(); path(rim(0.9)); g.clip(); g.fillStyle = '#8c1f1c'; g.fillRect(0, 0, 384, 384);
  for (let i = 0; i < 130; i++) {                  // darker and lighter muscle
    g.fillStyle = i % 2 ? 'rgba(70,6,10,.13)' : 'rgba(205,62,50,.12)';
    g.beginPath(); g.ellipse(rnd(0, 384), rnd(0, 384), rnd(8, 40), rnd(4, 14), rnd(0, 3), 0, 7); g.fill();
  }
  g.lineCap = 'round';
  for (let i = 0; i < 120; i++) {                  // marbling
    let x = rnd(20, 364), y = rnd(20, 364), a = rnd(0, 6.3);
    g.strokeStyle = `rgba(243,214,190,${rnd(0.25, 0.8)})`; g.lineWidth = rnd(0.8, 3); g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 5; k++) { a += rnd(-0.7, 0.7); x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); }
    g.stroke();
  }
  // the seam of fat, and the T of the bone
  g.strokeStyle = '#ecd6b8'; g.lineWidth = 13; g.beginPath(); g.moveTo(60, 120); g.quadraticCurveTo(170, 175, 330, 120); g.stroke();
  g.restore();
  for (const [w, ink] of [[30, '#cdb58f'], [20, '#f0e3c8'], [7, '#b98a72']]) {
    g.strokeStyle = ink; g.lineWidth = w; g.beginPath(); g.moveTo(52, 150); g.lineTo(74, 262); g.moveTo(62, 205); g.quadraticCurveTo(140, 214, 196, 200); g.stroke();
  }
});

// A sausage between two points, bent by `bow` along x, tied at both ends.
export const linkLine = ([x0, y0, z0], [x1, y1, z1], r, bow = 0.012) => [0, 0.06, 0.2, 0.5, 0.8, 0.94, 1].map((t) => {
  const thick = [0.12, 0.62, 0.96, 1, 0.96, 0.62, 0.12][[0, 0.06, 0.2, 0.5, 0.8, 0.94, 1].indexOf(t)];
  return [x0 + (x1 - x0) * t + Math.sin(t * Math.PI) * bow, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t, r * thick];
});
