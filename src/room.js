import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { ROOM, DOOR, WINDOW, PIPE, DRAIN, STEPS, SUN } from './config.js';
import { floodify, U } from './shared.js';
import { LITE } from './device.js';

const BASE = import.meta.env.BASE_URL + 'assets/';
const std = (o, f) => floodify(new THREE.MeshStandardMaterial(o), f);

// Every texture has a half-size twin (name.s.webp) for phones.
if (LITE) THREE.DefaultLoadingManager.setURLModifier((u) => (u.endsWith('.s.webp') ? u : u.replace(/\.webp$/, '.s.webp')));

export async function buildRoom(scene, renderer) {
  const tl = new THREE.TextureLoader(), sets = {}, an = renderer.capabilities.getMaxAnisotropy();
  const surf = async (name, o = {}, f) => {
    const [map, normalMap, arm] = await (sets[name] ??= Promise.all(['diff', 'nor', 'arm'].map((k) => tl.loadAsync(`${BASE}textures/${name}/${k}.webp`))));
    for (const t of [map, normalMap, arm]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, an); }
    map.colorSpace = THREE.SRGBColorSpace;
    return std({ map, normalMap, roughnessMap: arm, roughness: 1, metalness: 0, ...o }, f);
  };
  const [floor, wall, ceil, wood, hdr] = await Promise.all([
    surf('herringbone_parquet', {}, { porous: 0.5 }),
    surf('painted_plaster_wall', { color: 0xe6e6cf, normalScale: new THREE.Vector2(0.5, 0.5) }, { porous: 0.55 }),
    surf('painted_plaster_wall', { color: 0xffffff, normalScale: new THREE.Vector2(0.25, 0.25) }),
    surf('wood_table_001', { color: 0xd8c4ac }),
    new HDRLoader().loadAsync(BASE + 'suburban_garden.hdr'),
  ]);
  const paint = std({ color: 0xe9e5db, roughness: 0.42 }, { porous: 0.15 });
  const doorPaint = std({ color: 0x24464a, roughness: 0.38 }, { porous: 0.15 });
  const copper = std({ color: 0xc77b50, roughness: 0.32, metalness: 1 }, { porous: 0 });
  const brass = std({ color: 0xc9a254, roughness: 0.28, metalness: 1 }, { porous: 0 });
  const steel = std({ color: 0x9aa0a2, roughness: 0.4, metalness: 1 }, { porous: 0 });
  const red = std({ color: 0xb3261c, roughness: 0.35 }, { porous: 0 });
  const dark = std({ color: 0x0b0d0d, roughness: 0.8 }, { porous: 0 });
  const conc = std({ color: 0x53605f, roughness: 0.75 });

  hdr.mapping = THREE.EquirectangularReflectionMapping;
  scene.background = hdr; scene.backgroundIntensity = 1.5; scene.backgroundBlurriness = 0.03; scene.backgroundRotation.set(0, 2.2, 0);

  // Boxes with UVs in metres so textures keep their real-world scale.
  const box = (x0, x1, y0, y1, z0, z1, mat, s = 1, parent = scene) => {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + cx, y = p.getY(i) + cy, z = p.getZ(i) + cz;
      if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, x * s, z * s); else if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, z * s, y * s); else uv.setXY(i, x * s, y * s);
    }
    const m = new THREE.Mesh(g, mat); m.position.set(cx, cy, cz); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  };
  const cyl = (r, h, mat, x, y, z, rx = 0, rz = 0, parent = scene, r2 = r) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, 28), mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  };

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

  // window: casing, mullions, sill, glass
  const f = 0.05, zi = z0 - 0.12;
  box(w.x0, w.x0 + f, w.y0, w.y1, zi - 0.05, zi + 0.02, paint); box(w.x1 - f, w.x1, w.y0, w.y1, zi - 0.05, zi + 0.02, paint);
  box(w.x0, w.x1, w.y0, w.y0 + f, zi - 0.05, zi + 0.02, paint); box(w.x0, w.x1, w.y1 - f, w.y1, zi - 0.05, zi + 0.02, paint);
  const pw = (w.x1 - w.x0) / 3; for (const k of [1, 2]) box(w.x0 + k * pw - 0.024, w.x0 + k * pw + 0.024, w.y0, w.y1, zi - 0.05, zi + 0.02, paint);
  box(w.x0 - 0.08, w.x1 + 0.08, w.y0 - 0.035, w.y0, z0 - 0.12, z0 + 0.09, paint);
  const c = 0.07; box(w.x0 - c, w.x0, w.y0, w.y1 + c, z0, z0 + 0.02, paint); box(w.x1, w.x1 + c, w.y0, w.y1 + c, z0, z0 + 0.02, paint); box(w.x0, w.x1, w.y1, w.y1 + c, z0, z0 + 0.02, paint);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w.x1 - w.x0, w.y1 - w.y0), new THREE.MeshStandardMaterial({ color: 0x0a0f0f, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.07, depthWrite: false }));
  glass.position.set((w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, zi); scene.add(glass);

  // door: hinged on the far side, swings into the room
  box(x1 - 0.02, x1, d.y0, d.y1 + c, d.z0 - c, d.z0, paint); box(x1 - 0.02, x1, d.y0, d.y1 + c, d.z1, d.z1 + c, paint); box(x1 - 0.02, x1, d.y1, d.y1 + c, d.z0, d.z1, paint);
  const door = new THREE.Group(); door.position.set(x1 - 0.005, d.y0, d.z1); scene.add(door);
  const dw = d.z1 - d.z0, dh = d.y1 - d.y0; box(0, 0.045, 0.004, dh - 0.004, -dw + 0.004, -0.004, doorPaint, 1, door);
  for (const [a, b] of [[0.14, 0.78], [0.92, dh - 0.14]]) for (const s of [0, 1]) {
    const c0 = -dw + 0.12 + s * (dw - 0.12) / 2, c1 = c0 + (dw - 0.36) / 2;
    for (const [y0, y1, a0, a1] of [[a, a + 0.02, c0, c1], [b - 0.02, b, c0, c1], [a, b, c0, c0 + 0.02], [a, b, c1 - 0.02, c1]]) box(-0.01, 0.0, y0, y1, a0, a1, doorPaint, 1, door);
  }
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 24, 16), brass); knob.position.set(-0.06, 0.95, -dw + 0.08); door.add(knob); cyl(0.012, 0.06, brass, -0.03, 0.95, -dw + 0.08, 0, Math.PI / 2, door);

  // pipe with a split fitting, and its valve
  const P = PIPE; cyl(0.034, h, copper, P.x, h / 2, P.z);
  for (const y of [0.35, P.valve - 0.09, P.valve + 0.09, 1.55, P.burst - 0.07, P.burst + 0.07, 2.6]) cyl(0.043, 0.045, y === 0.35 || y === 1.55 || y === 2.6 ? steel : brass, P.x, y, P.z);
  for (const y of [0.35, 1.55, 2.6]) cyl(0.012, 0.12, steel, P.x - 0.06, y, P.z, 0, Math.PI / 2);
  cyl(0.02, 0.05, dark, P.x + 0.022, P.burst, P.z, 0, Math.PI / 2 - 0.2);
  const valve = new THREE.Group(); valve.position.set(P.x + 0.11, P.valve, P.z); valve.rotation.y = Math.PI / 2; scene.add(valve);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.011, 12, 40), red); wheel.castShadow = true; valve.add(wheel);
  for (let i = 0; i < 3; i++) { const s = cyl(0.007, 0.165, red, 0, 0, 0, 0, (i * Math.PI) / 3, valve); s.receiveShadow = true; } cyl(0.016, 0.1, brass, 0, 0, -0.045, Math.PI / 2, 0, valve);

  // drain
  const pit = new THREE.Mesh(new THREE.CircleGeometry(DRAIN.r, 40), dark); pit.rotation.x = -Math.PI / 2; pit.position.set(DRAIN.x, 0.003, DRAIN.z); scene.add(pit);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(DRAIN.r, 0.013, 10, 48), steel); ring.rotation.x = Math.PI / 2; ring.position.set(DRAIN.x, 0.004, DRAIN.z); scene.add(ring);
  const grate = new THREE.Group(); grate.position.set(DRAIN.x, 0.008, DRAIN.z); scene.add(grate);
  for (let i = -4; i <= 4; i++) { const o = i * 0.042, l = Math.sqrt(DRAIN.r ** 2 - o * o); box(-l, l, -0.005, 0.005, o - 0.008, o + 0.008, steel, 1, grate); }

  // rug
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 640; const x = cv.getContext('2d');
  x.fillStyle = '#7b3b2e'; x.fillRect(0, 0, 1024, 640); x.fillStyle = '#d9c7a3'; x.fillRect(38, 38, 948, 564); x.fillStyle = '#7b3b2e'; x.fillRect(50, 50, 924, 540); x.fillStyle = '#26474a'; x.fillRect(96, 96, 832, 448);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) { const u = 142 + i * 92.5, v2 = 142 + j * 89; x.fillStyle = (i + j) % 2 ? '#c98a4b' : '#d9c7a3'; x.beginPath(); x.moveTo(u, v2 - 32); x.lineTo(u + 32, v2); x.lineTo(u, v2 + 32); x.lineTo(u - 32, v2); x.fill(); x.fillStyle = '#7b3b2e'; x.fillRect(u - 9, v2 - 9, 18, 18); }
  const im = x.getImageData(0, 0, 1024, 640); for (let i = 0; i < im.data.length; i += 4) { const px = (i / 4) % 1024, py = (i / 4 / 1024) | 0, k = 0.8 + Math.random() * 0.25 + ((py % 4) < 2 ? -0.06 : 0.04) + ((px % 6) < 3 ? 0.02 : -0.02); for (let q = 0; q < 3; q++) im.data[i + q] *= k; } x.putImageData(im, 0, 0);
  const rt = new THREE.CanvasTexture(cv); rt.colorSpace = THREE.SRGBColorSpace; rt.anisotropy = 8;
  const rug = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.008, 1.45), std({ map: rt, roughness: 0.95 }, { porous: 0.6 })); rug.position.set(-1.7, 0.004, 1.12); rug.receiveShadow = true; scene.add(rug);

  // lights
  RectAreaLightUniformsLib.init();
  const sun = new THREE.DirectionalLight(); sun.color.copy(U.uSunColor.value); sun.intensity = 1;
  const L = new THREE.Vector3(...SUN).normalize(); sun.position.copy(L).multiplyScalar(9).add(new THREE.Vector3(0, 1, 0)); sun.target.position.set(0, 1, 0); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(LITE ? 1536 : 3072); Object.assign(sun.shadow.camera, { left: -6.8, right: 6.8, top: 5.4, bottom: -5.4, near: 0.5, far: 20 }); sun.shadow.bias = LITE ? -0.0008 : -0.0004; sun.shadow.radius = 2.2;
  U.uSunShadow.value = sun.shadow.matrix;
  const sky = new THREE.RectAreaLight(0xd6e6f2, 15, w.x1 - w.x0, w.y1 - w.y0); sky.position.set((w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, z0 + 0.03); sky.lookAt(sky.position.x, sky.position.y - 0.3, 5); scene.add(sky);
  const bulb = new THREE.PointLight(0xffc68a, 7, 0, 2); bulb.position.set(-1.7, 2.02, 1.12); scene.add(bulb);

  // furniture
  const gl = new GLTFLoader(), cache = {};
  const names = ['sofa_02', 'wooden_bookshelf_worn', 'modern_ceiling_lamp_01', 'hanging_picture_frame_01', 'hanging_picture_frame_02', 'modern_coffee_table_01', 'painted_wooden_chair_01', 'wooden_table_02',
    'rubber_duck_toy', 'football', 'wooden_crate_01', 'cardboard_box_01', 'potted_plant_02', 'potted_plant_04', 'wine_barrel_01', 'wicker_basket_01', 'wooden_stool_01', 'wooden_bucket_01', 'plastic_bottle_gallon'];
  await Promise.all(names.map(async (n) => {
    const m = (await gl.loadAsync(`${BASE}models/${n}/model.gltf`)).scene;
    if (n === 'football') m.getObjectByName('football_deflated')?.removeFromParent();
    m.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (/glass/.test(o.material.name)) { Object.assign(o.material, { transparent: true, opacity: 0.08, depthWrite: false }); o.castShadow = false; return; } floodify(o.material, { porous: /plastic|duck|football/.test(n) ? 0.05 : 0.4 }); } });
    cache[n] = m;
  }));
  const put = (n, px, py, pz, ry = 0) => { const m = cache[n].clone(); m.position.set(px, py, pz); m.rotation.y = ry; scene.add(m); return m; };
  put('sofa_02', -1.7, 0, 2.46, Math.PI); put('wooden_bookshelf_worn', x0 + 0.3, 0, -1.81, Math.PI / 2);
  put('modern_ceiling_lamp_01', -1.7, h - 1.17, 1.12).traverse((o) => { o.castShadow = false; });
  put('hanging_picture_frame_01', x0 + 0.005, 1.65, 1.75, Math.PI / 2); put('hanging_picture_frame_02', -1.7, 1.75, z1 - 0.005, Math.PI); put('hanging_picture_frame_01', x1 - 0.005, 1.65, -1.2, -Math.PI / 2);

  // The scanned frames hold placeholder posters, so print something for them.
  const art = document.createElement('canvas'); art.width = 512; art.height = 720; const k2 = art.getContext('2d');
  k2.fillStyle = '#e9dcc0'; k2.fillRect(0, 0, 512, 720); k2.fillStyle = '#d9653b'; k2.beginPath(); k2.arc(330, 235, 92, 0, 7); k2.fill();
  ['#7fa39b', '#4c7f80', '#2c5a62', '#193c46'].forEach((col, n) => { k2.fillStyle = col; k2.beginPath(); k2.moveTo(0, 720); for (let px = 0; px <= 512; px += 8) k2.lineTo(px, 330 + n * 88 + Math.sin(px * 0.012 + n * 1.9) * (34 - n * 4) + Math.sin(px * 0.027 + n) * 9); k2.lineTo(512, 720); k2.fill(); });
  const at = new THREE.CanvasTexture(art); at.colorSpace = THREE.SRGBColorSpace; at.flipY = false; at.anisotropy = 8;
  cache.hanging_picture_frame_01.traverse((o) => { if (/artwork/.test(o.material?.name)) { o.material.map = at; o.material.needsUpdate = true; } });

  // Wrap a model so its origin is the centre of its bounds, ready to be a rigid body.
  const prop = (n) => {
    const g = new THREE.Group(), m = cache[n].clone(), b = new THREE.Box3().setFromObject(m), ctr = b.getCenter(new THREE.Vector3());
    m.position.sub(ctr); g.add(m); scene.add(g); return { mesh: g, half: b.getSize(new THREE.Vector3()).multiplyScalar(0.5) };
  };
  return { sun, sky, bulb, door, valve, grate, prop };
}

// Bounce lighting: photograph the lit room from its centre and reuse it as ambient.
export function captureEnvironment(scene, renderer, cube, cam) {
  const pm = new THREE.PMREMGenerator(renderer); let env = null;
  for (let i = 0; i < 3; i++) { cam.update(renderer, scene); const n = pm.fromCubemap(cube.texture); env?.dispose(); env = n; scene.environment = env.texture; scene.environmentIntensity = 1; }
  pm.dispose();
}
