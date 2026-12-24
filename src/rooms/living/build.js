import * as THREE from 'three';
import { ROOM, DOOR, WINDOW, STEPS } from '../../config.js';
import { makeKit } from '../../kit.js';

export async function build(scene, renderer) {
  const K = await makeKit(scene, renderer), { std, surf, box, cache, put, prop } = K, { paint, conc } = K.mats;
  const [floor, wall, ceil, wood] = await Promise.all([
    surf('herringbone_parquet', {}, { porous: 0.5 }),
    surf('painted_plaster_wall', { color: 0xe6e6cf, normalScale: new THREE.Vector2(0.5, 0.5) }, { porous: 0.55 }),
    surf('painted_plaster_wall', { color: 0xffffff, normalScale: new THREE.Vector2(0.25, 0.25) }),
    surf('wood_table_001', { color: 0xd8c4ac }),
  ]);

  const { x0, x1, z0, z1, h } = ROOM, T = 0.24, w = WINDOW, d = DOOR;
  box(x0 - T, x1, -T, 0, z0 - T, z1 + T, floor, 0.55);
  box(x0 - T, x1 + T, h, h + T, z0 - T, z1 + T, ceil, 0.5);
  box(x0 - T, x0, 0, h, z0 - T, z1 + T, wall, 0.5);
  box(x0, x1 + T, 0, h, z1, z1 + T, wall, 0.5);
  box(x0, w.x0, 0, h, z0 - T, z0, wall, 0.5); box(w.x1, x1 + T, 0, h, z0 - T, z0, wall, 0.5);
  box(w.x0, w.x1, 0, w.y0, z0 - T, z0, wall, 0.5); box(w.x0, w.x1, w.y1, h, z0 - T, z0, wall, 0.5);
  box(x1, x1 + 0.12, 0, h, z0, d.z0, wall, 0.5); box(x1, x1 + 0.12, 0, h, d.z1, z1, wall, 0.5); box(x1, x1 + 0.12, d.y1, h, d.z0, d.z1, wall, 0.5);
  // corridor
  box(x1, d.end + T, 0, d.y0, d.z0 - 0.01, d.z1 + 0.01, conc); box(x1 + 0.12, d.end + T, 0, h, d.z0 - T, d.z0, conc); box(x1 + 0.12, d.end + T, 0, h, d.z1, d.z1 + T, conc);
  box(d.end, d.end + T, 0, h, d.z0, d.z1, conc); box(x1 + 0.12, d.end, d.y1, d.y1 + T, d.z0, d.z1, conc);
  // steps and nosings
  // (inset 2 cm so water spilling over an edge hangs in front of it)
  for (const [a, b, c, e, t] of STEPS) { const f2 = Math.min(x1, b + 0.03); box(a + 0.02, f2, 0, t - 0.03, c + 0.02, e, paint); box(a + 0.02, f2, t - 0.03, t, c + 0.02, e, wood, 0.9); }
  // skirting
  const sk = (a, b, c, e, y = 0) => box(a, b, y, y + 0.13, c, e, paint);
  sk(x0, x0 + 0.018, z0, z1); sk(x0, x1, z0, z0 + 0.018); sk(x0, 2.2, z1 - 0.018, z1); sk(x1 - 0.018, x1, z0, 0.6);
  sk(2.8, x1, z1 - 0.018, z1, 0.54); sk(x1 - 0.018, x1, 0.6, d.z0 - 0.08, 0.54); sk(x1 - 0.018, x1, d.z1 + 0.08, z1, 0.54);
  K.addWindow(); const door = K.addDoor(), valve = K.addPipe(), grate = K.addDrain();

  // rug
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 640; const x = cv.getContext('2d');
  x.fillStyle = '#7b3b2e'; x.fillRect(0, 0, 1024, 640); x.fillStyle = '#d9c7a3'; x.fillRect(38, 38, 948, 564); x.fillStyle = '#7b3b2e'; x.fillRect(50, 50, 924, 540); x.fillStyle = '#26474a'; x.fillRect(96, 96, 832, 448);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) { const u = 142 + i * 92.5, v2 = 142 + j * 89; x.fillStyle = (i + j) % 2 ? '#c98a4b' : '#d9c7a3'; x.beginPath(); x.moveTo(u, v2 - 32); x.lineTo(u + 32, v2); x.lineTo(u, v2 + 32); x.lineTo(u - 32, v2); x.fill(); x.fillStyle = '#7b3b2e'; x.fillRect(u - 9, v2 - 9, 18, 18); }
  const im = x.getImageData(0, 0, 1024, 640); for (let i = 0; i < im.data.length; i += 4) { const px = (i / 4) % 1024, py = (i / 4 / 1024) | 0, k = 0.8 + Math.random() * 0.25 + ((py % 4) < 2 ? -0.06 : 0.04) + ((px % 6) < 3 ? 0.02 : -0.02); for (let q = 0; q < 3; q++) im.data[i + q] *= k; } x.putImageData(im, 0, 0);
  const rt = new THREE.CanvasTexture(cv); rt.colorSpace = THREE.SRGBColorSpace; rt.anisotropy = 8;
  const rug = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.008, 1.45), std({ map: rt, roughness: 0.95 }, { porous: 0.6 })); rug.position.set(-1.7, 0.004, 1.12); rug.receiveShadow = true; scene.add(rug);

  const { sun, sky } = K.addDaylight(), bulb = K.addBulb(0xffc68a, 7, -1.7, 2.02, 1.12);

  // furniture
  await Promise.all([K.outside, K.load(['sofa_02', 'wooden_bookshelf_worn', 'modern_ceiling_lamp_01', 'hanging_picture_frame_01', 'hanging_picture_frame_02', 'modern_coffee_table_01', 'painted_wooden_chair_01', 'wooden_table_02',
    'rubber_duck_toy', 'football', 'wooden_crate_01', 'cardboard_box_01', 'potted_plant_02', 'potted_plant_04', 'wine_barrel_01', 'wicker_basket_01', 'wooden_stool_01', 'wooden_bucket_01', 'plastic_bottle_gallon'])]);
  put('sofa_02', -1.7, 0, 2.46, Math.PI); put('wooden_bookshelf_worn', x0 + 0.3, 0, -1.81, Math.PI / 2);
  put('modern_ceiling_lamp_01', -1.7, h - 1.17, 1.12).traverse((o) => { o.castShadow = false; });
  put('hanging_picture_frame_01', x0 + 0.005, 1.65, 1.75, Math.PI / 2); put('hanging_picture_frame_02', -1.7, 1.75, z1 - 0.005, Math.PI); put('hanging_picture_frame_01', x1 - 0.005, 1.65, -1.2, -Math.PI / 2);

  // The scanned frames hold placeholder posters, so print something for them.
  const art = document.createElement('canvas'); art.width = 512; art.height = 720; const k2 = art.getContext('2d');
  k2.fillStyle = '#e9dcc0'; k2.fillRect(0, 0, 512, 720); k2.fillStyle = '#d9653b'; k2.beginPath(); k2.arc(330, 235, 92, 0, 7); k2.fill();
  ['#7fa39b', '#4c7f80', '#2c5a62', '#193c46'].forEach((col, n) => { k2.fillStyle = col; k2.beginPath(); k2.moveTo(0, 720); for (let px = 0; px <= 512; px += 8) k2.lineTo(px, 330 + n * 88 + Math.sin(px * 0.012 + n * 1.9) * (34 - n * 4) + Math.sin(px * 0.027 + n) * 9); k2.lineTo(512, 720); k2.fill(); });
  const at = new THREE.CanvasTexture(art); at.colorSpace = THREE.SRGBColorSpace; at.flipY = false; at.anisotropy = 8;
  cache.hanging_picture_frame_01.traverse((o) => { if (/artwork/.test(o.material?.name)) { o.material.map = at; o.material.needsUpdate = true; } });

  return { sun, sky, bulb, door, valve, grate, prop };
}
