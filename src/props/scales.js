// Shop scales in red enamel, with a pan on top and a dial that both sides of the counter can read. The dial faces +z.
import * as THREE from 'three';
import { lathe, painted } from '../shapes.js';
import { block, ringed, rod, upright } from '../lean.js';
import { cut, parts, picture, write } from '../toys.js';

const H = 0.4, MID = [0, H / 2, 0];
export default {
  mass: 6.5, rel: 1.7, low: 0.3, make,
  parts: parts(MID, [-0.115, 0.115, 0, 0.05, -0.09, 0.09], [-0.09, 0.09, 0.05, 0.33, -0.045, 0.045], [-0.13, 0.13, 0.365, H, -0.13, 0.13]),
};

function make(K) {
  const red = [block(-0.115, 0.115, 0.012, 0.045, -0.09, 0.09, 0.008)], steel = [], dark = [], cream = [];
  for (const x of [-0.09, 0.09]) for (const z of [-0.066, 0.066]) dark.push(upright(0.014, 0.014, x, 0.007, z));
  red.push(cut([[-0.075, 0.04], [0.075, 0.04], [0.1, 0.11], [0.112, 0.2], [0.088, 0.29], [0.04, 0.325], [-0.04, 0.325], [-0.088, 0.29], [-0.112, 0.2], [-0.1, 0.11]], -0.042, 0.042, 0.007));
  for (const s of [-1, 1]) steel.push(ringed(0.0915, 0.006).translate(0, 0.196, s * 0.0425));
  steel.push(rod(0.009, [0, 0.32, 0], [0, 0.372, 0]), rod(0.02, [0, 0.366, 0], [0, 0.374, 0]));
  steel.push(lathe([[0.0005, 0.372], [0.1, 0.374], [0.13, 0.388], [0.138, 0.4], [0.134, 0.4], [0.127, 0.391], [0.099, 0.378], [0.0005, 0.376]], 48));
  cream.push(block(-0.045, 0.045, 0.052, 0.076, 0.043, 0.0445, 0.0005));
  const g = painted(K, [['#a51d18', red], ['#1a1c1d', dark], ['#efe6cf', cream]], { roughness: 0.22 });
  g.add(painted(K, [['#c9cdce', steel]], { roughness: 0.22, metalness: 0.95 }).children[0]);
  const N = K.LITE ? 128 : 256, face = picture(N, N, (c) => {
    c.scale(N / 256, N / 256); c.fillStyle = '#f4eedd'; c.fillRect(0, 0, 256, 256); c.translate(128, 128); c.strokeStyle = '#1b1b1b';
    for (let i = 0; i <= 50; i++) { const a = -2.2 + (i / 50) * 4.4, r = i % 5 ? 104 : 94; c.lineWidth = i % 5 ? 1.5 : 4; c.beginPath(); c.moveTo(Math.sin(a) * 114, -Math.cos(a) * 114); c.lineTo(Math.sin(a) * r, -Math.cos(a) * r); c.stroke(); }
    for (let i = 0; i <= 5; i++) { const a = -2.2 + (i / 5) * 4.4; write(c, String(i), Math.sin(a) * 76, -Math.cos(a) * 76, 27, '#1b1b1b', 'Georgia, serif'); }
    write(c, 'kg', 0, 52, 26, '#a51d18', 'Georgia, serif'); c.rotate(-2.2); c.fillStyle = '#a51d18'; c.beginPath(); c.moveTo(-5, 20); c.lineTo(0, -98); c.lineTo(5, 20); c.fill(); c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill();
  });
  const look = K.std({ map: face, roughness: 0.25 }, { porous: 0 });
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.09, 44), look); m.position.set(0, 0.196, s * 0.0432); m.rotation.y = s > 0 ? 0 : Math.PI; m.receiveShadow = true; g.add(m); }
  return g;
}
