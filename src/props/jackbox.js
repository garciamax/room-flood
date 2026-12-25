// A jack-in-the-box that has just jumped out, 34 cm tall. It looks along +z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { painted } from '../shapes.js';
import { bead, block, rod, upright } from '../lean.js';
import { parts, picture, sticker } from '../toys.js';

const B = 0.075, H = 0.145, MID = [0.015, 0.1715, -0.0006];
export default {
  mass: 0.6, rel: 0.2, low: 0.6, make,
  parts: parts(MID, [-B, B, 0, H, -B, B], [-0.036, 0.036, H, 0.33, -0.036, 0.036], [-0.05, 0.05, 0.2, 0.225, -0.03, 0.03]),
};

function make(K) {
  const red = [block(-B, B, 0, H - 0.004, -B, B, 0.004)], yellow = [], blue = [], skin = [], black = [], steel = [], white = [];
  for (const y of [0.004, H - 0.006]) yellow.push(block(-B - 0.002, B + 0.002, y - 0.004, y + 0.006, -B - 0.002, B + 0.002, 0.002));
  for (const a of [-1, 1]) for (const b of [-1, 1]) yellow.push(block(a * B - 0.004, a * B + 0.004, 0.002, H - 0.002, b * B - 0.004, b * B + 0.004, 0.002));
  black.push(block(-B + 0.006, B - 0.006, H - 0.001, H + 0.0008, -B + 0.006, B - 0.006, 0.0005));
  blue.push(block(-B, B, -0.004, 0.004, -2 * B, 0, 0.002).rotateX(1.92).translate(0, H + 0.002, -B - 0.002));   // the lid
  // the spring under a coat, then the head with a hat
  const turns = 5, coil = Array.from({ length: 81 }, (_, i) => { const a = (i / 80) * turns * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * 0.026, H - 0.01 + (i / 80) * 0.075, Math.sin(a) * 0.026); });
  steel.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 90, 0.0024, 5));
  yellow.push(new THREE.CylinderGeometry(0.018, 0.038, 0.05, 28).translate(0, 0.223, 0)); for (const y of [0.212, 0.23]) red.push(bead(0.006, 0, y, 0.032 - (y - 0.212) * 0.4));
  for (const s of [-1, 1]) { blue.push(rod(0.011, [s * 0.016, 0.234, 0], [s * 0.052, 0.213, 0.012], 14)); white.push(bead(0.013, s * 0.058, 0.21, 0.014)); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; white.push(bead(0.0095, Math.cos(a) * 0.024, 0.248, Math.sin(a) * 0.024, [1, 0.6, 1], 12)); }
  skin.push(bead(0.031, 0, 0.276, 0)); red.push(bead(0.0085, 0, 0.274, 0.031), new THREE.TorusGeometry(0.0135, 0.0022, 8, 20, Math.PI).rotateZ(Math.PI).translate(0, 0.2675, 0.0275));
  for (const s of [-1, 1]) {
    white.push(bead(0.0072, s * 0.011, 0.285, 0.0255, [1, 1.25, 0.6], 14)); black.push(bead(0.0036, s * 0.011, 0.285, 0.0297, [1, 1.3, 0.6], 12));
    for (const [y, z] of [[0.292, 0.002], [0.278, -0.004], [0.284, 0.012]]) red.push(bead(0.0125, s * 0.031, y, z));
  }
  blue.push(new THREE.ConeGeometry(0.025, 0.046, 28).translate(0, 0.32, -0.002)); yellow.push(upright(0.027, 0.006, 0, 0.3, -0.002, 28));
  // the crank
  steel.push(rod(0.0035, [B, 0.075, 0], [B + 0.014, 0.075, 0], 10), rod(0.0035, [B + 0.014, 0.075, 0], [B + 0.014, 0.112, 0.012], 10)); white.push(rod(0.006, [B + 0.012, 0.112, 0.012], [B + 0.034, 0.112, 0.012], 12));
  const g = painted(K, [['#c9281b', red], ['#f3b50c', yellow], ['#1c5fa8', blue], ['#f0c39c', skin], ['#17191b', black], ['#c1c6c8', steel], ['#f6f2e6', white]], { roughness: 0.3 }, { porous: 0.1 });
  const star = picture(192, 192, (c, w) => {
    c.fillStyle = '#f6f2e6'; c.fillRect(0, 0, w, w); c.fillStyle = '#1c5fa8'; c.beginPath();
    for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5, r = i % 2 ? 34 : 82; c.lineTo(96 + Math.sin(a) * r, 100 - Math.cos(a) * r); } c.fill();
  });
  const label = sticker(K, 0.105, 0.105, star), one = label.geometry.translate(0, 0.07, B + 0.0006);   // one mesh for all four sides
  label.geometry = mergeGeometries([0, 1, 2, 3].map((i) => one.clone().rotateY((i * Math.PI) / 2))); g.add(label);
  return g;
}
