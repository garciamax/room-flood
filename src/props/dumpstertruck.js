// A garbage truck, 41 cm long, that carries its dumpster on a lift behind it.
import { painted } from '../shapes.js';
import { across, along, block, cut, parts, picture, sticker, upright, wheels, write } from '../toys.js';

const MID = [-0.03, 0.105, 0];
export default {
  mass: 0.85, rel: 0.38, low: 0.5, make,
  parts: parts(MID,
    [-0.145, 0.17, 0.004, 0.07, -0.068, 0.068], [0.08, 0.17, 0.07, 0.165, -0.064, 0.064],
    [-0.15, 0.076, 0.07, 0.2, -0.072, 0.072], [-0.232, -0.166, 0.05, 0.128, -0.062, 0.062]),
};

function make(K) {
  const green = [], white = [], black = [], glass = [], grey = [], light = [], amber = [], bin = [], red = [];
  grey.push(block(-0.14, 0.165, 0.036, 0.058, -0.036, 0.036));
  // a flat-nosed cab
  white.push(cut([[0.082, 0.05], [0.172, 0.05], [0.172, 0.105], [0.163, 0.162], [0.156, 0.168], [0.082, 0.168]], -0.064, 0.064, 0.004));
  green.push(block(0.08, 0.1745, 0.074, 0.084, -0.0655, 0.0655, 0.002));
  glass.push(block(-0.021, 0.021, -0.0012, 0.0012, -0.054, 0.054, 0.001).rotateZ(Math.PI / 2 + 0.156).translate(0.1692, 0.131, 0));
  for (const s of [-1, 1]) {
    const z = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
    glass.push(cut([[0.105, 0.108], [0.16, 0.108], [0.154, 0.15], [0.105, 0.15]], ...z(0.062, 0.0652), 0.0008));
    black.push(block(0.0975, 0.0995, 0.056, 0.16, ...z(0.062, 0.0648), 0.0006)); grey.push(block(0.108, 0.12, 0.095, 0.099, ...z(0.062, 0.068), 0.0015));
    black.push(block(0.164, 0.17, 0.115, 0.148, ...z(0.074, 0.086), 0.002), block(0.165, 0.168, 0.14, 0.143, ...z(0.06, 0.078), 0.001));
    light.push(along(0.0085, 0.006, 0.173, 0.064, s * 0.046, 18)); amber.push(block(0.169, 0.1755, 0.06, 0.068, ...z(0.028, 0.035), 0.001));
    for (const x of [-0.088, -0.04, 0.008, 0.056]) green.push(block(x - 0.004, x + 0.004, 0.066, 0.186, ...z(0.068, 0.0755), 0.0015));   // ribs
    // the lift: an arm and a piston on each side
    grey.push(cut([[-0.172, 0.068], [-0.125, 0.09], [-0.125, 0.104], [-0.178, 0.082]], ...z(0.063, 0.071), 0.001));
    grey.push(across(0.006, 0.014, -0.128, 0.097, s * 0.07, 14)); red.push(block(-0.156, -0.151, 0.062, 0.074, ...z(0.05, 0.064), 0.001));
  }
  // the body and the hopper that swallows the rubbish
  green.push(cut([[-0.1, 0.062], [0.074, 0.062], [0.074, 0.186], [0.064, 0.198], [-0.092, 0.198], [-0.1, 0.19]], -0.07, 0.07, 0.005));
  green.push(cut([[-0.15, 0.056], [-0.098, 0.056], [-0.098, 0.204], [-0.118, 0.204], [-0.152, 0.128], [-0.156, 0.09]], -0.072, 0.072, 0.004));
  black.push(cut([[-0.154, 0.094], [-0.1535, 0.094], [-0.122, 0.19], [-0.128, 0.19], [-0.155, 0.126]], -0.055, 0.055, 0.0004));
  grey.push(block(0.16, 0.178, 0.036, 0.052, -0.064, 0.064, 0.004)); for (let i = 0; i < 3; i++) black.push(block(0.169, 0.1745, 0.088 + i * 0.0065, 0.0915 + i * 0.0065, -0.034, 0.034, 0.001));
  for (const z of [-0.035, 0.035]) amber.push(upright(0.0075, 0.012, 0.125, 0.173, z, 16, 0.0055));
  // the dumpster: sloping front, lid, rim, pockets for the forks, little wheels
  bin.push(cut([[-0.226, 0.054], [-0.176, 0.054], [-0.17, 0.12], [-0.234, 0.104]], -0.055, 0.055, 0.003));
  for (const s of [-1, 1]) {
    bin.push(block(-0.215, -0.176, 0.076, 0.09, Math.min(s * 0.053, s * 0.061), Math.max(s * 0.053, s * 0.061), 0.002));
    for (const x of [-0.218, -0.184]) black.push(across(0.0075, 0.007, x, 0.0495, s * 0.043, 14));
  }
  for (const x of [-0.213, -0.198, -0.183]) bin.push(block(x - 0.003, x + 0.003, 0.057, 0.103, -0.0585, 0.0585, 0.001));
  black.push(cut([[-0.24, 0.1035], [-0.168, 0.1215], [-0.168, 0.1275], [-0.24, 0.1095]], -0.061, 0.061, 0.0015));
  const g = painted(K, [
    ['#2f8f3e', green], ['#f1efe6', white], ['#17191b', black], ['#1a2830', glass], ['#6d7579', grey], ['#fff6d8', light],
    ['#f07a10', amber], ['#c9281b', red], ['#1c5fa8', bin], ...wheels(0.034, 0.03, [0.122, -0.03, -0.102], 0.056, '#191a1b', '#e8e6dc'),
  ], { roughness: 0.32 });
  const map = picture(256, 128, (c, w, h) => {
    c.fillStyle = '#f1efe6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2f8f3e'; c.lineWidth = 9; c.strokeRect(9, 9, w - 18, h - 18);
    write(c, 'CLEAN', w / 2, 46, 48, '#2f8f3e'); write(c, 'CITY', w / 2, 90, 44, '#1c5fa8');
  });
  for (const s of [-1, 1]) {
    const a = sticker(K, 0.082, 0.041, map); a.position.set(-0.016, 0.132, s * 0.0762); a.rotation.y = s > 0 ? 0 : Math.PI; g.add(a);
  }
  return g;
}
