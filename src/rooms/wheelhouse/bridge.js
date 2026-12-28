// What a helmsman needs: the post of the wheel, the compass in its binnacle, the telegraph to the engine room, and the
// speaking tube, up which the water comes.
import * as THREE from 'three';
import { lathe, merge, stretch } from '../../shapes.js';
import { bead, block, ringed, rod, swept, upright } from '../../lean.js';
import { picture, write } from '../../toys.js';
import { COMPASS, STAND, TELEGRAPH, TUBE, WHEEL } from './layout.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const facing = (K, r, map, glow = 0) => new THREE.Mesh(new THREE.CircleGeometry(r, 56), K.std({ map, roughness: 0.35, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: glow }, { porous: 0 }));

export function addStand(scene, { mahogany, brass, beam }) {
  const { x: [a, b], z: [c, d], top } = STAND, m = (a + b) / 2, { y, z } = WHEEL, wood = [], metal = [];
  wood.push(beam(a, b, 0, 0.12, c, d), beam(a + 0.03, b - 0.03, 0.12, top - 0.1, c + 0.03, d - 0.03), beam(a, b, top - 0.1, top - 0.04, c, d), beam(a + 0.03, b - 0.03, top - 0.04, top, c + 0.03, d - 0.03));
  for (const [p, q, r, s] of [[a + 0.03, a + 0.08, 0.12, top - 0.1], [b - 0.08, b - 0.03, 0.12, top - 0.1]]) wood.push(beam(p, q, r, s, d - 0.03, d - 0.018));
  metal.push(rod(0.075, [m, y, d - 0.03], [m, y, d - 0.005], 40), rod(0.028, [m, y, d - 0.02], [m, y, z], 24));
  for (let i = 0; i < 6; i++) metal.push(bead(0.008, m + Math.cos(i * 1.047) * 0.058, y + Math.sin(i * 1.047) * 0.058, d - 0.004, [1, 1, 0.6], 10));
  metal.push(block(a - 0.004, b + 0.004, 0.02, 0.05, c - 0.004, d + 0.004, 0.003), block(m - 0.09, m + 0.09, 0.5, 0.56, d - 0.03, d - 0.025, 0.002));
  merge(wood, mahogany, scene); merge(metal, brass, scene);
}

export function addCompass(scene, K, { mahogany, brass, dark, red, green }) {
  const { x, z, r, top } = COMPASS, at = (g) => g.translate(x, 0, z), low = top - 0.3;
  merge([at(stretch(lathe([[0, 0], [r, 0], [r, 0.07], [r * 0.86, 0.1], [r * 0.74, 0.15], [r * 0.74, low - 0.1], [r * 0.9, low - 0.04], [r, low], [0, low]], 8), 1.2, 0.9))], mahogany, scene);
  // the bowl, and a hood with an opening towards the helmsman
  const metal = [at(lathe([[r * 0.97, low], [r, low + 0.01], [r, low + 0.06], [r * 0.93, low + 0.07], [r * 0.93, low + 0.09]], 48))];
  const hood = new THREE.SphereGeometry(r * 0.93, 44, 24, 0.95 + Math.PI / 2, Math.PI * 2 - 1.9, 0, Math.PI / 2).scale(1, 1.12, 1).translate(x, low + 0.085, z);
  metal.push(hood, upright(0.03, 0.03, x, top - 0.012, z, 24), bead(0.02, x, top + 0.006, z));
  const card = facing(K, r * 0.86, rose(K), 0.25); card.rotation.x = -Math.PI / 2 + 0.22; card.position.set(x, low + 0.095, z + 0.01); scene.add(card);
  metal.push(ringed(r * 0.88, 0.008).rotateX(-Math.PI / 2 + 0.22).translate(x, low + 0.097, z + 0.01));
  for (const s of [-1, 1]) metal.push(block(x + s * 0.24 - 0.07, x + s * 0.24 + 0.07, low - 0.02, low, z - 0.03, z + 0.03, 0.004));
  const m = merge(metal, brass, scene); m.material = brass.clone(); m.material.side = THREE.DoubleSide; m.material.onBeforeCompile = brass.onBeforeCompile; m.material.customProgramCacheKey = brass.customProgramCacheKey;
  // the two iron balls that make up for the iron of the ship
  for (const [s, mat] of [[-1, red], [1, green]]) merge([bead(0.085, x + s * 0.275, low + 0.08, z)], mat, scene);
  merge([upright(r + 0.03, 0.02, x, 0.01, z, 40)], dark, scene);
}

const rose = (K) => picture(K.LITE ? 256 : 512, K.LITE ? 256 : 512, (g, W) => {
  g.scale(W / 512, W / 512); g.fillStyle = '#f3ecd6'; g.fillRect(0, 0, 512, 512); g.translate(256, 256); g.strokeStyle = g.fillStyle = '#1b2430';
  g.lineWidth = 3; for (const r of [236, 206]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
  for (let i = 0; i < 72; i++) { g.save(); g.rotate((i * Math.PI) / 36); g.fillRect(-1.5, -236, 3, i % 2 ? 14 : 28); g.restore(); }
  for (let i = 0; i < 16; i++) {
    const l = i % 4 === 0 ? 150 : i % 2 === 0 ? 118 : 78; g.save(); g.rotate((i * Math.PI) / 8 + (i % 2 ? 0 : 0));
    for (const s of [-1, 1]) { g.fillStyle = s < 0 ? '#1b2430' : '#b98a35'; g.beginPath(); g.moveTo(0, 0); g.lineTo(s * l * 0.15, -l * 0.24); g.lineTo(0, -l); g.fill(); }
    g.restore();
  }
  ['N', 'E', 'S', 'W'].forEach((t, i) => { g.save(); g.rotate((i * Math.PI) / 2); write(g, t, 0, -178, 48, i ? '#1b2430' : '#b3261c', SERIF); g.restore(); });
});

export function addTelegraph(scene, K, { brass, dark }) {
  const { x, z, top } = TELEGRAPH, r = 0.17, y = top - r, d = 0.055, metal = [];
  metal.push(lathe([[0, 0], [0.15, 0], [0.15, 0.025], [0.12, 0.045], [0.06, 0.075], [0.045, 0.12], [0.042, y - r - 0.02], [0.06, y - r + 0.01], [0.06, y - r + 0.05], [0, y - r + 0.05]], 36).translate(x, 0, z));
  metal.push(rod(r, [x, y, z - d], [x, y, z + d], 56), ringed(r - 0.004, 0.011).translate(x, y, z + d), ringed(r - 0.004, 0.011).translate(x, y, z - d));
  const dial = facing(K, r - 0.012, orders(K), 0.12); dial.position.set(x, y, z + d + 0.002); scene.add(dial);
  // the lever stands at half ahead, and the engine room has answered
  const a = 0.62, tip = (l, w) => [x + Math.sin(a) * l, y + Math.cos(a) * l, z + w];
  metal.push(rod(0.026, [x, y, z + d], [x, y, z + d + 0.03], 24), rod(0.009, tip(0, d + 0.022), tip(0.215, d + 0.022), 12), rod(0.009, [x, y, z + d + 0.022], tip(-0.06, d + 0.022), 12));
  merge(metal, brass, scene); merge([rod(0.0145, tip(0.205, d + 0.022), tip(0.285, d + 0.022), 16), bead(0.0145, ...tip(0.285, d + 0.022), [1, 1, 1], 14)], dark, scene);
}

const orders = (K) => picture(K.LITE ? 256 : 512, K.LITE ? 256 : 512, (g, W) => {
  g.scale(W / 512, W / 512); g.fillStyle = '#f5f1e4'; g.fillRect(0, 0, 512, 512); g.translate(256, 256);
  const all = [['STOP', 0, '#b3261c'], ['SLOW', 40, '#1c2733'], ['HALF', 80, '#1c2733'], ['FULL', 120, '#1c2733'], ['SLOW', -40, '#1c2733'], ['HALF', -80, '#1c2733'], ['FULL', -120, '#1c2733']];
  g.strokeStyle = '#1c2733'; g.lineWidth = 4;
  for (const [t, deg, ink] of all) {
    const a = (deg * Math.PI) / 180; g.save(); g.rotate(a); if (t === 'STOP') { g.fillStyle = '#f0c9c0'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 238, -Math.PI / 2 - 0.349, -Math.PI / 2 + 0.349); g.fill(); }
    write(g, t, 0, -190, 42, ink, 'Arial, sans-serif'); g.rotate(0.349); g.beginPath(); g.moveTo(0, -90); g.lineTo(0, -238); g.stroke(); g.restore();
  }
  g.beginPath(); g.arc(0, 0, 90, 0, 7); g.stroke(); write(g, 'AHEAD', 118, 6, 24, '#1c2733', 'Arial, sans-serif'); write(g, 'ASTERN', -122, 6, 24, '#1c2733', 'Arial, sans-serif');
  write(g, 'ENGINE ROOM', 0, 196, 25, '#1c2733', SERIF);
});

// Brass pipe out of the deck, bent over to a mouth like a trumpet's. Returns the whistle that plugs it: it swings aside.
export function addTube(scene, { brass, dark }) {
  const { x, z, top, reach } = TUBE, r = 0.024, metal = [];
  metal.push(upright(0.06, 0.02, x, 0.01, z, 28), rod(r, [x, 0, z], [x, top - 0.12, z], 24));
  metal.push(swept([[x, top - 0.13, z, r], [x, top - 0.07, z + 0.006, r], [x, top - 0.02, z + 0.045, r], [x, top, z + 0.095, r]], 40, 24));
  for (const y of [0.35, 0.85]) metal.push(upright(0.032, 0.04, x, y, z, 24));
  const horn = lathe([[0.022, 0], [0.024, 0.02], [0.032, 0.045], [0.05, 0.066], [0.056, 0.07], [0.053, 0.066], [0.03, 0.04], [0.019, 0.02]], 32);
  metal.push(horn.rotateX(Math.PI / 2 - 0.18).translate(x, top - 0.004, z + 0.09));
  merge(metal, brass, scene); merge([new THREE.CircleGeometry(0.03, 24).rotateX(-0.18).translate(x, top + 0.003, z + 0.13)], dark, scene);
  const plug = new THREE.Group(); plug.position.set(x + 0.05, top + 0.05, z + reach - 0.01); scene.add(plug);
  merge([rod(0.034, [-0.05, -0.045, -0.014], [-0.05, -0.045, 0.012], 24), rod(0.012, [-0.05, -0.045, 0.01], [-0.05, -0.045, 0.045], 14), rod(0.005, [0, 0, 0], [-0.05, -0.045, 0], 8), bead(0.009, 0, 0, 0)], brass, plug);
  return plug;
}
