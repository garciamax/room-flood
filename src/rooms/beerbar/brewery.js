// What the beer comes from: the head of a great cask in the wall, and an open copper kettle under its hood.
import * as THREE from 'three';
import { bowl, loft } from '../../basins.js';
import { lathe, merge, stretch } from '../../shapes.js';
import { bead, block, ringed, rod, swept, upright } from '../../lean.js';
import { picture, sticker, write } from '../../toys.js';
import { ROOM } from '../../config.js';
import { CASK, HOOD, KETTLE, PIER } from './layout.js';

// Returns what takes the bung out.
export function addCask(scene, K, { wood, oak, brass, dark, beam }) {
  const { x, y, z, r, bung } = CASK, back = PIER.x[1], iron = K.std({ color: 0x2a2b2d, roughness: 0.5, metalness: 0.7 }, { porous: 0.05 });
  const head = [], ring = [], hoop = [], metal = [], face = x - 0.035, n = 11, w = (2 * (r - 0.06)) / n;
  // the head: upright boards cut to a circle, sunk between the ends of the staves
  for (let i = 0; i < n; i++) {
    const a = -(r - 0.06) + i * w + 0.0015, b = a + w - 0.003, m = (Math.abs(a) < Math.abs(b) ? a : b), reach = Math.sqrt((r - 0.04) ** 2 - m * m);
    head.push(beam(face - 0.04, face - (i % 3) * 0.0012, y - reach, y + reach, z + a, z + b));
  }
  const staves = 40;
  for (let i = 0; i < staves; i++) {
    const a = (i / staves) * Math.PI * 2, k = (Math.PI * 2 * r) / staves;
    ring.push(beam(back - 0.02, x - (i % 4) * 0.0015, r - 0.055, r, -k / 2 + 0.001, k / 2 - 0.001, 1.6).rotateX(a).translate(0, y, z));
  }
  merge(head, oak, scene); merge(ring, wood, scene);
  for (const q of [back + 0.03]) hoop.push(new THREE.CylinderGeometry(r + 0.006, r + 0.006, 0.05, 72, 1, true).rotateZ(Math.PI / 2).translate(q, y, z));
  for (let i = 0; i < 3; i++) hoop.push(new THREE.SphereGeometry(0.011, 10, 8).translate(back + 0.03, y + Math.cos(2.2 + i * 0.05) * (r + 0.006), z + Math.sin(2.2 + i * 0.05) * (r + 0.006)));
  // a crosspiece holds the boards of the head, and the cask lies on a beam
  const cross = [beam(face, face + 0.045, y + 0.02, y + 0.16, z - r + 0.075, z + r - 0.075), beam(back, x + 0.05, y - r - 0.13, y - r + 0.01, z - 0.55, z + 0.55)];
  for (const s of [-1, 1]) cross.push(beam(back, x + 0.03, y - r - 0.42, y - r - 0.13, z + s * 0.42 - 0.05, z + s * 0.42 + 0.05)); merge(cross, wood, scene);
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) metal.push(bead(0.014, face + 0.047, y + 0.055 + i * 0.07, z + s * 0.6, [0.6, 1, 1]));
  // a plate, the hole for the bung with a brass collar, and a small tap beside it
  metal.push(ringed(0.05, 0.009).rotateY(Math.PI / 2).translate(face + 0.004, bung, z), rod(0.014, [face, bung - 0.06, z + 0.3], [face + 0.09, bung - 0.06, z + 0.3]), bead(0.022, face + 0.07, bung - 0.06, z + 0.3), rod(0.011, [face + 0.09, bung - 0.055, z + 0.3], [face + 0.09, bung - 0.12, z + 0.3]), rod(0.006, [face + 0.07, bung - 0.05, z + 0.3], [face + 0.07, bung + 0.01, z + 0.3]), rod(0.008, [face + 0.07, bung + 0.01, z + 0.265], [face + 0.07, bung + 0.01, z + 0.335]));
  merge(hoop, iron, scene); merge(metal, brass, scene); merge([rod(0.045, [face - 0.03, bung, z], [face + 0.004, bung, z])], dark, scene);
  const plate = sticker(K, 0.62, 0.31, picture(1024, 512, (g, W, H) => {
    g.fillStyle = '#15382a'; g.fillRect(0, 0, W, H); g.strokeStyle = '#d9b253'; g.lineWidth = 14; g.strokeRect(26, 26, W - 52, H - 52); g.lineWidth = 4; g.strokeRect(48, 48, W - 96, H - 96);
    write(g, 'OLD CASK', W / 2, 176, 150, '#ecca73', 'Georgia, serif'); write(g, 'LAGER · 2000 LITRES', W / 2, 312, 66, '#f2e6c4', 'Georgia, serif'); write(g, 'please leave the bung alone', W / 2, 408, 48, '#d9b253', 'italic Georgia, serif');
  })); plate.position.set(face + 0.004, y + 0.4, z); plate.rotation.y = Math.PI / 2; scene.add(plate);
  const plug = merge([rod(0.043, [-0.02, 0, 0], [0.05, 0, 0]), rod(0.05, [0.05, 0, 0], [0.062, 0, 0])], wood, scene); plug.position.set(face, bung, z);
  return (open) => { plug.position.x = face + open * 0.4; plug.visible = open < 0.15; };
}

// Returns what turns the wheel on its pipe.
export function addKettle(scene, K, { copper, brass, steel, dark }, high) {
  const B = KETTLE, y = B.rim, [cx, cz] = B.at, end = B.half[0] - 0.012, metal = [], shine = [], legs = [];
  const skin = K.std({ color: 0xd0794a, roughness: 0.22, metalness: 1 }, { porous: 0, shell: true }), tin = K.std({ color: 0xd99a72, roughness: 0.3, metalness: 0.95 }, { porous: 0 });
  const out = new THREE.SplineCurve([[end, 0.3], [0.42, 0.305], [0.22, 0.345], [0.1, 0.44], [0.05, 0.57], [0.036, 0.72], [0.034, y - 0.06]].map((p) => new THREE.Vector2(...p))).getSpacedPoints(34).map((p) => [p.x, p.y]);
  const roll = Array.from({ length: 13 }, (_, i) => { const a = -0.8 + (i / 12) * (Math.PI + 0.8); return [0.034 - Math.cos(a) * 0.034, y - 0.026 + Math.sin(a) * 0.026]; });
  const inside = Array.from({ length: 22 }, (_, i) => { const o = B.wall + B.slope * (1 - Math.cos(((i + 1) / 22) * (Math.PI / 2))); return [o, bowl(B, o)]; });
  const [a, b] = loft(B, [...out, ...roll, ...inside, [end, B.floor]], [out.length + roll.length - 1], 128); merge([a], skin, scene); merge([b], tin, scene);
  // bands with rivets
  const R = B.half[0] - 0.033;
  for (const h of [0.66, 0.96]) {
    metal.push(new THREE.CylinderGeometry(R + 0.005, R + 0.005, 0.045, 96, 1, true).translate(cx, h, cz), ringed(R + 0.003, 0.003).rotateX(Math.PI / 2).translate(cx, h + 0.0225, cz), ringed(R + 0.003, 0.003).rotateX(Math.PI / 2).translate(cx, h - 0.0225, cz));
    for (let i = 0; i < 48; i++) { const k = (i / 48) * Math.PI * 2; metal.push(new THREE.SphereGeometry(0.0075, 8, 6).translate(cx + Math.cos(k) * (R + 0.006), h, cz + Math.sin(k) * (R + 0.006))); }
  }
  // feet, a tap low on the front, and a round thermometer
  for (let i = 0; i < 4; i++) { const k = Math.PI / 4 + (i * Math.PI) / 2, u = Math.cos(k), v = Math.sin(k); legs.push(swept([[cx + u * 0.46, 0.36, cz + v * 0.46, 0.034], [cx + u * 0.52, 0.2, cz + v * 0.52, 0.026], [cx + u * 0.55, 0.01, cz + v * 0.55, 0.024]], 14, 16), upright(0.055, 0.016, cx + u * 0.55, 0.008, cz + v * 0.55)); }
  const f = cz + R; shine.push(rod(0.02, [cx - 0.2, 0.5, f - 0.12], [cx - 0.2, 0.5, f + 0.1]), bead(0.032, cx - 0.2, 0.5, f + 0.06), rod(0.017, [cx - 0.2, 0.505, f + 0.1], [cx - 0.2, 0.42, f + 0.1]), rod(0.007, [cx - 0.2, 0.52, f + 0.06], [cx - 0.2, 0.58, f + 0.06]), rod(0.009, [cx - 0.245, 0.585, f + 0.06], [cx - 0.155, 0.585, f + 0.06]));
  shine.push(rod(0.064, [cx + 0.12, 0.81, f - 0.03], [cx + 0.12, 0.81, f + 0.012]), ringed(0.063, 0.006).translate(cx + 0.12, 0.81, f + 0.013));
  const dial = sticker(K, 0.116, 0.116, picture(256, 256, (g) => {
    g.fillStyle = '#f5efdc'; g.beginPath(); g.arc(128, 128, 127, 0, 7); g.fill(); g.strokeStyle = '#1c1a17';
    for (let i = 0; i <= 20; i++) { const k = 2.4 + (i / 20) * 4.6, p = i % 5 ? 104 : 94; g.lineWidth = i % 5 ? 3 : 6; g.beginPath(); g.moveTo(128 + Math.cos(k) * p, 128 + Math.sin(k) * p); g.lineTo(128 + Math.cos(k) * 116, 128 + Math.sin(k) * 116); g.stroke(); }
    write(g, '°C', 128, 186, 34, '#1c1a17', 'Georgia, serif'); g.strokeStyle = '#b3261c'; g.lineWidth = 8; g.beginPath(); g.moveTo(128, 128); g.lineTo(196, 78); g.stroke(); g.fillStyle = '#b3261c'; g.beginPath(); g.arc(128, 128, 12, 0, 7); g.fill();
  })); dial.geometry = new THREE.CircleGeometry(0.058, 36); dial.position.set(cx + 0.12, 0.81, f + 0.0135); scene.add(dial);

  // --- the hood, and the pipe that comes in under it
  const { y: h0, r, spout } = HOOD, hood = [lathe([[r - 0.03, h0 + 0.015], [r, h0], [r + 0.012, h0 + 0.012], [r, h0 + 0.03], [r - 0.02, h0 + 0.06], [r - 0.09, h0 + 0.17], [r - 0.23, h0 + 0.3], [r - 0.37, h0 + 0.4], [0.155, h0 + 0.5], [0.145, high]], 72)];
  metal.push(ringed(0.15, 0.012).rotateX(Math.PI / 2).translate(cx, h0 + 0.52, cz), ringed(0.15, 0.016).rotateX(Math.PI / 2).translate(cx, high - 0.012, cz));
  merge(hood.map((g) => stretch(g, 1).translate(cx, 0, cz)), copper, scene); merge(metal, copper, scene); merge(legs, steel, scene);
  const pipe = [swept([[cx, spout, cz, 0.022], [cx, spout + 0.05, cz - 0.004, 0.022], [cx, spout + 0.1, cz - 0.05, 0.022], [cx, spout + 0.115, cz - 0.14, 0.022]], 20, 18), rod(0.022, [cx, spout + 0.115, cz - 0.13], [cx, spout + 0.115, ROOM.z0])];
  shine.push(...pipe, rod(0.032, [cx, spout + 0.115, cz - 0.6], [cx, spout + 0.115, cz - 0.68]), rod(0.03, [cx, spout - 0.004, cz], [cx, spout + 0.02, cz]), rod(0.055, [cx, spout + 0.115, ROOM.z0], [cx, spout + 0.115, ROOM.z0 + 0.012]), rod(0.01, [cx, spout + 0.115, cz - 0.64], [cx + 0.09, spout + 0.115, cz - 0.64]));
  merge(shine, brass, scene); merge([rod(0.02, [cx, spout - 0.0045, cz], [cx, spout - 0.001, cz])], dark, scene);
  const wheel = K.addWheel(cx + 0.1, spout + 0.115, cz - 0.64); return (open) => { wheel.rotation.z = open * 5; };
}
