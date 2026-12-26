// Things on the walls: notices, the star, keys, the stove and its pipe.
import * as THREE from 'three';
import { ROOM } from '../../config.js';
import { lathe, merge } from '../../shapes.js';
import { block, cut, picture, rod, upright, write } from '../../toys.js';
import { STOVE } from './layout.js';

const SLAB = 'Rockwell, "Roboto Slab", "Courier New", serif';

// A sheet of old paper, a little creased, with one corner curling off the wall.
function sheet(K, w, h, draw) {
  const map = picture(...(K.LITE ? [256, 340] : [512, 680]), (g, W, H) => {
    g.scale(W / 512, H / 680); g.fillStyle = '#cdb27c'; g.fillRect(0, 0, 512, 680);
    let s = 17; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '96,62,20' : '240,220,170'},${rnd() * 0.05})`; g.beginPath(); g.arc(rnd() * 512, rnd() * 680, 4 + rnd() * 46, 0, 7); g.fill(); }
    const e = g.createRadialGradient(256, 340, 200, 256, 340, 440); e.addColorStop(0, 'rgba(70,40,8,0)'); e.addColorStop(1, 'rgba(70,40,8,.5)'); g.fillStyle = e; g.fillRect(0, 0, 512, 680);
    draw(g); g.fillStyle = 'rgba(80,50,15,.13)'; g.fillRect(0, 338, 512, 3); g.fillRect(254, 0, 3, 680);
  });
  const g = new THREE.PlaneGeometry(w, h, 12, 16), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w + 0.5, y = 0.5 - p.getY(i) / h; p.setZ(i, 0.004 + Math.max(0, x + y - 1.45) ** 2 * 0.3 + Math.sin(x * 5 + y * 3) * 0.0015); }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, K.std({ map, roughness: 0.95, side: THREE.DoubleSide }, { porous: 0.5 })); m.castShadow = m.receiveShadow = true; return m;
}
const INK = '#2a1a0c';
const duck = (g) => {                              // the usual suspect
  g.fillStyle = INK; g.beginPath(); g.moveTo(130, 370); g.quadraticCurveTo(150, 470, 270, 468); g.quadraticCurveTo(396, 462, 398, 330); g.quadraticCurveTo(350, 372, 300, 352); g.lineTo(262, 340); g.quadraticCurveTo(140, 318, 130, 370); g.fill();
  g.beginPath(); g.arc(222, 278, 66, 0, 7); g.fill(); g.beginPath(); g.moveTo(166, 268); g.quadraticCurveTo(116, 272, 104, 292); g.quadraticCurveTo(130, 312, 172, 304); g.fill();
  g.fillStyle = '#cdb27c'; g.beginPath(); g.arc(204, 262, 10, 0, 7); g.fill(); g.strokeStyle = '#cdb27c'; g.lineWidth = 5; g.beginPath(); g.moveTo(262, 392); g.quadraticCurveTo(316, 424, 360, 378); g.stroke();
  g.lineWidth = 3; for (let y = 210; y < 472; y += 9) { g.globalAlpha = 0.25; g.beginPath(); g.moveTo(100, y); g.lineTo(410, y + 4); g.stroke(); } g.globalAlpha = 1;
};
const robot = (g) => {
  g.fillStyle = INK; for (const r of [[186, 200, 140, 104], [166, 316, 180, 130], [120, 326, 36, 84], [356, 326, 36, 84], [250, 172, 12, 30]]) g.fillRect(...r);
  g.fillStyle = '#cdb27c'; for (const x of [222, 290]) { g.beginPath(); g.arc(x, 244, 13, 0, 7); g.fill(); } g.fillRect(228, 276, 56, 7); g.strokeStyle = '#cdb27c'; g.lineWidth = 4; g.strokeRect(204, 344, 104, 60);
  g.lineWidth = 3; for (let y = 176; y < 450; y += 9) { g.globalAlpha = 0.25; g.beginPath(); g.moveTo(110, y); g.lineTo(400, y + 4); g.stroke(); } g.globalAlpha = 1;
};
const notice = (K, w, face, head, name, why, price) => sheet(K, w, w * 1.33, (g) => {
  g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(24, 24, 464, 632); g.lineWidth = 2; g.strokeRect(34, 34, 444, 612);
  write(g, head, 256, 92, 92, INK, SLAB); g.fillStyle = INK; g.fillRect(60, 144, 392, 4); face(g);
  write(g, name, 256, 510, 42, INK, SLAB); write(g, why, 256, 555, 25, INK, SLAB); write(g, price, 256, 608, 52, INK, SLAB);
});

export function addDetails(scene, K, { iron, plate, wood }) {
  const { x0, z0, z1 } = ROOM, gap = 0.032, nails = [];
  const hang = (m, x, y, z, ry, tilt = 0) => { const o = new THREE.Group(); m.rotation.z = tilt; o.add(m); o.position.set(x, y, z); o.rotation.y = ry; scene.add(o); return o; };
  const pin = (x, y, z) => nails.push(new THREE.SphereGeometry(0.006, 8, 6).translate(x, y, z));
  // on the south wall, left of the stairs
  hang(notice(K, 0.46, duck, 'WANTED', 'THE YELLOW DUCK', 'FOR FLOODING ELEVEN ROOMS', '$ 5,000'), -1.45, 1.62, z1 - gap, Math.PI, 0.025); pin(-1.45, 1.905, z1 - gap - 0.004);
  hang(notice(K, 0.34, robot, 'WANTED', 'BOX ROBOT', 'SEEN IN EVERY ROOM', '$ 200'), -0.93, 1.55, z1 - gap, Math.PI, -0.04); pin(-0.93, 1.76, z1 - gap - 0.004);
  // the star over the desk
  const pts = Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6, r = i % 2 ? 0.075 : 0.15; return [Math.sin(a) * r, Math.cos(a) * r]; }).reverse();
  const star = [cut(pts, 0, 0.012, 0.003), new THREE.TorusGeometry(0.06, 0.004, 8, 32).translate(0, 0, 0.012)];
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; star.push(new THREE.SphereGeometry(0.016, 14, 10).translate(Math.sin(a) * 0.155, Math.cos(a) * 0.155, 0.006)); }
  const shield = new THREE.Group(); merge(star, K.std({ color: 0xbfa15c, roughness: 0.3, metalness: 0.95 }, { porous: 0 }), shield);
  merge([lathe([[0.001, 0], [0.225, 0], [0.225, 0.012], [0.2, 0.022], [0.001, 0.022]], 48).rotateX(Math.PI / 2)], wood, shield).position.z = -0.022;
  hang(shield, -1.95, 1.82, z0 + gap + 0.022, 0);
  // a ring of keys on a nail, close to the cell and out of its reach
  const kx = 0.92, ky = 1.42, kz = z0 + gap + 0.012, keys = [new THREE.TorusGeometry(0.052, 0.0032, 8, 32).translate(kx, ky - 0.05, kz)];
  for (const a of [-0.35, 0.05, 0.4]) {
    const one = [rod(0.0042, [0, -0.02, 0], [0, -0.12, 0], 8), new THREE.TorusGeometry(0.015, 0.0036, 8, 18).translate(0, -0.006, 0), block(0, 0.024, -0.12, -0.104, -0.002, 0.002, 0.0008), block(0, 0.018, -0.098, -0.09, -0.002, 0.002, 0.0008)];
    keys.push(...one.map((g) => g.rotateZ(a * 0.35).translate(kx + Math.sin(a) * 0.052, ky - 0.05 - Math.cos(a) * 0.052, kz + 0.004 + a * 0.01)));
  }
  merge(keys, plate, scene); nails.push(rod(0.004, [kx, ky, z0 + 0.02], [kx, ky + 0.012, z0 + 0.075], 8)); merge(nails, K.mats.dark, scene);

  // --- a pot-bellied stove, gone out
  const [sx, sz] = STOVE, py = 2.12, S = [];
  const body = lathe([[0.001, 0.13], [0.2, 0.13], [0.21, 0.16], [0.21, 0.24], [0.19, 0.26], [0.235, 0.36], [0.262, 0.47], [0.262, 0.55], [0.235, 0.66], [0.195, 0.75], [0.19, 0.78], [0.225, 0.8], [0.235, 0.82], [0.23, 0.845], [0.12, 0.86], [0.001, 0.865]], 44);
  S.push(body); for (const [r, y] of [[0.264, 0.51], [0.212, 0.2], [0.236, 0.82]]) S.push(new THREE.TorusGeometry(r, 0.01, 8, 44).rotateX(Math.PI / 2).translate(0, y, 0));
  for (let i = 0; i < 4; i++) { const a = 0.6 + (i * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a); S.push(rod(0.016, [c * 0.16, 0.16, s * 0.16], [c * 0.235, 0.012, s * 0.235], 10), new THREE.SphereGeometry(0.026, 12, 8).scale(1, 0.5, 1).translate(c * 0.24, 0.013, s * 0.24)); }
  S.push(upright(0.07, 0.05, 0, 0.88, 0, 28)); for (const [a, b] of [[0.9, 1.5], [1.5, py]]) S.push(upright(0.062, b - a, 0, (a + b) / 2, 0, 28), upright(0.067, 0.03, 0, b, 0, 28));
  S.push(new THREE.SphereGeometry(0.064, 24, 16).translate(0, py, 0), rod(0.062, [0, py, 0], [x0 - sx, py, 0], 28), new THREE.CylinderGeometry(0.12, 0.12, 0.012, 32).rotateZ(Math.PI / 2).translate(x0 + 0.034 - sx, py, 0));
  // the door in its belly, towards the room
  const lid = [new THREE.CylinderGeometry(0.105, 0.105, 0.02, 32).rotateX(Math.PI / 2), new THREE.TorusGeometry(0.09, 0.006, 8, 32).translate(0, 0, 0.012), block(-0.012, 0.012, -0.045, 0.045, 0.01, 0.028, 0.004).translate(0.075, 0, 0), block(-0.15, -0.1, -0.05, 0.05, -0.03, 0.012, 0.004), ...[-0.03, 0, 0.03].map((y) => block(-0.045, 0.045, y - 0.006, y + 0.006, 0.008, 0.014, 0.002))];
  S.push(...lid.map((g) => g.translate(0, 0.51, 0.262).rotateY(2.2)));
  for (const g of S) g.translate(sx, 0, sz); merge(S, iron, scene);
  // a sheet of tin under it
  merge([block(sx - 0.42, sx + 0.42, 0.0005, 0.004, sz - 0.5, sz + 0.5, 0.001)], plate, scene);
}
