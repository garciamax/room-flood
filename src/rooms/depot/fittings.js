// Fixed depot fittings along the north brick wall: railway water column, fitter's workbench,
// locomotive spares rack, and timber coaling bunker.
import * as THREE from 'three';
import { PIPE } from '../../config.js';
import { merge, random } from '../../shapes.js';
import { along, rod, upright } from '../../toys.js';
import { COLUMN } from './layout.js';

const bar = (x0, x1, y0, y1, z0, z1) =>
  new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0)
    .translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);

// Classic British railway cast-iron water column (standpipe) with curved swing-arm spout and crimson valve wheel.
export function addWaterColumn(scene, K, { iron, red, dark, steel, brass }) {
  const { x, z } = COLUMN, [fx, fy, fz] = PIPE.jet.from;
  const col = [], accent = [], bag = [], trim = [];
  // Concrete plinth and flanged cast-iron standpipe
  K.box(x - 0.22, x + 0.22, 0, 0.14, z - 0.22, z + 0.22, K.mats.conc);
  col.push(
    upright(0.21, 0.12, x, 0.2, z, 20, 0.16),
    upright(0.14, 1.0, x, 0.76, z, 20, 0.125),
    upright(0.12, 2.55, x, 2.54, z, 20, 0.11),
    upright(0.17, 0.08, x, 1.26, z, 20),
    upright(0.16, 0.08, x, 2.6, z, 20),
    upright(0.17, 0.18, x, 3.84, z, 20, 0.13),
    new THREE.SphereGeometry(0.12, 16, 12).translate(x, 4.02, z),
  );
  // Decorative red collar & valve boss facing +z into the aisle
  accent.push(
    upright(0.145, 0.22, x, 1.25, z, 20),
    new THREE.CylinderGeometry(0.06, 0.06, 0.18, 16).rotateX(Math.PI / 2).translate(x, 1.25, z + 0.14),
  );
  trim.push(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 12).rotateX(Math.PI / 2).translate(x, 1.25, z + 0.22));
  // Curved gooseneck swing arm arching out from the column top to the pouring mouth
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(x, 3.84, z),
    new THREE.Vector3(x + 0.14, 3.96, z + 0.22),
    new THREE.Vector3(x + 0.3, 3.88, z + 0.46),
    new THREE.Vector3(fx, fy + 0.12, fz),
  ]);
  col.push(new THREE.TubeGeometry(armCurve, 18, 0.095, 16, false));
  // Ribbed canvas water-bag spout at the end of the gooseneck
  const [dx, dy, dz] = PIPE.jet.dir;
  const dir = new THREE.Vector3(dx, dy, dz).normalize();
  const bagEnd = new THREE.Vector3(fx, fy, fz).addScaledVector(dir, 0.14);
  const bagStart = new THREE.Vector3(fx, fy, fz).addScaledVector(dir, -0.2);
  bag.push(rod(0.105, bagStart.toArray(), bagEnd.toArray(), 16));
  const collar = new THREE.TorusGeometry(0.108, 0.014, 8, 18);
  collar.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir));
  trim.push(collar.translate(fx, fy, fz));
  // Brace rod from upper column to arm
  trim.push(rod(0.015, [x, 3.25, z + 0.11], [x + 0.28, 3.84, z + 0.42], 8));

  merge(col, iron, scene);
  merge(accent, red, scene);
  merge(bag, dark, scene);
  merge(trim, brass, scene);

  const [wx, wy, wz] = PIPE.wheel;
  const valve = K.addWheel(wx, wy, wz);
  valve.rotation.y = 0;                            // face into the north aisle (+z)
  valve.scale.setScalar(1.45);
  return valve;
}

// Depot fitter's heavy oak & green steel workbench with drawers and engineer's vice.
export async function addBench(scene, K, [x0, x1, z0, z1, top]) {
  const { box, mats, std } = K;
  const wood = await K.surf('brown_planks_09', { color: 0x99846e }, { porous: 0.5 });
  const green = std({ color: 0x354d42, roughness: 0.58, metalness: 0.25 }, { porous: 0.1 });
  box(x0, x1, top - 0.07, top, z0, z1, wood, 0.6);
  box(x0 + 0.06, x1 - 0.06, 0.18, 0.21, z0 + 0.04, z1 - 0.06, wood, 0.6);
  for (const x of [x0 + 0.05, x1 - 0.13]) for (const z of [z0 + 0.03, z1 - 0.11]) {
    box(x, x + 0.08, 0, top - 0.07, z, z + 0.08, green);
  }
  box(x0 + 0.05, x1 - 0.05, top - 0.17, top - 0.07, z1 - 0.07, z1 - 0.04, green);
  for (const x of [x0 + 0.35, x0 + 1.15]) {
    box(x, x + 0.58, top - 0.24, top - 0.075, z1 - 0.045, z1 - 0.015, green);
    box(x + 0.23, x + 0.35, top - 0.165, top - 0.15, z1 - 0.015, z1 + 0.012, mats.steel);
  }
  // Engineer's vice on the east corner
  const v = x1 - 0.24, list = [];
  list.push(
    bar(v - 0.09, v + 0.09, top, top + 0.04, z1 - 0.28, z1 - 0.06),
    bar(v - 0.05, v + 0.05, top + 0.04, top + 0.12, z1 - 0.24, z1 - 0.08),
    bar(v - 0.085, v + 0.085, top + 0.1, top + 0.17, z1 - 0.16, z1 - 0.11),
    bar(v - 0.085, v + 0.085, top + 0.1, top + 0.17, z1 - 0.08, z1 - 0.03),
    rod(0.014, [v, top + 0.09, z1 - 0.09], [v, top + 0.09, z1 + 0.09], 10),
    rod(0.007, [v - 0.1, top + 0.09, z1 + 0.08], [v + 0.1, top + 0.09, z1 + 0.08], 8),
  );
  merge(list, std({ color: 0x263f4d, roughness: 0.4, metalness: 0.55 }, { porous: 0 }), scene);
}

// Heavy timber-and-iron spares rack holding locomotive brake blocks, spare springs, and brass axle bearings.
export async function addRack(scene, K, [x0, x1, z0, z1, top]) {
  const { box, mats } = K;
  const wood = await K.surf('rough_wood', { color: 0x8f8476 }, { porous: 0.6 });
  box(x0, x1, 0, 0.08, z0, z1, wood, 0.8);
  box(x0, x1, 0.52, 0.58, z0 + 0.02, z1 - 0.02, wood, 0.8);
  box(x0, x1, top - 0.06, top, z0, z1, wood, 0.8);
  for (const x of [x0, (x0 + x1) / 2 - 0.035, x1 - 0.07]) for (const z of [z0, z1 - 0.07]) {
    box(x, x + 0.07, 0.08, top - 0.06, z, z + 0.07, wood, 0.8);
  }
  const iron = [], brass = [], steel = [];
  // Cast-iron brake blocks on the lower shelf
  for (let i = 0; i < 6; i++) {
    const x = x0 + 0.22 + i * 0.31;
    iron.push(bar(x - 0.09, x + 0.09, 0.08, 0.32, z0 + 0.12, z1 - 0.14));
  }
  // Spare coiled buffer springs and brass axle bearings on the middle & top shelves
  for (let i = 0; i < 4; i++) {
    const x = x0 + 0.28 + i * 0.46;
    steel.push(
      along(0.09, 0.24, x, 0.72, (z0 + z1) / 2, 16),
      new THREE.TorusGeometry(0.11, 0.022, 8, 18).rotateY(Math.PI / 2).translate(x, top + 0.11, (z0 + z1) / 2),
    );
  }
  for (let i = 0; i < 3; i++) {
    const x = x0 + 0.42 + i * 0.56;
    brass.push(
      bar(x - 0.12, x + 0.12, 0.58, 0.72, z0 + 0.16, z1 - 0.16),
      new THREE.CylinderGeometry(0.08, 0.08, 0.18, 16).rotateZ(Math.PI / 2).translate(x, 0.74, (z0 + z1) / 2),
    );
  }
  merge(iron, K.std({ color: 0x2d3136, roughness: 0.6, metalness: 0.5 }, { porous: 0.1 }), scene);
  merge(steel, mats.steel, scene);
  merge(brass, mats.brass, scene);
}

// Timber coaling bunker beside the tender, brimming with dark glistening locomotive coal.
export async function addCoalBin(scene, K, [x0, x1, z0, z1, top]) {
  const { box } = K;
  const wood = await K.surf('rough_wood', { color: 0x73685c }, { porous: 0.65 });
  const coalMat = await K.surf('dark_rock_02', {
    color: 0x383a3e, roughness: 0.86, normalScale: new THREE.Vector2(1.1, 1.1),
  }, { porous: 0.25 });
  const iron = K.std({ color: 0x282b2e, roughness: 0.55, metalness: 0.65 }, { porous: 0.05 });

  // Planks enclosing back, sides, and stepped front lip
  box(x0, x0 + 0.08, 0, top, z0, z1, wood, 0.7);
  box(x1 - 0.08, x1, 0, top, z0, z1, wood, 0.7);
  box(x0 + 0.08, x1 - 0.08, 0, top + 0.22, z0, z0 + 0.08, wood, 0.7);
  box(x0 + 0.08, x1 - 0.08, 0, top - 0.16, z1 - 0.08, z1, wood, 0.7);
  // Corner iron straps
  const straps = [];
  for (const x of [x0 + 0.02, x1 - 0.02]) for (const y of [0.24, 0.64, top - 0.2]) {
    straps.push(bar(x - 0.03, x + 0.03, y - 0.03, y + 0.03, z1 - 0.01, z1 + 0.015));
  }
  merge(straps, iron, scene);

  // Heaped coal bed inside the bunker
  const rnd = random(40103), lumps = [bar(x0 + 0.08, x1 - 0.08, 0.04, top - 0.2, z0 + 0.08, z1 - 0.08)];
  for (let i = 0; i < 65; i++) {
    const cx = rnd(x0 + 0.18, x1 - 0.18), cz = rnd(z0 + 0.18, z1 - 0.18);
    const back = 1 - (cz - z0) / (z1 - z0);
    const cy = top - 0.18 + back * 0.26 + rnd(-0.04, 0.08);
    const r = rnd(0.08, 0.19);
    lumps.push(new THREE.DodecahedronGeometry(r, 0).scale(1.15, 0.72, 1).rotateY(rnd(0, 6)).translate(cx, cy, cz));
  }
  merge(lumps, coalMat, scene);
}
