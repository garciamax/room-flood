// The iron and timber of the depot: railway track, buffer stop, columns, roof trusses,
// smoke extraction hood, overhead bridge crane, and servicing gantry.
import * as THREE from 'three';
import { DOOR, ROOM } from '../../config.js';
import { merge } from '../../shapes.js';
import { along, picture, rod } from '../../toys.js';
import { BUFFER, CRANE, GANTRY, LOCO, RAIL_Y, TREADS } from './layout.js';

const bar = (x0, x1, y0, y1, z0, z1) =>
  new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0)
    .translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);

// Standard-gauge track running the full length of the depot and out through the gate, plus west buffer stop.
export async function addTrack(scene, K, { iron, steel, rust, red }) {
  const sleeperMat = await K.surf('brown_planks_09', { color: 0x5d5246 }, { porous: 0.65 });
  const timber = [], chairs = [], web = [], head = [], stopRed = [];
  const xStart = BUFFER[1] + 0.08, xEnd = DOOR.end - 0.04;

  // Creosoted timber sleepers and cast-iron rail chairs
  for (let x = xStart; x < xEnd; x += 0.62) {
    timber.push(bar(x - 0.11, x + 0.11, 0, 0.06, -1.2, 1.2));
    for (const s of [-1, 1]) {
      const z = s * 0.745;
      chairs.push(
        bar(x - 0.09, x + 0.09, 0.055, 0.08, z - 0.11, z + 0.11),
        bar(x - 0.05, x + 0.05, 0.08, 0.125, z - 0.075, z - 0.03),
        bar(x - 0.05, x + 0.05, 0.08, 0.125, z + 0.03, z + 0.075),
      );
    }
  }
  // Two steel rails: wide foot, rusted web, and gleaming bright steel railhead at y = RAIL_Y (0.16)
  for (const s of [-1, 1]) {
    const z = s * 0.745;
    web.push(
      bar(BUFFER[0] + 0.02, xEnd, 0.06, 0.085, z - 0.06, z + 0.06),
      bar(BUFFER[0] + 0.02, xEnd, 0.085, RAIL_Y - 0.03, z - 0.016, z + 0.016),
    );
    head.push(bar(BUFFER[0] + 0.02, xEnd, RAIL_Y - 0.03, RAIL_Y, z - 0.035, z + 0.035));
  }

  // Heavy timber and iron buffer stop bolted against the west brick wall
  const [bx0, bx1, bz0, bz1, bt] = BUFFER;
  timber.push(
    bar(bx0, bx1 - 0.06, 0.86, bt, bz0, bz1),
    bar(bx0, bx1 - 0.08, 0, 0.86, -0.96, -0.66),
    bar(bx0, bx1 - 0.08, 0, 0.86, 0.66, 0.96),
  );
  stopRed.push(bar(bx1 - 0.06, bx1 - 0.01, 0.88, bt - 0.02, bz0 + 0.02, bz1 - 0.02));
  const by = LOCO.y + 1.02;
  for (const s of [-1, 1]) {
    const z = s * 0.88;
    chairs.push(
      along(0.16, 0.14, bx1 - 0.08, by, z, 16, 0.12),
      bar(bx0, bx1 - 0.04, 0.86, bt, z - 0.24, z - 0.18),
      bar(bx0, bx1 - 0.04, 0.86, bt, z + 0.18, z + 0.24),
    );
    head.push(along(0.2, 0.04, bx1 - 0.01, by, z, 18));
  }
  merge(timber, sleeperMat, scene);
  merge(chairs, iron, scene);
  merge(web, rust, scene);
  merge(head, steel, scene);
  merge(stopRed, red, scene);
}

// Steel wall columns, roof trusses, purlins, and overhead smoke extraction hood above the chimney.
export function addTrusses(scene, K, { frame, dark }, posts) {
  const list = [], hood = [], { x0, x1, z0, z1, h } = ROOM, low = h - 0.52;
  for (const x of posts) {
    for (const [a, b] of [[z0, z0 + 0.16], [z1 - 0.16, z1]]) {
      list.push(
        bar(x - 0.09, x + 0.09, 0, h, a, a + 0.016),
        bar(x - 0.09, x + 0.09, 0, h, b - 0.016, b),
        bar(x - 0.007, x + 0.007, 0, h, a, b),
        bar(x - 0.14, x + 0.14, 0, 0.02, a, b + (a > 0 ? 0 : 0.04)),
      );
    }
    for (const y of [low, h - 0.06]) list.push(bar(x - 0.05, x + 0.05, y, y + 0.05, z0, z1));
    const n = 10, step = (z1 - z0) / n;
    for (let i = 0; i < n; i++) {
      const a = z0 + i * step, up = i % 2;
      list.push(rod(0.018, [x, up ? h - 0.04 : low + 0.03, a], [x, up ? low + 0.03 : h - 0.04, a + step], 6));
    }
  }
  for (const z of [-2.4, -1.2, 0, 1.2, 2.4]) list.push(bar(x0, x1, h - 0.1, h, z - 0.03, z + 0.03));

  // Classic railway engine-shed smoke extraction trough suspended over the locomotive's chimney
  const cx = LOCO.x + 8.04;
  hood.push(
    bar(cx - 1.5, cx + 1.5, 4.68, 4.82, -0.72, -0.66),
    bar(cx - 1.5, cx + 1.5, 4.68, 4.82, 0.66, 0.72),
    bar(cx - 1.5, cx - 1.44, 4.68, 4.82, -0.72, 0.72),
    bar(cx + 1.44, cx + 1.5, 4.68, 4.82, -0.72, 0.72),
    bar(cx - 1.35, cx + 1.35, 4.82, 5.24, -0.58, 0.58),
    bar(cx - 0.55, cx + 0.55, 5.24, h, -0.42, 0.42),
  );
  for (const x of [cx - 1.35, cx + 1.35]) for (const z of [-0.62, 0.62]) {
    list.push(rod(0.016, [x, 4.8, z], [x, h, z], 6));
  }
  merge(list, frame, scene);
  merge(hood, dark, scene);
}

// Overhead travelling bridge crane across the tender maintenance bay.
export function addCrane(scene, K, { frame, yellow, steel, dark }) {
  const { x, rail: y } = CRANE, { x0, x1, z0, z1 } = ROOM, beams = [], body = [], links = [], black = [];
  for (const s of [-1, 1]) {
    const z = s > 0 ? z1 - 0.28 : z0 + 0.28;
    beams.push(bar(x0, x1, y - 0.2, y - 0.04, z - 0.06, z + 0.06));
    links.push(bar(x0, x1, y - 0.04, y, z - 0.025, z + 0.025));
  }
  for (const s of [-0.2, 0.2]) body.push(bar(x + s - 0.07, x + s + 0.07, y + 0.1, y + 0.38, z0 + 0.18, z1 - 0.18));
  for (const z of [z0 + 0.28, z1 - 0.28]) {
    body.push(bar(x - 0.48, x + 0.48, y + 0.04, y + 0.2, z - 0.09, z + 0.09));
    for (const s of [-0.34, 0.34]) {
      black.push(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 18).rotateX(Math.PI / 2).translate(x + s, y + 0.07, z));
    }
  }
  const z = -1.65, hook = 3.55;
  body.push(bar(x - 0.28, x + 0.28, y + 0.38, y + 0.54, z - 0.2, z + 0.2));
  black.push(new THREE.CylinderGeometry(0.11, 0.11, 0.32, 20).rotateZ(Math.PI / 2).translate(x, y + 0.22, z));
  for (let i = 0, n = Math.round((y + 0.1 - hook) / 0.06); i < n; i++) {
    const g = new THREE.TorusGeometry(0.024, 0.007, 6, 12).scale(1, 1.6, 1);
    links.push(g.rotateY(i % 2 ? Math.PI / 2 : 0).translate(x, hook + 0.1 + i * 0.06, z));
  }
  body.push(bar(x - 0.07, x + 0.07, hook - 0.06, hook + 0.1, z - 0.05, z + 0.05));
  links.push(new THREE.TorusGeometry(0.075, 0.02, 10, 22, 4.3).rotateZ(2.3).translate(x, hook - 0.17, z));
  merge(beams, frame, scene); merge(body, yellow, scene); merge(links, steel, scene); merge(black, dark, scene);
}

// Open-grating servicing gantry along the south wall beside the cab and tender.
export function addGantry(scene, K, { frame, yellow, steel }) {
  const G = GANTRY, { x0, x1, z0, z1, top } = G, posts = [], deck = [], rail = [];
  for (const x of G.posts) {
    for (const z of [z0 + 0.04, z1 - 0.04]) {
      posts.push(
        bar(x - 0.035, x + 0.035, 0, top - 0.06, z - 0.035, z + 0.035),
        bar(x - 0.08, x + 0.08, 0, 0.012, z - 0.04, z + 0.04),
      );
    }
    posts.push(
      rod(0.014, [x, 0.2, z0 + 0.04], [x, top - 0.2, z1 - 0.04], 6),
      rod(0.014, [x, top - 0.2, z0 + 0.04], [x, 0.2, z1 - 0.04], 6),
    );
  }
  for (const z of [z0, z1 - 0.05]) posts.push(bar(x0, x1, top - 0.1, top - 0.012, z, z + 0.05));
  // Open grating deck so floodwater rises cleanly through it
  for (let x = x0; x < x1; x += 0.055) deck.push(bar(x, x + 0.007, top - 0.03, top, z0, z1));
  for (let z = z0; z <= z1; z += 0.11) deck.push(bar(x0, x1, top - 0.02, top - 0.012, z - 0.003, z + 0.003));
  // Stairs descending east to the concrete foot block
  const [run, rise] = G.step, slope = rise / run, end = x1 + run * 9;
  for (const [x, y] of TREADS) {
    for (let k = 0; k < 6; k++) deck.push(bar(x + k * 0.045, x + k * 0.045 + 0.008, y - 0.035, y, z0 + 0.1, z1 - 0.1));
    for (const z of [z0 + 0.1, z1 - 0.12]) deck.push(bar(x, x + run, y - 0.04, y, z, z + 0.02));
  }
  for (const z of [z0 + 0.08, z1 - 0.08]) {
    const g = bar(0, Math.hypot(run * 9, rise * 9), -0.17, 0.04, -0.015, 0.015);
    posts.push(g.rotateZ(-Math.atan(slope)).translate(x1, top - 0.02, z));
  }
  // Yellow safety handrails along the north (trackside) edge and west end
  const tube = (a, b) => rail.push(rod(0.018, a, b, 8)), zn = z0 + 0.01;
  for (const y of [0.52, 1.03]) {
    tube([x0 + 0.02, top + y, zn], [x1, top + y, zn]);
    tube([x0 + 0.02, top + y, zn], [x0 + 0.02, top + y, z1 - 0.02]);
  }
  for (let i = 0; i <= 5; i++) {
    const x = x0 + 0.02 + ((x1 - x0 - 0.02) * i) / 5;
    tube([x, top - 0.05, zn], [x, top + 1.03, zn]);
  }
  tube([x0 + 0.02, top - 0.05, z1 - 0.02], [x0 + 0.02, top + 1.03, z1 - 0.02]);
  const zs = z0 + 0.08;
  tube([x1, top + 1.03, zn], [end, 1.03, zs]);
  for (let i = 1; i <= 8; i += 2) {
    const x = x1 + run * i;
    tube([x, top - rise * i, zs], [x, top - rise * i + 1.03, zs]);
  }
  rail.push(bar(x0, x1, top, top + 0.1, zn - 0.004, zn + 0.004));
  K.box(x1 + run * 8, 3.68, 0, 0.2, z0 + 0.08, z1 - 0.08, K.mats.conc);
  merge(posts, frame, scene); merge(deck, steel, scene); merge(rail, yellow, scene);
}

// Hazard warning stripe texture for the lifting flood gate.
export function hazardTape(K) {
  const map = picture(1024, 64, (c, w, h) => {
    c.fillStyle = '#d9a013'; c.fillRect(0, 0, w, h); c.fillStyle = '#16181a';
    for (let i = -1; i < 17; i++) {
      c.beginPath(); c.moveTo(i * 64, h); c.lineTo(i * 64 + 32, h);
      c.lineTo(i * 64 + 96, 0); c.lineTo(i * 64 + 64, 0); c.fill();
    }
  });
  return K.std({ map, roughness: 0.6 }, { porous: 0.1 });
}
