// A candle in an iron stick. Water puts it out, and only a reset lights it again.
import * as THREE from 'three';
import { assemble, lathe } from '../shapes.js';
import { bead, upright } from '../toys.js';

const GLOW = 3.2;
export default { mass: 0.7, rel: 2.6, low: 0.5, make, moved, parts: [[0, -0.12, 0, 0.055, 0.02, 0.055], [0, 0.02, 0, 0.022, 0.12, 0.022]] };

const IRON = [[0.001, 0], [0.058, 0], [0.062, 0.004], [0.062, 0.014], [0.056, 0.012], [0.05, 0.008], [0.02, 0.014], [0.011, 0.026],
  [0.009, 0.05], [0.014, 0.058], [0.009, 0.066], [0.009, 0.1], [0.026, 0.112], [0.028, 0.12], [0.02, 0.118], [0.0185, 0.142], [0.001, 0.142]];
const WAX = [[0.001, 0.13], [0.0155, 0.13], [0.0155, 0.246], [0.0145, 0.252], [0.011, 0.25], [0.004, 0.245], [0.001, 0.244]];

function make(K) {
  const iron = K.std({ color: 0x2a2927, roughness: 0.6, metalness: 0.6 }, { porous: 0.05 });
  const wax = K.std({ color: 0xe9d9ae, roughness: 0.45, emissive: 0xff9a3c, emissiveIntensity: 0.12 }, { porous: 0 });
  const runs = [[0.4, 0.226, 2.2], [2.3, 0.236, 1.5], [4.1, 0.212, 2.9], [5.2, 0.24, 1.2]].map(([a, y, l]) =>
    bead(0.0042, Math.cos(a) * 0.0148, y, Math.sin(a) * 0.0148, [1, l * 1.9, 1], 10));
  const g = assemble([iron, lathe(IRON, 28)], [wax, lathe(WAX, 24), ...runs], [K.mats.dark, upright(0.0012, 0.014, 0, 0.25, 0, 6)]);
  const fire = new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffa040, emissiveIntensity: 26 });
  const flame = new THREE.Mesh(lathe([[0.0001, 0], [0.0036, 0.004], [0.0046, 0.009], [0.0034, 0.017], [0.0014, 0.026], [0.0001, 0.032]], 14), fire);
  flame.name = 'flame'; flame.position.y = 0.252;
  const light = new THREE.PointLight(0xff9d4a, GLOW, 7, 2); light.name = 'glow'; light.position.y = 0.3;
  g.add(flame, light); return g;
}

function moved(b) {
  const flame = b.mesh.getObjectByName('flame'); if (!flame) return;
  const [x, y, z] = b.home.pos, back = b.wet === 0 && Math.hypot(b.pos.x - x, b.pos.y - y, b.pos.z - z) < 0.02;
  if (b.wet > 0.6) b.out = true; else if (back) b.out = false;
  flame.visible = !b.out; b.mesh.getObjectByName('glow').intensity = b.out ? 0 : GLOW;
}
