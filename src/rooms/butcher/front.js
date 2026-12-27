// The street door, which stays shut, and the spring that its bell hangs from.
import * as THREE from 'three';
import { merge } from '../../shapes.js';
import { bead, block, ringed, rod, swept, upright } from '../../lean.js';
import { picture, sticker, write } from '../../toys.js';
import { ROOM, WINDOW } from '../../config.js';
import { BELL, FRONT } from './layout.js';

const SERIF = 'Georgia, "Times New Roman", serif';

export function addFront(scene, K, { paint, brass, dark, iron }) {
  const { x: [a, b], y: top } = FRONT, z = ROOM.z0, c = 0.08, wood = [], metal = [], black = [], gap = 0.004;
  // Everything sits on the wall, as thick as a finger or two: the water ends at the wall.
  const slab = (x0, x1, y0, y1, d0, d1, r = 0.002) => block(x0, x1, y0, y1, z + d0, z + d1, r);
  wood.push(slab(a - c, a, 0, top + c, 0, 0.034), slab(b, b + c, 0, top + c, 0, 0.034), slab(a - c - 0.015, b + c + 0.015, top, top + c + 0.02, 0, 0.044));
  black.push(slab(a, b, 0, top, 0, 0.004));
  const l = a + gap, r = b - gap, s = 0.115, mid = 0.86, hi = top - gap;
  const stile = (...q) => wood.push(slab(...q, 0.002, 0.024));
  stile(l, l + s, 0.006, hi); stile(r - s, r, 0.006, hi); stile(l + s, r - s, 0.006, 0.2); stile(l + s, r - s, mid, mid + 0.13); stile(l + s, r - s, hi - s, hi);
  wood.push(slab(l + s, r - s, 0.2, mid, 0.002, 0.01), slab(l + s + 0.05, r - s - 0.05, 0.25, mid - 0.05, 0.002, 0.018, 0.006));
  // the blind is down behind the glass, with daylight on its other side
  const g0 = mid + 0.13, g1 = hi - s, blind = K.std({ color: 0xd9c9a4, emissive: 0xffdf9e, emissiveIntensity: 0.28, roughness: 0.9 }, { porous: 0.2 });
  const cloth = new THREE.PlaneGeometry(r - l - 2 * s, g1 - g0, 24, 1), p = cloth.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.0012 * Math.sin(p.getX(i) * 60));
  cloth.computeVertexNormals(); merge([cloth.translate((l + r) / 2, (g0 + g1) / 2, z + 0.009)], blind, scene);
  metal.push(slab(l + s, r - s, g0 + 0.045, g0 + 0.055, 0.01, 0.014, 0.001));
  for (const [y0, y1, x0, x1] of [[g0, g0 + 0.014, l + s, r - s], [g1 - 0.014, g1, l + s, r - s], [g0, g1, l + s, l + s + 0.014], [g0, g1, r - s - 0.014, r - s]]) wood.push(slab(x0, x1, y0, y1, 0.01, 0.021));
  merge(wood, paint, scene);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(r - l - 2 * s, g1 - g0), new THREE.MeshStandardMaterial({ color: 0x0a0f0f, roughness: 0.03, transparent: true, opacity: 0.1, depthWrite: false }));
  glass.position.set((l + r) / 2, (g0 + g1) / 2, z + 0.017); scene.add(glass);

  // --- brass: a pull with its plate, the lock, a letter box, hinges, and two bolts that are shut
  const hx = r - 0.058;
  metal.push(slab(hx - 0.03, hx + 0.03, 0.93, 1.22, 0.022, 0.028), swept([[hx, 0.985, z + 0.026, 0.007], [hx, 0.99, z + 0.062, 0.008], [hx, 1.03, z + 0.074, 0.009], [hx, 1.12, z + 0.074, 0.009], [hx, 1.16, z + 0.062, 0.008], [hx, 1.165, z + 0.026, 0.007]], 40, 14));
  metal.push(rod(0.017, [hx, 0.955, z + 0.026], [hx, 0.955, z + 0.031])); black.push(slab(hx - 0.002, hx + 0.002, 0.948, 0.962, 0.03, 0.0318, 0.0005));
  metal.push(slab((l + r) / 2 - 0.12, (l + r) / 2 + 0.12, mid + 0.035, mid + 0.095, 0.022, 0.029), slab((l + r) / 2 - 0.095, (l + r) / 2 + 0.095, mid + 0.05, mid + 0.08, 0.028, 0.033));
  for (const y of [0.3, 1.05, 1.8]) metal.push(rod(0.008, [l - 0.002, y - 0.045, z + 0.028], [l - 0.002, y + 0.045, z + 0.028]), bead(0.009, l - 0.002, y + 0.05, z + 0.028), bead(0.009, l - 0.002, y - 0.05, z + 0.028));
  for (const y of [0.62, 1.55]) {
    metal.push(slab(r - 0.15, r - 0.012, y - 0.026, y + 0.026, 0.022, 0.026), slab(b + 0.006, b + 0.058, y - 0.026, y + 0.026, 0.032, 0.038));
    metal.push(rod(0.0085, [r - 0.14, y, z + 0.044], [b + 0.05, y, z + 0.044]), bead(0.011, r - 0.1, y, z + 0.06), rod(0.005, [r - 0.1, y, z + 0.044], [r - 0.1, y, z + 0.06]));
    for (const x of [r - 0.128, r - 0.03, b + 0.032]) metal.push(block(x - 0.007, x + 0.007, y - 0.016, y + 0.016, z + 0.026, z + 0.055, 0.003));
  }
  metal.push(slab(l + 0.02, r - 0.02, 0.02, 0.15, 0.022, 0.026));

  // --- the sign on its string
  const w = 0.36, tall = 0.2, sx = (l + r) / 2, sy = 1.46, N = K.LITE ? 256 : 512;
  const sign = sticker(K, w, tall, picture(N, Math.round(N * tall / w), (g, W) => {
    g.scale(W / 512, W / 512); g.fillStyle = '#8f1f1a'; g.fillRect(0, 0, 512, 285); g.strokeStyle = '#f2e6c8'; g.lineWidth = 7; g.strokeRect(17, 17, 478, 251);
    write(g, 'Sorry, we are', 256, 72, 46, '#f2e6c8', `italic ${SERIF}`); write(g, 'CLOSED', 256, 164, 108, '#f2e6c8', SERIF); write(g, 'please ring', 256, 236, 34, '#f2e6c8', `italic ${SERIF}`);
  }));
  sign.position.set(sx, sy, z + 0.0305); scene.add(sign); black.push(block(sx - w / 2, sx + w / 2, sy - tall / 2, sy + tall / 2, z + 0.024, z + 0.03, 0.002));
  const nail = [sx, sy + tall / 2 + 0.13, z + 0.028]; metal.push(bead(0.007, ...nail)); for (const k of [-1, 1]) black.push(rod(0.0016, [sx + k * 0.13, sy + tall / 2, z + 0.028], nail, 6));
  merge(metal, brass, scene); merge(black, dark, scene);
  return addSpring(scene, { brass, iron });
}

// A strip of spring steel, curled up like a fern, on a plate over the door. It gives a little as the bell swings.
function addSpring(scene, { brass, iron }) {
  const { x, y, z } = BELL, wall = ROOM.z0, line = [], turns = 1.6, n = 60;
  merge([block(x - 0.028, x + 0.028, y - 0.03, y + 0.07, wall, wall + 0.008, 0.002), bead(0.006, x, y + 0.052, wall + 0.009), bead(0.006, x, y - 0.014, wall + 0.009)], brass, scene);
  // From the plate up and over in an arc, then round and round inwards. u: away from the wall, v: up.
  const reach = z - wall;
  for (let i = 0; i <= 14; i++) { const t = i / 14; line.push([reach * t, 0.025 + 0.085 * Math.sin(t * Math.PI * 0.62)]); }
  const [eu, ev] = line.at(-1), r0 = 0.045, cu = eu, cv = ev - r0;
  for (let i = 1; i <= n; i++) { const t = i / n, a = Math.PI / 2 - t * turns * 2 * Math.PI, r = r0 * (1 - 0.62 * t); line.push([cu + Math.cos(a) * r, cv + Math.sin(a) * r]); }
  const half = 0.0065, t = 0.0011, g = new THREE.Group(); g.position.set(x, y, z);
  const strip = [], q = line.map(([u, v]) => [u - reach, v]);
  for (let i = 1; i < q.length; i++) {
    const [u0, v0] = q[i - 1], [u1, v1] = q[i], l = Math.hypot(u1 - u0, v1 - v0);
    strip.push(new THREE.BoxGeometry(half * 2, t * 2, l * 1.08).rotateX(-Math.atan2(v1 - v0, u1 - u0)).translate(0, (v0 + v1) / 2, (u0 + u1) / 2));
  }
  merge(strip, iron, g);
  // the lowest point of the curl carries the hook
  const low = cv - r0 * (1 - 0.62 * (0.5 / turns));
  merge([rod(0.0022, [0, low, 0], [0, 0.004, 0], 10), ringed(0.0052, 0.0018).rotateY(Math.PI / 2).translate(0, 0.0015, 0), upright(0.005, 0.006, 0, low, 0)], brass, g);
  scene.add(g); return (angle) => { g.rotation.z = angle * 0.12; };
}

// Gold letters on the shop window, to be read from the street: from in here they run backwards.
export function addLettering(scene) {
  const w = WINDOW, map = picture(1600, 300, (g, W, H) => {
    g.translate(W, 0); g.scale(-1, 1); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = `bold 180px ${SERIF}`; g.lineWidth = 16;
    g.strokeStyle = '#4a120d'; g.strokeText('BUTCHER', W / 2, 130); g.fillStyle = '#e3b04a'; g.fillText('BUTCHER', W / 2, 130); g.fillRect(260, 250, W - 520, 10);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.394), new THREE.MeshStandardMaterial({ map, roughness: 0.4, alphaTest: 0.5, side: THREE.DoubleSide }));
  m.position.set((w.x0 + w.x1) / 2, w.y1 - 0.34, w.z - 0.112); m.castShadow = true; scene.add(m);
}
