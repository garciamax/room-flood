// An old cash register, 38 cm wide. Its keys face +z. It is heavy.
import { painted } from '../shapes.js';
import { across, block, rod, upright } from '../lean.js';
import { cut, parts, picture, sticker, write } from '../toys.js';

const W = 0.17, MID = [0.012, 0.205, 0.011];
export default {
  mass: 14, rel: 1.5, low: 0.4, make,
  parts: parts(MID, [-W - 0.012, W + 0.012, 0, 0.1, -0.16, 0.17], [-W, W, 0.1, 0.29, -0.15, 0.02], [-W, W, 0.1, 0.19, 0.02, 0.12], [-0.13, 0.13, 0.29, 0.41, -0.11, -0.03]),
};

function make(K) {
  const red = [], gold = [], cream = [], dark = [], wood = [];
  wood.push(block(-W - 0.012, W + 0.012, 0, 0.022, -0.16, 0.17, 0.005)); red.push(block(-W - 0.004, W + 0.004, 0.022, 0.1, -0.152, 0.158, 0.004));
  // the body: a side view, from the back to the slope with the keys
  red.push(cut([[-0.15, 0.1], [0.145, 0.1], [0.14, 0.128], [0.03, 0.225], [-0.01, 0.285], [-0.05, 0.3], [-0.15, 0.3]].map(([z, y]) => [-z, y]).reverse(), -W, W, 0.006).rotateY(-Math.PI / 2 + Math.PI));
  gold.push(block(-W + 0.012, W - 0.012, 0.034, 0.088, 0.156, 0.163, 0.002)); red.push(block(-W + 0.02, W - 0.02, 0.042, 0.08, 0.16, 0.165, 0.002)); gold.push(across(0.011, 0.02, 0, 0.061, 0.172, 20));
  for (let row = 0; row < 4; row++) for (let i = 0; i < 7; i++) {   // rows of keys going up the slope
    const x = (i - 3) * 0.04, z = 0.118 - row * 0.025, y = 0.152 + row * 0.0215;
    gold.push(rod(0.0028, [x, y - 0.018, z - 0.006], [x, y + 0.012, z + 0.008], 8));
    (i === 6 ? dark : cream).push(upright(0.0125, 0.006, 0, 0, 0, 20).rotateX(0.55).translate(x, y + 0.014, z + 0.009)); gold.push(upright(0.0142, 0.004, 0, 0, 0, 20).rotateX(0.55).translate(x, y + 0.0115, z + 0.0075));
  }
  // the window with the price, and its frame
  gold.push(block(-0.13, 0.13, 0.297, 0.31, -0.115, -0.025, 0.004), block(-0.13, 0.13, 0.385, 0.4, -0.105, -0.035, 0.005), block(-0.05, 0.05, 0.398, 0.41, -0.09, -0.05, 0.004));
  for (const s of [-1, 1]) gold.push(block(s * 0.122 - 0.008, s * 0.122 + 0.008, 0.305, 0.39, -0.1, -0.04, 0.003));
  dark.push(block(-0.118, 0.118, 0.306, 0.388, -0.075, -0.062, 0.002));
  // the crank
  gold.push(rod(0.007, [W, 0.17, -0.04], [W + 0.022, 0.17, -0.04], 14), rod(0.006, [W + 0.02, 0.17, -0.04], [W + 0.02, 0.255, -0.01], 12)); wood.push(rod(0.0105, [W + 0.014, 0.255, -0.01], [W + 0.036, 0.255, -0.01], 16));
  for (const y of [0.112, 0.27]) gold.push(block(-W - 0.001, W + 0.001, y, y + 0.005, -0.148, y > 0.2 ? -0.012 : 0.138, 0.001));
  const g = painted(K, [['#8e1f1a', red], ['#c99a3c', gold], ['#f2ecda', cream], ['#1a1c1d', dark], ['#5b3218', wood]], { roughness: 0.28, metalness: 0.35 });
  const price = picture(384, 128, (c, w, h) => { c.fillStyle = '#1a1c1d'; c.fillRect(0, 0, w, h); ['4', '9', '5'].forEach((t, i) => { c.fillStyle = '#f2ecda'; c.fillRect(24 + i * 116, 12, 104, 104); write(c, t, 76 + i * 116, 68, 92, '#16181a'); }); });
  for (const s of [-1, 1]) { const m = sticker(K, 0.22, 0.073, price); m.position.set(0, 0.347, -0.0685 + s * 0.0075); m.rotation.y = s > 0 ? 0 : Math.PI; g.add(m); }
  return g;
}
