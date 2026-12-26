// Light in the shape of letters, posters, gold letters on the window, and the darts.
import * as THREE from 'three';
import { merge, painted } from '../../shapes.js';
import { block, bead, rod } from '../../lean.js';
import { picture, sticker, write } from '../../toys.js';
import { ROOM, WINDOW } from '../../config.js';
import { SHELVES } from './layout.js';

const SERIF = 'Georgia, "Times New Roman", serif';

// Glass tubes: every letter is a few strokes on a grid one high. An arc is given as many short pieces.
const arc = (x, y, rx, ry, a, b, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const k = a + ((b - a) * i) / n; return [x + Math.cos(k) * rx, y + Math.sin(k) * ry]; });
const HALF = Math.PI / 2;
const LETTERS = {
  B: [[[0, 0], [0, 1], [0.28, 1], ...arc(0.28, 0.76, 0.22, 0.24, HALF, -HALF), [0, 0.52]], [[0.28, 0.52], ...arc(0.28, 0.26, 0.27, 0.26, HALF, -HALF), [0, 0]]],
  E: [[[0.5, 1], [0, 1], [0, 0], [0.5, 0]], [[0, 0.52], [0.4, 0.52]]],
  R: [[[0, 0], [0, 1], [0.28, 1], ...arc(0.28, 0.76, 0.22, 0.24, HALF, -HALF), [0, 0.52]], [[0.26, 0.52], [0.52, 0]]],
};
const MUG = [[[0, 0.72], [0, 0], [0.6, 0], [0.6, 0.72]], [[0.6, 0.6], ...arc(0.6, 0.36, 0.26, 0.24, HALF, -HALF)], [[0.18, 0.14], [0.18, 0.52]], [[0.42, 0.14], [0.42, 0.52]]];
const HEAD = [[...arc(0.02, 0.8, 0.12, 0.1, 4.4, 1.6, 8), ...arc(0.22, 0.93, 0.13, 0.1, 2.9, 0.5, 8), ...arc(0.47, 0.9, 0.13, 0.1, 2.4, 0.2, 8), ...arc(0.62, 0.78, 0.09, 0.09, 1.2, -1.6, 8), [0, 0.7]]];

export function addNeon(scene, K) {
  const x = ROOM.x0 + 0.05, y = SHELVES.y[2] + 0.42, high = 0.3, red = [], gold = [], pale = [], clips = [], mid = -1.05;
  // Letters run along -z, so that they read from the room.
  const draw = (strokes, z, list, k = high) => { for (const s of strokes) for (let i = 1; i < s.length; i++) { const [p, q] = [s[i - 1], s[i]].map(([u, v]) => [x, y + v * k, z - u * k]); list.push(rod(0.0085, p, q, 8), bead(0.0085, ...q)); if (i === 1) list.push(bead(0.0085, ...p)); } };
  let z = mid + 0.78; for (const c of 'BEER') { draw(LETTERS[c], z, red); clips.push(rod(0.004, [ROOM.x0, y + 0.03, z], [x, y + 0.03, z]), rod(0.004, [ROOM.x0, y + high - 0.03, z], [x, y + high - 0.03, z])); z -= 0.245; }
  draw(MUG, z - 0.06, gold, 0.34); draw(HEAD, z - 0.06, pale, 0.34);
  const tube = (list, color, power) => { const m = merge(list, new THREE.MeshStandardMaterial({ color: 0x110806, emissive: color, emissiveIntensity: power }), scene); m.castShadow = false; };
  tube(red, 0xff2408, 11); tube(gold, 0xff8a08, 8); tube(pale, 0xffe0b0, 6);
  merge([block(ROOM.x0, ROOM.x0 + 0.02, y - 0.08, y + high + 0.1, mid - 0.82, mid + 0.9, 0.006)], K.std({ color: 0x120d0b, roughness: 0.35 }, { porous: 0.1 }), scene); merge(clips, K.mats.dark, scene);
  K.addBulb(0xff5a26, 1.6, x + 0.35, y + 0.15, mid, 2.6);
}

const old = (g, W, H, paper) => {
  g.fillStyle = paper; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(90,50,15,${0.01 + (i % 7) * 0.004})`; g.beginPath(); g.arc((i * 173) % W, (i * 271) % H, 8 + (i % 9) * 7, 0, 7); g.fill(); }
};
const glass = (g, x, y, k, beer) => {              // a pint, with its head
  g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = beer; g.beginPath(); g.moveTo(-60, -120); g.lineTo(60, -120); g.lineTo(44, 120); g.lineTo(-44, 120); g.fill();
  g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(-44, -100); g.lineTo(-26, -100); g.lineTo(-20, 100); g.lineTo(-34, 100); g.fill();
  g.fillStyle = '#fff6df'; for (const [a, b, r] of [[-44, -128, 26], [-14, -140, 32], [22, -136, 30], [48, -126, 23]]) { g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); } g.fillRect(-62, -130, 124, 26); g.restore();
};
const POSTERS = [
  (g, W, H) => { old(g, W, H, '#c8472b'); g.fillStyle = '#efb73e'; g.beginPath(); g.arc(W / 2, H * 0.47, 190, 0, 7); g.fill(); glass(g, W / 2, H * 0.5, 1.35, '#d9820f'); write(g, 'COLD BEER', W / 2, 84, 78, '#fff1cf', SERIF); write(g, 'warm company', W / 2, H - 66, 50, '#fff1cf', `italic ${SERIF}`); },
  (g, W, H) => { old(g, W, H, '#e8d8ae'); write(g, 'FLOOD', W / 2, 96, 116, '#1e4634', SERIF); write(g, 'BREWERY', W / 2, 190, 74, '#1e4634', SERIF); for (const [i, c] of ['#e0a32a', '#a8480f', '#2a1509'].entries()) glass(g, W / 2 + (i - 1) * 140, H * 0.56, 0.95, c); g.fillStyle = '#b3341f'; g.fillRect(0, H - 128, W, 78); write(g, 'on every floor', W / 2, H - 88, 50, '#f7ecd0', `italic ${SERIF}`); },
  (g, W, H) => { old(g, W, H, '#1f3b4b'); write(g, 'NO', W / 2, 110, 130, '#f0d48a', SERIF); write(g, 'SWIMMING', W / 2, 218, 78, '#f0d48a', SERIF); glass(g, W / 2, H * 0.62, 1.15, '#e39a1c'); g.strokeStyle = '#c8472b'; g.lineWidth = 26; g.beginPath(); g.arc(W / 2, H * 0.6, 178, 0, 7); g.moveTo(W / 2 - 126, H * 0.6 - 126); g.lineTo(W / 2 + 126, H * 0.6 + 126); g.stroke(); write(g, 'in the beer', W / 2, H - 52, 52, '#f0d48a', `italic ${SERIF}`); },
];

export function addPosters(scene, K, { wood, beam }) {
  const { x1, z1 } = ROOM, frames = [], w = 0.5, h = 0.7, f = 0.032;
  const hang = (i, x, y, z, turn) => {
    const m = sticker(K, w, h, picture(...(K.LITE ? [256, 358] : [512, 716]), (g, W) => { g.scale(W / 512, W / 512); POSTERS[i](g, 512, 716); }));
    const at = new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z); m.applyMatrix4(at.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.012))); scene.add(m);
    for (const [a, b, c, d] of [[-w / 2 - f, w / 2 + f, h / 2, h / 2 + f], [-w / 2 - f, w / 2 + f, -h / 2 - f, -h / 2], [-w / 2 - f, -w / 2, -h / 2, h / 2], [w / 2, w / 2 + f, -h / 2, h / 2]]) frames.push(beam(a, b, c, d, 0, 0.026).applyMatrix4(at));
  };
  hang(0, -0.35, 1.78, z1, Math.PI); hang(1, 0.75, 1.78, z1, Math.PI); hang(2, x1, 1.78, -0.55, -Math.PI / 2); hang(1, x1, 1.78, -1.75, -Math.PI / 2);
  merge(frames, wood, scene);
}

// Gold letters on the glass, to be read from the street: from in here they run backwards.
export function addLettering(scene) {
  const w = WINDOW, map = picture(1200, 300, (g, W, H) => {
    g.translate(W, 0); g.scale(-1, 1); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = `bold 170px ${SERIF}`; g.lineWidth = 16;
    g.strokeStyle = '#3a1a0c'; g.strokeText('BEER BAR', W / 2, 130); g.fillStyle = '#e3b04a'; g.fillText('BEER BAR', W / 2, 130); g.fillRect(150, 246, W - 300, 10);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.375), new THREE.MeshStandardMaterial({ map, roughness: 0.4, alphaTest: 0.5, side: THREE.DoubleSide }));
  m.position.set((w.x0 + w.x1) / 2, w.y1 - 0.34, w.z - 0.112); m.castShadow = true; scene.add(m);
}

// A dartboard on a dark round of wood, with three darts in it.
export function addDarts(scene, K, { brass }) {
  const x = 2.35, y = 1.73, z = ROOM.z1, list = [], rows = [];
  scene.add(painted(K, [['#1a1512', new THREE.CylinderGeometry(0.33, 0.34, 0.022, 48).rotateX(HALF).translate(x, y, z - 0.011)]], { roughness: 0.8 }));
  K.put('dartboard', x, y, z - 0.022, Math.PI);
  for (const [a, b, c] of [[0.02, 0.03, '#b3261c'], [-0.09, 0.07, '#1f5c36'], [0.05, -0.12, '#b3261c']]) {
    const p = [x + a, y + b, z - 0.058]; list.push(rod(0.0022, p, [p[0], p[1] + 0.006, p[2] - 0.03]), rod(0.0045, [p[0], p[1] + 0.006, p[2] - 0.03], [p[0], p[1] + 0.012, p[2] - 0.08]));
    rows.push([c, ...[0, HALF].map((k) => block(-0.0165, 0.0165, -0.0006, 0.0006, -0.045, 0, 0.0002).rotateZ(k + 0.7).translate(p[0], p[1] + 0.016, p[2] - 0.088))], ['#16181a', rod(0.002, [p[0], p[1] + 0.012, p[2] - 0.08], [p[0], p[1] + 0.016, p[2] - 0.13])]);
  }
  merge(list, brass, scene); scene.add(painted(K, rows, { roughness: 0.5 }));
}
