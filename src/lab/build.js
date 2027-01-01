// How the lab looks: lines every 10 cm on the floor and the far wall, the thicker ones every metre.
// V shows what the props collide as, and in red where their weight sits. O opens the panel for the liquids.
// With &tap in the address there is more to put taps on, and U opens the panel for them. With &leak, J opens the one
// for the gaps around the door.
import * as THREE from 'three';
import { ROOM, DOOR, WINDOW, LAYOUT, LIQUIDS, RAMPS, SOLIDS } from '../config.js';
import { refresh } from '../filling.js';
import { makeKit } from '../kit.js';
import { LEAK, TAP } from './layout.js';
import { Tweaks } from './params.js';
import { addPanel } from './panel.js';

// Only what the tools need, each by name: handing out THREE itself, or taking it apart with const { } = THREE,
// would put all of three.js into the download of every room.
const PARTS = {
  Vector3: THREE.Vector3, Euler: THREE.Euler, Color: THREE.Color, Scene: THREE.Scene, Mesh: THREE.Mesh,
  OrthographicCamera: THREE.OrthographicCamera, WebGLRenderTarget: THREE.WebGLRenderTarget,
  ShaderMaterial: THREE.ShaderMaterial, BoxGeometry: THREE.BoxGeometry, CylinderGeometry: THREE.CylinderGeometry,
  IcosahedronGeometry: THREE.IcosahedronGeometry, DoubleSide: THREE.DoubleSide, FloatType: THREE.FloatType,
};

export async function build(scene, renderer) {
  const K = await makeKit(scene, renderer), { box, std, prop } = K, { conc } = K.mats;
  const squares = std({ map: grid(), roughness: 0.8 }, { porous: 0.2 });
  const wall = std({ color: 0x7d8283, roughness: 0.9 });

  const { x0, x1, z0, z1, h } = ROOM, T = 0.24, w = WINDOW, d = DOOR;
  box(x0 - T, d.end + T, -T, 0, z0 - T, z1 + T, squares);
  box(x0 - T, x1 + T, h, h + T, z0 - T, z1 + T, wall);
  box(x0 - T, x0, 0, h, z0 - T, z1 + T, wall);
  box(x0, x1 + T, 0, h, z1, z1 + T, squares);
  box(x0, w.x0, 0, h, z0 - T, z0, wall); box(w.x1, x1 + T, 0, h, z0 - T, z0, wall);
  box(w.x0, w.x1, 0, w.y0, z0 - T, z0, wall); box(w.x0, w.x1, w.y1, h, z0 - T, z0, wall);
  box(x1, x1 + 0.12, 0, h, z0, d.z0, wall); box(x1, x1 + 0.12, 0, h, d.z1, z1, wall);
  box(x1, x1 + 0.12, d.y1, h, d.z0, d.z1, wall);
  // corridor behind the door
  box(x1 + 0.12, d.end + T, 0, h, d.z0 - T, d.z0, conc); box(x1 + 0.12, d.end + T, 0, h, d.z1, d.z1 + T, conc);
  box(d.end, d.end + T, 0, h, d.z0, d.z1, conc); box(x1 + 0.12, d.end, d.y1, d.y1 + T, d.z0, d.z1, conc);

  if (TAP) stand(scene, K, squares);
  K.addWindow(); const door = K.addDoor(), valve = K.addPipe(), grate = K.addDrain();
  const { sun, sky } = K.addDaylight(), bulb = K.addBulb(0xfff1e0, 9, 0, h - 0.3, -0.6);
  await Promise.all([K.outside, K.load()]);
  row(prop);

  addEventListener('keydown', (e) => {
    if (e.code !== 'KeyV' || e.repeat) return;
    for (const b of window.flood.phys.bodies) if (!hide(b)) shapes(b);
  });
  const tweaks = new Tweaks(LIQUIDS, refresh), panel = addPanel(tweaks);
  if (TAP) (await import('./spigot-panel.js')).addSpigotPanel(panel);
  const leaks = LEAK ? (await import('./leak-panel.js')).addLeakPanel(panel) : null;
  // The tools in tools/lib/asset-page.js and tools/lib/try.mjs work with these.
  return { tweaks, panel, leaks, sun, sky, bulb, door, valve, grate, prop, shapes, hide, THREE: PARTS };
}

// The bench, the slope and the post of the sandbox for the tap, just as big as they are in the layout.
function stand(scene, { std, box, cyl }, squares) {
  const wood = std({ color: 0xa9804f, roughness: 0.7 }, { porous: 0.6 });
  const green = std({ color: 0x4c6154, roughness: 0.6 }, { porous: 0.2 });
  const pale = std({ color: 0x9a9a92, roughness: 0.85 }, { porous: 0.5 });
  for (const { name, box: b, round: r } of SOLIDS) {
    if (name === 'post') cyl(r[2], r[3], pale, r[0], r[3] / 2, r[1]);
    if (name !== 'bench') continue;
    const [x0, x1, z0, z1, top] = b, under = top - 0.05;
    box(x0, x1, under, top, z0, z1, wood); box(x0, x1, 0, under, z0, z1, green);
  }
  for (const [x0, x1, z0, z1, y0, y1] of RAMPS) {
    const side = new THREE.Shape([[x0, y0], [x1, y0], [x1, y1]].map((p) => new THREE.Vector2(...p)));
    const g = new THREE.ExtrudeGeometry(side, { depth: z1 - z0, bevelEnabled: false });
    const m = new THREE.Mesh(g, squares); m.position.z = z0;
    m.castShadow = m.receiveShadow = true; scene.add(m);
  }
}

// Stand the props on the floor, side by side. The game reads LAYOUT after this.
function row(prop) {
  const halves = LAYOUT.map(([n]) => { const p = prop(n); p.mesh.removeFromParent(); return p.half; });
  let x = -halves.reduce((a, s) => a + s.x * 2 + 0.2, -0.2) / 2;
  for (const [i, s] of halves.entries()) {
    LAYOUT[i][1] = [x + s.x, s.y + 0.002, 0]; x += s.x * 2 + 0.2;
  }
}

function grid() {
  const c = document.createElement('canvas'); c.width = c.height = 1000;
  const g = c.getContext('2d'); g.fillStyle = '#7b8183'; g.fillRect(0, 0, 1000, 1000);
  g.fillStyle = '#5f6668'; for (let i = 100; i < 1000; i += 100) { g.fillRect(i - 2, 0, 4, 1000); g.fillRect(0, i - 2, 1000, 4); }
  g.fillStyle = '#2c3234'; for (const i of [0, 994]) { g.fillRect(i, 0, 6, 1000); g.fillRect(0, i, 1000, 6); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// What a body collides as, taken from the physics itself.
function shapes(b) {
  const g = new THREE.Group(); g.name = 'shapes';
  const line = (color) => new THREE.LineBasicMaterial({ color, depthTest: false, depthWrite: false, transparent: true });
  const green = line(0x20ff50), red = line(0xff1010);
  for (let i = 0; i < b.rb.numColliders(); i++) {
    const c = b.rb.collider(i), s = c.shape, t = c.translationWrtParent(), r = s.radius, weight = !c.collisionGroups();
    const e = s.halfExtents, k = 2 * (s.borderRadius ?? 0);
    const geo = e ? new THREE.BoxGeometry(e.x * 2 + k, e.y * 2 + k, e.z * 2 + k)
      : s.halfHeight ? new THREE.CylinderGeometry(r, r, s.halfHeight * 2, 24) : new THREE.IcosahedronGeometry(weight ? 0.015 : r, 2);
    const m = new THREE.LineSegments(e || s.halfHeight ? new THREE.EdgesGeometry(geo, 10) : new THREE.WireframeGeometry(geo), weight ? red : green);
    const fill = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: weight ? 0xff1010 : 0x20ff50, transparent: true, opacity: 0.15, depthTest: false, depthWrite: false }));
    for (const o of [fill, m]) { o.position.set(t.x, t.y, t.z); o.renderOrder = 9; g.add(o); }
  }
  b.mesh.add(g);
}
function hide(b) { const g = b.mesh.getObjectByName('shapes'); g?.removeFromParent(); return !!g; }
