// A yellow school bus, 33 cm long, with a stop sign on its side.
import * as THREE from 'three';
import { painted } from '../shapes.js';
import { along, block, cut, parts, picture, sticker, wheels, write } from '../toys.js';

const MID = [0, 0.072, 0], W = 0.055;
export default {
  mass: 0.5, rel: 0.36, low: 0.5, make,
  parts: parts(MID, [-0.16, 0.16, 0.004, 0.08, -W, W], [-0.16, 0.09, 0.08, 0.142, -W, W]),
};

function make(K) {
  const yellow = [], black = [], glass = [], light = [], red = [], amber = [], white = [];
  yellow.push(cut([[-0.16, 0.03], [0.152, 0.03], [0.158, 0.05], [0.154, 0.078], [0.102, 0.086], [0.092, 0.132], [0.082, 0.14], [-0.15, 0.14], [-0.16, 0.13]], -W, W, 0.006));
  white.push(cut([[-0.146, 0.1385], [0.076, 0.1385], [0.07, 0.144], [-0.14, 0.144]], -0.038, 0.038, 0.002));
  glass.push(block(-0.02, 0.02, -0.0012, 0.0012, -0.045, 0.045, 0.001).rotateZ(Math.PI / 2 + 0.215).translate(0.0975, 0.109, 0));
  glass.push(block(-0.1615, -0.159, 0.095, 0.122, -0.036, -0.004, 0.001), block(-0.1615, -0.159, 0.095, 0.122, 0.004, 0.036, 0.001));
  for (const s of [-1, 1]) {
    const z = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
    for (let i = 0; i < 7; i++) { const x = -0.146 + i * 0.0315; if (s > 0 && i === 6) continue; glass.push(block(x, x + 0.026, 0.094, 0.122, ...z(W - 0.002, W + 0.0012), 0.001)); black.push(block(x, x + 0.026, 0.107, 0.1085, ...z(W, W + 0.0018), 0.0004)); }
    for (const [y, h] of [[0.0845, 0.003], [0.067, 0.003], [0.046, 0.003]]) black.push(block(-0.157, 0.142, y, y + h, ...z(W - 0.002, W + 0.001), 0.0005));
    for (const x of [-0.09, 0.105]) black.push(cut([[x - 0.031, 0.029], [x + 0.031, 0.029], [x + 0.028, 0.046], [x + 0.017, 0.057], [x - 0.017, 0.057], [x - 0.028, 0.046]], ...z(W - 0.004, W + 0.0016), 0.0006));
    light.push(along(0.009, 0.005, 0.157, 0.06, s * 0.038, 18)); amber.push(along(0.005, 0.004, 0.156, 0.073, s * 0.045, 14));
    red.push(along(0.006, 0.004, -0.161, 0.075, s * 0.043, 14), along(0.0045, 0.004, -0.161, 0.131, s * 0.043, 14)); amber.push(along(0.0045, 0.004, -0.161, 0.131, s * 0.031, 14));
    red.push(along(0.0045, 0.005, 0.0925, 0.1355, s * 0.04, 14)); amber.push(along(0.0045, 0.005, 0.0925, 0.1355, s * 0.029, 14));
    black.push(block(0.1, 0.104, 0.097, 0.115, ...z(0.062, 0.07), 0.0015), block(0.101, 0.103, 0.098, 0.1, ...z(W - 0.004, 0.066), 0.0008));
  }
  glass.push(block(0.05, 0.077, 0.036, 0.124, W - 0.002, W + 0.0012, 0.001)); black.push(block(0.0628, 0.0642, 0.036, 0.124, W, W + 0.002, 0.0005));   // the folding door
  for (let i = 0; i < 5; i++) black.push(block(0.154, 0.1585, 0.046 + i * 0.006, 0.0492 + i * 0.006, -0.026, 0.026, 0.0008));
  black.push(block(0.15, 0.167, 0.026, 0.038, -0.056, 0.056, 0.003), block(-0.167, -0.155, 0.026, 0.038, -0.056, 0.056, 0.003), block(-0.14, 0.14, 0.024, 0.034, -0.03, 0.03, 0.002));
  yellow.push(block(-0.162, -0.158, 0.04, 0.088, -0.016, 0.016, 0.001));
  red.push(new THREE.CylinderGeometry(0.0125, 0.0125, 0.002, 8).rotateY(Math.PI / 8).rotateX(Math.PI / 2).translate(0.034, 0.077, -W - 0.0025));
  const g = painted(K, [
    ['#f3a70a', yellow], ['#17191b', black], ['#1a2830', glass], ['#fff6d8', light], ['#c9281b', red], ['#f07a10', amber], ['#f1efe6', white],
    ...wheels(0.0255, 0.022, [0.105, -0.09], 0.0515, '#191a1b', '#c9ced0'),
  ], { roughness: 0.3 });
  const name = picture(512, 64, (c, w, h) => { c.fillStyle = '#f3a70a'; c.fillRect(0, 0, w, h); write(c, 'SCHOOL BUS', w / 2, h / 2 + 3, 50, '#17191b'); });
  for (const s of [-1, 1]) { const a = sticker(K, 0.1, 0.0125, name); a.position.set(-0.035, 0.0765, s * (W + 0.0014)); a.rotation.y = s > 0 ? 0 : Math.PI; g.add(a); }
  const stop = sticker(K, 0.018, 0.009, picture(128, 64, (c, w, h) => { c.fillStyle = '#c9281b'; c.fillRect(0, 0, w, h); write(c, 'STOP', w / 2, h / 2 + 3, 46, '#fff'); }));
  stop.position.set(0.034, 0.077, -W - 0.0038); stop.rotation.y = Math.PI; g.add(stop); return g;
}
