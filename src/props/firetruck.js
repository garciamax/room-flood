// A fire engine, 38 cm long, with a ladder on its roof and hoses in its side.
import * as THREE from 'three';
import { painted } from '../shapes.js';
import { across, along, block, rod, upright, wheels } from '../lean.js';
import { cut, parts, picture, sticker, write } from '../toys.js';

const MID = [0.0034, 0.0873, 0], W = 0.058;
export default {
  mass: 0.8, rel: 0.36, low: 0.5, make,
  parts: parts(MID, [-0.18, 0.185, 0.004, 0.08, -W, W], [0.07, 0.18, 0.08, 0.15, -W, W], [-0.18, 0.07, 0.08, 0.135, -W, W], [-0.175, 0.1, 0.135, 0.17, -0.032, 0.032]),
};

function make(K) {
  const red = [], white = [], glass = [], steel = [], black = [], amber = [], blue = [], hose = [];
  red.push(cut([[0.072, 0.03], [0.184, 0.03], [0.186, 0.088], [0.176, 0.144], [0.168, 0.15], [0.072, 0.15]], -W, W, 0.005));
  red.push(block(-0.18, 0.066, 0.034, 0.134, -W + 0.004, W - 0.004, 0.004)); black.push(block(-0.17, 0.17, 0.022, 0.036, -0.035, 0.035, 0.002));
  white.push(block(-0.182, 0.066, 0.06, 0.066, -W - 0.0005, W + 0.0005, 0.001), block(-0.181, 0.067, 0.131, 0.137, -W + 0.001, W - 0.001, 0.002));
  const slope = Math.atan2(0.056, -0.01);
  glass.push(block(-0.02, 0.02, -0.0012, 0.0012, -0.047, 0.047, 0.001).rotateZ(slope).translate(0.1822, 0.115, 0));
  for (const s of [-1, 1]) {
    const z = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
    glass.push(cut([[0.13, 0.1], [0.172, 0.1], [0.166, 0.136], [0.13, 0.136]], ...z(W - 0.001, W + 0.0012), 0.0006), block(0.083, 0.119, 0.1, 0.136, ...z(W - 0.001, W + 0.0012), 0.001));
    for (const x of [0.078, 0.125]) black.push(block(x, x + 0.0015, 0.045, 0.142, ...z(W - 0.001, W + 0.0008), 0.0004));
    steel.push(block(0.128, 0.139, 0.088, 0.0915, ...z(W, W + 0.004), 0.001), block(0.083, 0.093, 0.088, 0.0915, ...z(W, W + 0.004), 0.001));
    // lockers with rolling fronts, one of them open with a reel of hose
    for (const [a, b] of [[-0.172, -0.118], [-0.058, 0.008]]) {
      steel.push(block(a, b, 0.071, 0.127, ...z(W - 0.006, W - 0.002), 0.001));
      for (let y = 0.076; y < 0.126; y += 0.006) steel.push(block(a + 0.001, b - 0.001, y, y + 0.0042, ...z(W - 0.004, W - 0.0005), 0.001));
    }
    black.push(block(-0.112, -0.064, 0.071, 0.127, ...z(W - 0.006, W - 0.003), 0.001), block(0.014, 0.06, 0.071, 0.127, ...z(W - 0.006, W - 0.003), 0.001));
    for (const r of [0.021, 0.0155, 0.01]) hose.push(new THREE.TorusGeometry(r, 0.0032, 8, 30).translate(-0.088, 0.099, s * (W - 0.001)));
    steel.push(across(0.006, 0.008, -0.088, 0.099, s * (W - 0.001), 14));
    for (const [x, y] of [[0.026, 0.113], [0.047, 0.113], [0.026, 0.086]]) { steel.push(across(0.0075, 0.004, x, y, s * (W - 0.002), 18)); white.push(across(0.0055, 0.0042, x, y, s * (W - 0.0015), 16)); }
    red.push(across(0.0065, 0.006, 0.047, 0.086, s * (W - 0.001), 14));
    amber.push(along(0.0095, 0.004, 0.186, 0.055, s * 0.043, 18)); blue.push(upright(0.0095, 0.014, 0.145, 0.157, s * 0.034, 18, 0.008));
    black.push(block(0.17, 0.175, 0.112, 0.133, ...z(0.067, 0.074), 0.002), block(0.171, 0.174, 0.12, 0.123, ...z(W - 0.004, 0.069), 0.001));
  }
  white.push(block(0.183, 0.1885, 0.03, 0.044, -0.056, 0.056, 0.002)); steel.push(block(0.184, 0.188, 0.05, 0.078, -0.028, 0.028, 0.001), block(0.135, 0.155, 0.149, 0.152, -0.046, 0.046, 0.001));
  for (let i = 0; i < 4; i++) black.push(block(0.186, 0.1888, 0.053 + i * 0.006, 0.056 + i * 0.006, -0.025, 0.025, 0.0006));
  // the ladder on a turntable
  steel.push(upright(0.026, 0.012, -0.12, 0.141, 0, 28)); red.push(block(-0.14, -0.1, 0.144, 0.158, -0.022, 0.022, 0.003));
  for (const s of [-1, 1]) for (const y of [0.156, 0.172]) white.push(rod(0.0028, [-0.176, y, s * 0.024], [0.112, y, s * 0.024], 10));
  for (let x = -0.17; x < 0.11; x += 0.02) { white.push(rod(0.002, [x, 0.156, -0.024], [x, 0.156, 0.024], 8)); for (const s of [-1, 1]) white.push(rod(0.0015, [x, 0.156, s * 0.024], [x + 0.01, 0.172, s * 0.024], 6)); }
  const g = painted(K, [['#c4231a', red], ['#f3f0e6', white], ['#1a2a33', glass], ['#c1c6c8', steel], ['#17191b', black], ['#ffe9b0', amber], ['#1a62d6', blue], ['#e6d6a8', hose],
    ...wheels(0.03, 0.026, [0.118, -0.115], 0.052, '#191a1b', '#c1c6c8')], { roughness: 0.25 });
  const name = picture(256, 48, (c, w, h) => { c.fillStyle = '#c4231a'; c.fillRect(0, 0, w, h); write(c, 'FIRE', w / 2, h / 2 + 3, 40, '#f3f0e6'); });
  for (const s of [-1, 1]) { const m = sticker(K, 0.056, 0.0105, name); m.position.set(0.1, 0.078, s * (W + 0.0005)); m.rotation.y = s > 0 ? 0 : Math.PI; g.add(m); }
  return g;
}
