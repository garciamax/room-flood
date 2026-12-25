// The engine of the toy train, 21 cm long. Its driving wheels turn as it goes.
import * as THREE from 'three';
import { painted } from '../shapes.js';
import { across, along, bead, block, cut, parts, rod, upright } from '../toys.js';
import { roof } from '../wagon.js';

const MID = [0, 0.0655, 0], R = 0.0225, DRIVE = [0.022, -0.028], CRANK = 0.011;
export default {
  mass: 0.5, rel: 0.75, low: 0.6, rides: true, make, moved,
  parts: parts(MID, [-0.095, 0.1, 0.003, 0.05, -0.036, 0.036], [-0.022, 0.085, 0.05, 0.095, -0.027, 0.027], [-0.095, -0.022, 0.05, 0.128, -0.04, 0.04]),
};

function moved(b) {
  b.turning ??= b.mesh.getObjectsByProperty('name', 'axle'); b.bars ??= b.mesh.getObjectByName('bars');
  if (b.rolled === undefined || !b.bars) return;   // not on a track, or played without a picture
  const a = -b.rolled / R; for (const w of b.turning) w.rotation.z = a;
  b.bars.position.set(b.bars.userData.x + Math.cos(a) * CRANK, b.bars.userData.y + Math.sin(a) * CRANK, 0);
}

function axle(K) {
  const red = [], steel = [], hoop = (s) => new THREE.TorusGeometry(R - 0.003, 0.003, 8, 28).translate(0, 0, s * 0.029);
  for (const s of [-1, 1]) {
    red.push(hoop(s), across(0.006, 0.007, 0, 0, s * 0.029, 14), across(0.0035, 0.008, CRANK, 0, s * 0.031, 12));
    steel.push(across(R + 0.0008, 0.002, 0, 0, s * 0.0255, 28));
    for (let i = 0; i < 8; i++) red.push(new THREE.BoxGeometry(R - 0.004, 0.0024, 0.003).translate((R - 0.004) / 2, 0, s * 0.0292).rotateZ((i * Math.PI) / 4));
  }
  steel.push(across(0.003, 0.056, 0, 0, 0, 10));
  const g = painted(K, [['#c9281b', red], ['#4a4f52', steel]]).children[0]; g.name = 'axle'; return g;
}

function make(K) {
  const green = [], red = [], black = [], brass = [], glass = [], steel = [];
  black.push(block(-0.092, 0.088, 0.034, 0.044, -0.022, 0.022, 0.002));
  green.push(along(0.0255, 0.104, 0.03, 0.0715, 0, 32)); black.push(along(0.0268, 0.018, 0.08, 0.0715, 0, 32), along(0.021, 0.004, 0.0905, 0.0715, 0, 28));
  for (const x of [0.056, 0.022, -0.01]) brass.push(along(0.0262, 0.0035, x, 0.0715, 0, 32));
  brass.push(along(0.004, 0.004, 0.0935, 0.0715, 0, 12));
  black.push(upright(0.0085, 0.03, 0.073, 0.108, 0, 20, 0.0105)); brass.push(upright(0.013, 0.005, 0.073, 0.1245, 0, 22, 0.0115)); black.push(upright(0.008, 0.001, 0.073, 0.1272, 0, 16));
  brass.push(bead(0.0125, 0.036, 0.0985, 0, [1, 1.05, 1]), upright(0.0035, 0.012, 0.006, 0.1, 0, 12), bead(0.0045, 0.006, 0.107, 0));
  // the cab
  for (const s of [-1, 1]) {
    const z = s > 0 ? [0.033, 0.038] : [-0.038, -0.033];
    red.push(cut([[-0.09, 0.044], [-0.024, 0.044], [-0.024, 0.118], [-0.09, 0.118]], ...z, 0.001)); glass.push(block(-0.071, -0.041, 0.084, 0.108, s > 0 ? 0.0365 : -0.0392, s > 0 ? 0.0392 : -0.0365, 0.001));
    brass.push(block(-0.073, -0.039, 0.081, 0.084, s > 0 ? 0.0365 : -0.0396, s > 0 ? 0.0396 : -0.0365, 0.001));
    green.push(block(-0.022, 0.066, 0.045, 0.049, s > 0 ? 0.02 : -0.036, s > 0 ? 0.036 : -0.02, 0.001)); black.push(block(0.05, 0.08, 0.024, 0.044, s > 0 ? 0.022 : -0.036, s > 0 ? 0.036 : -0.022, 0.003));
    steel.push(across(0.0125, 0.007, 0.071, 0.0125, s * 0.0285, 22)); brass.push(rod(0.0012, [-0.02, 0.0855, s * 0.0235], [0.075, 0.0855, s * 0.0235]));
    black.push(along(0.007, 0.006, 0.0985, 0.036, s * 0.021, 16)); steel.push(across(0.012, 0.007, -0.075, 0.012, s * 0.0285, 22));
  }
  red.push(block(-0.029, -0.024, 0.044, 0.118, -0.036, 0.036, 0.001), block(-0.09, -0.086, 0.044, 0.08, -0.036, 0.036, 0.001), block(0.086, 0.096, 0.026, 0.046, -0.034, 0.034, 0.002));
  black.push(...roof(0.037, 0.041, 0.115, 0.012).map((g) => g.translate(-0.057, 0, 0)));
  brass.push(along(0.0075, 0.009, 0.089, 0.103, 0, 18), block(0.082, 0.087, 0.094, 0.1, -0.003, 0.003, 0.001)); steel.push(rod(0.002, [-0.09, 0.03, 0], [-0.103, 0.03, 0]));
  red.push(cut([[0.094, 0.006], [0.105, 0.006], [0.098, 0.028], [0.094, 0.028]], -0.03, 0.03, 0.001));
  const g = painted(K, [['#1f6b3a', green], ['#c9281b', red], ['#1b1d1f', black], ['#d9a93c', brass], ['#1a2830', glass], ['#555b5e', steel]], { roughness: 0.3 });
  const first = axle(K); DRIVE.forEach((x, i) => { const a = i ? first.clone() : first; a.position.set(x, R, 0); g.add(a); });
  const bars = painted(K, [['#c4c9cb', ...[-1, 1].map((s) => block(DRIVE[1] - 0.005, DRIVE[0] + 0.005, -0.0028, 0.0028, s * 0.0345 - 0.0012, s * 0.0345 + 0.0012, 0.0008))]]).children[0];
  bars.name = 'bars'; Object.assign(bars.userData, { x: 0, y: R }); bars.position.set(CRANK, R, 0); g.add(bars); return g;
}
