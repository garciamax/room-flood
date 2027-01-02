// Parts every room is built from: materials, boxes, the window, door, pipe, drain, light and models.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { ROOM, DOOR, WINDOW, PIPE, DRAIN, SUN, DOMAIN, SPREAD, LAYOUT, TOSS } from './config.js';
import { PROPS } from './props.js';
import { floodify, U } from './shared.js';
import { LITE } from './device.js';

const BASE = import.meta.env.BASE_URL + 'assets/';
const std = (o, f) => floodify(new THREE.MeshStandardMaterial(o), f);

// Every texture has a half-size twin (name.s.webp) for phones.
if (LITE) THREE.DefaultLoadingManager.setURLModifier((u) => (u.endsWith('.s.webp') ? u : u.replace(/\.webp$/, '.s.webp')));

export async function makeKit(scene, renderer) {
  const tl = new THREE.TextureLoader(), sets = {}, an = renderer.capabilities.getMaxAnisotropy();
  const surf = async (name, o = {}, f) => {
    const [map, normalMap, arm] = await (sets[name] ??= Promise.all(['diff', 'nor', 'arm'].map((k) => tl.loadAsync(`${BASE}textures/${name}/${k}.webp`))));
    for (const t of [map, normalMap, arm]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, an); }
    map.colorSpace = THREE.SRGBColorSpace;
    return std({ map, normalMap, roughnessMap: arm, roughness: 1, metalness: 0, ...o }, f);
  };
  const paint = std({ color: 0xe9e5db, roughness: 0.42 }, { porous: 0.15 });
  const doorPaint = std({ color: 0x24464a, roughness: 0.38 }, { porous: 0.15 });
  const copper = std({ color: 0xc77b50, roughness: 0.32, metalness: 1 }, { porous: 0 });
  const brass = std({ color: 0xc9a254, roughness: 0.28, metalness: 1 }, { porous: 0 });
  const steel = std({ color: 0x9aa0a2, roughness: 0.4, metalness: 1 }, { porous: 0 });
  const red = std({ color: 0xb3261c, roughness: 0.35 }, { porous: 0 });
  const dark = std({ color: 0x0b0d0d, roughness: 0.8 }, { porous: 0 });
  const conc = std({ color: 0x53605f, roughness: 0.75 });

  const outside = new HDRLoader().loadAsync(BASE + 'suburban_garden.hdr').then((hdr) => { hdr.mapping = THREE.EquirectangularReflectionMapping; scene.background = hdr; });
  scene.backgroundIntensity = 1.5; scene.backgroundBlurriness = 0.03; scene.backgroundRotation.set(0, 2.2, 0);

  // Boxes with UVs in metres so textures keep their real-world scale. A negative scale turns the grain on flat faces.
  const box = (x0, x1, y0, y1, z0, z1, mat, s = 1, parent = scene) => {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + cx, y = p.getY(i) + cy, z = p.getZ(i) + cz;
      if (Math.abs(n.getY(i)) > 0.5) s < 0 ? uv.setXY(i, z * s, x * s) : uv.setXY(i, x * s, z * s); else if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, z * s, y * s); else uv.setXY(i, x * s, y * s);
    }
    const m = new THREE.Mesh(g, mat); m.position.set(cx, cy, cz); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  };
  const cyl = (r, h, mat, x, y, z, rx = 0, rz = 0, parent = scene, r2 = r) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, 28), mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  };

  const { x0, x1, z0, h } = ROOM, w = WINDOW, d = DOOR, c = 0.07;

  // window: casing, mullions, sill, glass
  const addWindow = () => {
    const f = 0.05, zi = z0 - 0.12;
    box(w.x0, w.x0 + f, w.y0, w.y1, zi - 0.05, zi + 0.02, paint); box(w.x1 - f, w.x1, w.y0, w.y1, zi - 0.05, zi + 0.02, paint);
    box(w.x0, w.x1, w.y0, w.y0 + f, zi - 0.05, zi + 0.02, paint); box(w.x0, w.x1, w.y1 - f, w.y1, zi - 0.05, zi + 0.02, paint);
    const pw = (w.x1 - w.x0) / 3; for (const k of [1, 2]) box(w.x0 + k * pw - 0.024, w.x0 + k * pw + 0.024, w.y0, w.y1, zi - 0.05, zi + 0.02, paint);
    box(w.x0 - 0.08, w.x1 + 0.08, w.y0 - 0.035, w.y0, z0 - 0.12, z0 + 0.09, paint);
    box(w.x0 - c, w.x0, w.y0, w.y1 + c, z0, z0 + 0.02, paint); box(w.x1, w.x1 + c, w.y0, w.y1 + c, z0, z0 + 0.02, paint); box(w.x0, w.x1, w.y1, w.y1 + c, z0, z0 + 0.02, paint);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w.x1 - w.x0, w.y1 - w.y0), new THREE.MeshStandardMaterial({ color: 0x0a0f0f, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.07, depthWrite: false }));
    glass.position.set((w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, zi); scene.add(glass);
  };

  // door: hinged on the far side, swings into the room
  const addDoor = () => {
    box(x1 - 0.02, x1, d.y0, d.y1 + c, d.z0 - c, d.z0, paint); box(x1 - 0.02, x1, d.y0, d.y1 + c, d.z1, d.z1 + c, paint); box(x1 - 0.02, x1, d.y1, d.y1 + c, d.z0, d.z1, paint);
    const door = new THREE.Group(); door.position.set(x1 - 0.005, d.y0, d.z1); scene.add(door);
    const dw = d.z1 - d.z0, dh = d.y1 - d.y0; box(0, 0.045, 0.004, dh - 0.004, -dw + 0.004, -0.004, doorPaint, 1, door);
    for (const [a, b] of [[0.14, 0.78], [0.92, dh - 0.14]]) for (const s of [0, 1]) {
      const c0 = -dw + 0.12 + s * (dw - 0.12) / 2, c1 = c0 + (dw - 0.36) / 2;
      for (const [y0, y1, a0, a1] of [[a, a + 0.02, c0, c1], [b - 0.02, b, c0, c1], [a, b, c0, c0 + 0.02], [a, b, c1 - 0.02, c1]]) box(-0.01, 0.0, y0, y1, a0, a1, doorPaint, 1, door);
    }
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 24, 16), brass); knob.position.set(-0.06, 0.95, -dw + 0.08); door.add(knob); cyl(0.012, 0.06, brass, -0.03, 0.95, -dw + 0.08, 0, Math.PI / 2, door);
    return door;
  };

  // pipe with a split fitting, and its valve
  const addPipe = () => {
    const P = PIPE; cyl(0.034, h, copper, P.x, h / 2, P.z);
    for (const y of [0.35, P.valve - 0.09, P.valve + 0.09, 1.55, P.burst - 0.07, P.burst + 0.07, 2.6]) cyl(0.043, 0.045, y === 0.35 || y === 1.55 || y === 2.6 ? steel : brass, P.x, y, P.z);
    for (const y of [0.35, 1.55, 2.6]) cyl(0.012, 0.12, steel, P.x - 0.06, y, P.z, 0, Math.PI / 2);
    cyl(0.02, 0.05, dark, P.x + 0.022, P.burst, P.z, 0, Math.PI / 2 - 0.2);
    return addWheel(P.x + 0.11, P.valve, P.z);
  };
  const addWheel = (x, y, z) => {
    const valve = new THREE.Group(); valve.position.set(x, y, z); valve.rotation.y = Math.PI / 2; scene.add(valve);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.011, 12, 40), red); wheel.castShadow = true; valve.add(wheel);
    for (let i = 0; i < 3; i++) { const s = cyl(0.007, 0.165, red, 0, 0, 0, 0, (i * Math.PI) / 3, valve); s.receiveShadow = true; } cyl(0.016, 0.1, brass, 0, 0, -0.045, Math.PI / 2, 0, valve);
    return valve;
  };

  const addDrain = () => {
    const pit = new THREE.Mesh(new THREE.CircleGeometry(DRAIN.r, 40), dark); pit.rotation.x = -Math.PI / 2; pit.position.set(DRAIN.x, 0.003, DRAIN.z); scene.add(pit);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(DRAIN.r, 0.013, 10, 48), steel); ring.rotation.x = Math.PI / 2; ring.position.set(DRAIN.x, 0.004, DRAIN.z); scene.add(ring);
    const grate = new THREE.Group(); grate.position.set(DRAIN.x, 0.008, DRAIN.z); scene.add(grate);
    for (let i = -4; i <= 4; i++) { const o = i * 0.042, l = Math.sqrt(DRAIN.r ** 2 - o * o); box(-l, l, -0.005, 0.005, o - 0.008, o + 0.008, steel, 1, grate); }
    return grate;
  };

  // sun and sky through the window
  const addDaylight = () => {
    RectAreaLightUniformsLib.init();
    const sun = new THREE.DirectionalLight(); sun.color.copy(U.uSunColor.value); sun.intensity = 1;
    // The middle of the room, and how much larger than usual its shadows reach. A tower is higher than it is wide.
    const tall = h > 6, S = tall ? Math.max(SPREAD, h / 6) : SPREAD;
    const L = new THREE.Vector3(...SUN).normalize();
    const mid = new THREE.Vector3(DOMAIN.x + 4 * SPREAD, tall ? h / 2 : 1, DOMAIN.z + DOMAIN.d / 2);
    sun.position.copy(L).multiplyScalar(9 * S).add(mid); sun.target.position.copy(mid); scene.add(sun, sun.target);
    sun.castShadow = true; sun.shadow.mapSize.setScalar(LITE ? 1536 : 3072); Object.assign(sun.shadow.camera, { left: -6.8 * S, right: 6.8 * S, top: 5.4 * S, bottom: -5.4 * S, near: 0.5, far: 20 * S }); sun.shadow.bias = LITE ? -0.0008 : -0.0004; sun.shadow.radius = 2.2;
    U.uSunShadow.value = sun.shadow.matrix;
    if (w.bars) {                                  // straight down through a grate
      sun.shadow.camera.up.set(0, 0, -1);
      const sky = new THREE.RectAreaLight(0xd6e6f2, w.sky, w.x1 - w.x0, w.z1 - w.z0); sky.position.set((w.x0 + w.x1) / 2, w.top - 0.06, (w.z0 + w.z1) / 2); sky.rotation.x = -Math.PI / 2; scene.add(sky);
      return { sun, sky };
    }
    const sky = new THREE.RectAreaLight(0xd6e6f2, 15, w.x1 - w.x0, w.y1 - w.y0); sky.position.set((w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, z0 + 0.03); sky.lookAt(sky.position.x, sky.position.y - 0.3, 5); scene.add(sky);
    return { sun, sky };
  };
  const addBulb = (color, power, px, py, pz, reach = 0) => { const b = new THREE.PointLight(color, power, reach, 2); b.position.set(px, py, pz); scene.add(b); return b; };

  // Models, by the name of a prop or of a folder in public/assets/models. What the room's LAYOUT and TOSS
  // name comes by itself, so load() only needs the furniture that stays put.
  const gl = new GLTFLoader(), files = {}, made = {}, cache = {};
  const low = /plastic|duck|football|jug|tea_set|stove|enamel|brass|clock|food|lemon/;   // these soak up little
  const model = (n) => (files[n] ??= gl.loadAsync(`${BASE}models/${n}/model.gltf`).then(({ scene: m }) => {
    m.traverse((o) => {
      if (!o.isMesh) return; o.castShadow = o.receiveShadow = true;
      if (!/glass/.test(o.material.name)) { floodify(o.material, { porous: low.test(n) ? 0.05 : 0.4 }); return; }
      Object.assign(o.material, { transparent: true, opacity: 0.08, depthWrite: false }); o.castShadow = false;
    });
    return m;
  }));
  const piece = (set, names) => {                  // single things out of a set, the first one at the origin
    const g = new THREE.Group(), o = set.getObjectByName(names[0]).position;
    for (const n of names) { const m = set.getObjectByName(n).clone(); m.position.sub(o); g.add(m); }
    return g;
  };
  const ready = async (n) => {
    const p = PROPS[n]; if (p?.make) { cache[n] = await p.make(K); return; }
    const m = await model(p?.model ?? n); p?.finish?.(m); cache[n] = p?.pieces ? piece(m, p.pieces) : m;
  };
  const load = (names = []) =>
    Promise.all([...new Set([...names, ...LAYOUT.map(([k]) => k), ...TOSS])].map((n) => (made[n] ??= ready(n))));
  const put = (n, px, py, pz, ry = 0) => { const m = cache[n].clone(); m.position.set(px, py, pz); m.rotation.y = ry; m.userData.put = n; scene.add(m); return m; };

  // Wrap a model so its origin is the centre of its bounds, ready to be a rigid body.
  const prop = (n) => {
    const g = new THREE.Group(), m = cache[n].clone(), b = new THREE.Box3().setFromObject(m), ctr = b.getCenter(new THREE.Vector3());
    m.position.sub(ctr); g.add(m); scene.add(g); return { mesh: g, half: b.getSize(new THREE.Vector3()).multiplyScalar(0.5) };
  };
  Object.assign(prop, { load, put });              // for the editor, which adds things to a room that is ready
  const K = { LITE, outside, std, surf, box, cyl, mats: { paint, doorPaint, copper, brass, steel, red, dark, conc }, addWindow, addDoor, addPipe, addWheel, addDrain, addDaylight, addBulb, load, cache, put, prop };
  return K;
}

// Bounce lighting: photograph the lit room from its centre and reuse it as ambient.
export function captureEnvironment(scene, renderer, cube, cam) {
  const pm = new THREE.PMREMGenerator(renderer); let env = null;
  for (let i = 0; i < 3; i++) { cam.update(renderer, scene); const n = pm.fromCubemap(cube.texture); env?.dispose(); env = n; scene.environment = env.texture; scene.environmentIntensity = 1; }
  pm.dispose();
}
