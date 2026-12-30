// Backrooms architectural details: drop-ceiling T-bar grid, glowing fluorescent troffers, collapsed
// ceiling tile bay with exposed plenum pipes, baseboards, outlets, vents, risers, and steel exit door.
import * as THREE from 'three';
import { ROOM, DOOR } from '../../config.js';
import { merge } from '../../shapes.js';
import { PARTITIONS, COLUMNS, HEADERS, HOLE, VALVES, SPRINKLERS } from './layout.js';
import { exitSignTexture, singleTileTexture } from './textures.js';

const { x0, x1, z0, z1, h } = ROOM;

// Fluorescent troffer positions [cx, cz, state]: 'on' | 'dim' | 'off'
// Placed on the 1.2 m x 0.6 m ceiling grid so every corridor glows with uncanny office light.
export const TROFFERS = [
  // West hall & NW/SW corridors
  [-4.6, -3.3, 'on'], [-4.6, -0.3, 'on'], [-4.6, 2.7, 'dim'],
  [-2.6, -3.3, 'on'], [-2.6, 2.7, 'on'],
  // Central hub & north/south bays
  [-0.4, -0.9, 'on'], [-0.4, 1.5, 'on'], [0.4, -3.3, 'on'],
  [1.0, -0.3, 'on'], [1.0, 3.3, 'on'],
  // East gallery & NE/SE corridors
  [2.6, -3.3, 'off'], [2.6, 0.9, 'on'], [3.4, 3.3, 'on'],
  [4.4, -3.3, 'on'], [4.4, -0.3, 'on'], [4.4, 2.7, 'on'],
];

// Acoustic drop ceiling with a real cutout at HOLE, 3D aluminum T-bar grid, fluorescent troffers,
// and an exposed dark ceiling plenum containing the burst overhead water main and sagging tile.
export function addCeiling(scene, K, mats) {
  const { std, box, cyl } = K, { ceil, metal, dark, rust, steel } = mats;
  const H = HOLE;

  // Ceiling slab in four rectangular panels around the collapsed tile bay (castShadow = false so
  // soft overhead directional light reaches the maze and generates crisp caustics & prop shadows).
  const panel = (a, b, c, e) => {
    const m = box(a, b, h, h + 0.06, c, e, ceil, 1 / 2.4);
    m.castShadow = false;
    return m;
  };
  panel(x0 - 0.24, H.x0, z0 - 0.24, z1 + 0.24);
  panel(H.x1, x1 + 0.24, z0 - 0.24, z1 + 0.24);
  panel(H.x0, H.x1, z0 - 0.24, H.z0);
  panel(H.x0, H.x1, H.z1, z1 + 0.24);

  // 3D aluminum T-bar suspension grid (1.2 m along X, 0.6 m along Z)
  const bars = [], bt = 0.022, bh = 0.014, by = h - bh / 2;
  const addBar = (a, b, c, e) => {
    if (b <= a || e <= c) return;
    bars.push(new THREE.BoxGeometry(b - a, bh, e - c).translate((a + b) / 2, by, (c + e) / 2));
  };
  for (let z = z0 + 0.2; z < z1; z += 0.6) {
    if (z > H.z0 + 0.05 && z < H.z1 - 0.05) {
      addBar(x0, H.x0, z - bt / 2, z + bt / 2);
      addBar(H.x1, x1, z - bt / 2, z + bt / 2);
    } else {
      addBar(x0, x1, z - bt / 2, z + bt / 2);
    }
  }
  for (let x = x0 + 0.4; x < x1; x += 1.2) {
    if (x > H.x0 + 0.05 && x < H.x1 - 0.05) {
      addBar(x - bt / 2, x + bt / 2, z0, H.z0);
      addBar(x - bt / 2, x + bt / 2, H.z1, z1);
    } else {
      addBar(x - bt / 2, x + bt / 2, z0, z1);
    }
  }
  // Rim frame around the collapsed tile hole
  addBar(H.x0 - bt, H.x1 + bt, H.z0 - bt, H.z0);
  addBar(H.x0 - bt, H.x1 + bt, H.z1, H.z1 + bt);
  addBar(H.x0 - bt, H.x0, H.z0, H.z1);
  addBar(H.x1, H.x1 + bt, H.z0, H.z1);
  const gridMesh = merge(bars, metal, scene);
  gridMesh.castShadow = false;

  // Recessed fluorescent light troffer diffusers + frames
  const glowOn = std({ color: 0xfdf7d4, roughness: 0.25, emissive: 0xf5ec9e, emissiveIntensity: 2.35 }, { porous: 0 });
  const glowDim = std({ color: 0xc2bc88, roughness: 0.45, emissive: 0xd8c868, emissiveIntensity: 0.52 }, { porous: 0 });
  const glowOff = std({ color: 0x6c6a58, roughness: 0.55 }, { porous: 0 });
  const buckets = { on: [], dim: [], off: [] }, frames = [];
  for (const [cx, cz, state] of TROFFERS) {
    const fw = 1.06, fd = 0.5;
    buckets[state].push(new THREE.BoxGeometry(fw - 0.05, 0.012, fd - 0.05).translate(cx, h - 0.008, cz));
    // Thin aluminum bezel around diffuser
    frames.push(
      new THREE.BoxGeometry(fw, 0.018, 0.025).translate(cx, h - 0.01, cz - fd / 2 + 0.012),
      new THREE.BoxGeometry(fw, 0.018, 0.025).translate(cx, h - 0.01, cz + fd / 2 - 0.012),
      new THREE.BoxGeometry(0.025, 0.018, fd).translate(cx - fw / 2 + 0.012, h - 0.01, cz),
      new THREE.BoxGeometry(0.025, 0.018, fd).translate(cx + fw / 2 - 0.012, h - 0.01, cz),
    );
  }
  const fMesh = merge(frames, metal, scene); fMesh.castShadow = false;
  for (const [k, m] of [['on', glowOn], ['dim', glowDim], ['off', glowOff]]) {
    if (!buckets[k].length) continue;
    const mesh = merge(buckets[k], m, scene);
    mesh.castShadow = false;
  }

  // Dark ceiling plenum cavity above the collapsed tile bay (y = h .. h + 0.52)
  const pt = h + 0.52, plenumMat = std({ color: 0x161510, roughness: 0.92 }, { porous: 0.2 });
  const pl = (a, b, y0, y1, c, e) => { const m = box(a, b, y0, y1, c, e, plenumMat); m.castShadow = false; };
  pl(H.x0 - 0.06, H.x1 + 0.06, pt, pt + 0.06, H.z0 - 0.06, H.z1 + 0.06);
  pl(H.x0 - 0.06, H.x0, h, pt, H.z0 - 0.06, H.z1 + 0.06);
  pl(H.x1, H.x1 + 0.06, h, pt, H.z0 - 0.06, H.z1 + 0.06);
  pl(H.x0, H.x1, h, pt, H.z0 - 0.06, H.z0);
  pl(H.x0, H.x1, h, pt, H.z1, H.z1 + 0.06);

  // Exposed overhead burst water main & galvanized HVAC duct inside the plenum
  const py = h + 0.16, pz = -0.45, hx = (H.x0 + H.x1) / 2;
  cyl(0.052, H.x1 - H.x0 + 0.08, rust, hx, py, pz, 0, Math.PI / 2).castShadow = false;
  cyl(0.072, 0.11, rust, hx, py, pz, 0, Math.PI / 2).castShadow = false; // ruptured collar
  cyl(0.038, 0.14, dark, hx, py - 0.08, pz).castShadow = false; // split outlet mouth
  // Secondary overhead conduit & galvanized HVAC duct running along Z
  cyl(0.018, H.z1 - H.z0 + 0.06, steel, H.x0 + 0.18, h + 0.28, (H.z0 + H.z1) / 2, Math.PI / 2).castShadow = false;
  box(H.x1 - 0.34, H.x1 - 0.12, h + 0.24, h + 0.44, H.z0, H.z1, metal).castShadow = false;

  // Single-tile waterlogged acoustic material for broken / fallen tiles
  const soggyTile = std({ map: singleTileTexture(), roughness: 0.94 }, { porous: 0.65 });

  // Sagging broken acoustic tile dangling askew from the west edge of the hole
  const sag = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.02, 0.56), soggyTile);
  sag.position.set(H.x0 + 0.18, h - 0.18, H.z0 + 0.38);
  sag.rotation.set(0.16, 0.08, -0.85);
  sag.receiveShadow = true;
  scene.add(sag);

  // A waterlogged fallen acoustic tile leaning against the NW partition wall beside the bucket
  const fallen = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.56, 0.58), soggyTile);
  fallen.position.set(-1.74, 0.27, -1.08);
  fallen.rotation.set(0, 0.12, 0.24);
  fallen.castShadow = fallen.receiveShadow = true;
  scene.add(fallen);
}

// Brown vinyl cove baseboards around all outer walls, partitions, and columns, plus outlets & HVAC grilles.
export function addTrimAndDetails(scene, K, mats) {
  const { std, box } = K, { wall, metal, dark } = mats;
  const baseMat = std({ color: 0x4b3b28, roughness: 0.58 }, { porous: 0.25, grime: 0.25 });
  const ivory = std({ color: 0xd8d0b0, roughness: 0.45 }, { porous: 0.08 });
  const trim = [], bh = 0.1, bt = 0.014;
  const strip = (a, b, c, e) => {
    if (b <= a || e <= c) return;
    trim.push(new THREE.BoxGeometry(b - a, bh, e - c).translate((a + b) / 2, bh / 2, (c + e) / 2));
  };

  // Outer walls
  strip(x0, x1, z0, z0 + bt);
  strip(x0, x1, z1 - bt, z1);
  strip(x0, x0 + bt, z0, z1);
  strip(x1 - bt, x1, z0, DOOR.z0 - 0.08);
  strip(x1 - bt, x1, DOOR.z1 + 0.08, z1);

  // Partitions & columns: wrap all 4 sides cleanly
  for (const [a, b, c, e] of [...PARTITIONS, ...COLUMNS]) {
    strip(a - bt, b + bt, c - bt, c);
    strip(a - bt, b + bt, e, e + bt);
    strip(a - bt, a, c, e);
    strip(b, b + bt, c, e);
  }
  merge(trim, baseMat, scene);

  // Drywall portal header beams spanning the wide Backrooms openings (no grime on horizontal soffits)
  const headerMat = mats.headerWall ?? wall;
  for (const [a, b, y0, y1, c, e] of HEADERS) box(a, b, y0, y1, c, e, headerMat, 0.5);

  // Ivory duplex electrical outlets scattered low on walls and columns
  const plates = [], slots = [];
  const outlet = (x, y, z, ry) => {
    const g = new THREE.BoxGeometry(0.075, 0.115, 0.01).rotateY(ry).translate(x, y, z);
    plates.push(g);
    for (const dy of [-0.022, 0.022]) {
      slots.push(new THREE.BoxGeometry(0.024, 0.016, 0.013).rotateY(ry).translate(x, y + dy, z));
    }
  };
  outlet(-1.435, 0.38, -2.5, Math.PI / 2);
  outlet(-1.435, 0.38, 2.4, Math.PI / 2);
  outlet(2.475, 0.38, -0.8, -Math.PI / 2);
  outlet(-3.275, 0.38, 0.72, Math.PI / 2);
  outlet(1.9, 0.38, 2.075, Math.PI);
  outlet(0.0, 0.38, -4.395, 0);
  outlet(-5.595, 0.38, -0.8, Math.PI / 2);
  outlet(5.595, 0.38, 1.12, -Math.PI / 2); // light switch plate beside exit door
  // Raised switch plate beside exit door
  plates.push(new THREE.BoxGeometry(0.075, 0.115, 0.012).rotateY(-Math.PI / 2).translate(5.594, 1.32, 0.94));
  slots.push(new THREE.BoxGeometry(0.012, 0.028, 0.024).rotateY(-Math.PI / 2).translate(5.586, 1.32, 0.94));
  merge(plates, ivory, scene);
  merge(slots, dark, scene);

  // Wall HVAC return air louver grilles
  const vents = [], ventDark = [];
  const vent = (x, y, z, ry) => {
    const w = 0.46, vh = 0.28;
    ventDark.push(new THREE.BoxGeometry(w - 0.04, vh - 0.04, 0.012).rotateY(ry).translate(x, y, z));
    vents.push(
      new THREE.BoxGeometry(w, 0.022, 0.022).rotateY(ry).translate(x, y - vh / 2 + 0.01, z),
      new THREE.BoxGeometry(w, 0.022, 0.022).rotateY(ry).translate(x, y + vh / 2 - 0.01, z),
      new THREE.BoxGeometry(0.022, vh, 0.022).rotateY(ry).translate(x - (Math.cos(ry) * (w / 2 - 0.01)), y, z + Math.sin(ry) * (w / 2 - 0.01)),
      new THREE.BoxGeometry(0.022, vh, 0.022).rotateY(ry).translate(x + (Math.cos(ry) * (w / 2 - 0.01)), y, z - Math.sin(ry) * (w / 2 - 0.01)),
    );
    for (let k = -3; k <= 3; k++) {
      vents.push(new THREE.BoxGeometry(w - 0.04, 0.008, 0.018).rotateY(ry).translate(x, y + k * 0.032, z));
    }
  };
  vent(2.1, 0.34, 2.072, Math.PI);
  vent(-2.6, 0.34, -1.688, Math.PI);
  vent(5.59, 2.48, 2.95, -Math.PI / 2);
  merge(ventDark, dark, scene);
  merge(vents, metal, scene);
}

// Plumbing risers, red shutoff wheels, and overhead ceiling fire sprinkler heads.
export function addPlumbing(scene, K, mats) {
  const { cyl, box } = K, { rust, steel, brass } = mats;
  const wheels = {};

  // Ceiling leak riser on the east face of the NW partition wall
  const [cx, cy, cz] = VALVES.ceiling, px = cx - 0.08;
  cyl(0.032, h, rust, px, h / 2, cz);
  for (const y of [0.35, cy - 0.14, cy + 0.14, 2.25]) cyl(0.044, 0.045, steel, px, y, cz);
  for (const y of [0.35, 2.25]) box(-1.44, px, y - 0.016, y + 0.016, cz - 0.016, cz + 0.016, steel);
  cyl(0.016, 0.09, brass, px + 0.045, cy, cz, 0, Math.PI / 2);
  wheels.ceiling = K.addWheel(cx, cy, cz);

  // Sprinkler riser on the south face of the NE partition wall wing
  const [sx, sy, sz] = VALVES.sprinklers, pz = sz - 0.08;
  cyl(0.032, h, rust, sx, h / 2, pz);
  for (const y of [0.35, sy - 0.14, sy + 0.14, 2.25]) cyl(0.044, 0.045, steel, sx, y, pz);
  for (const y of [0.35, 2.25]) box(sx - 0.016, sx + 0.016, y - 0.016, y + 0.016, -1.92, pz, steel);
  cyl(0.016, 0.09, brass, sx, sy, pz + 0.045, Math.PI / 2, 0);
  const sw = K.addWheel(sx, sy, sz);
  sw.rotation.y = 0; // faces +Z into the central hub
  wheels.sprinklers = sw;

  // Overhead fire sprinkler heads protruding from the acoustic drop ceiling
  const heads = SPRINKLERS.flatMap(([x, y, z]) => [
    new THREE.CylinderGeometry(0.034, 0.038, 0.012, 20).translate(x, h - 0.006, z),
    new THREE.CylinderGeometry(0.012, 0.012, h - y, 12).translate(x, (h + y) / 2, z),
    new THREE.CylinderGeometry(0.032, 0.032, 0.005, 18).translate(x, y, z),
  ]);
  merge(heads, brass, scene);

  return wheels;
}

// Institutional steel service/fire door with push bar, glowing red EXIT sign, and dark flooded corridor behind.
export function addServiceDoor(scene, K, mats) {
  const { std, box, cyl } = K, { steel, dark, wall } = mats, d = DOOR;
  const dw = d.z1 - d.z0, dh = d.y1 - d.y0, c = 0.08;
  const frameMat = std({ color: 0x3b3830, roughness: 0.45, metalness: 0.4 }, { porous: 0.05 });
  const leafMat = std({ color: 0x7a7665, roughness: 0.42, metalness: 0.25 }, { porous: 0.1, grime: 0.3 });

  // Heavy welded steel door frame
  box(x1 - 0.03, x1 + 0.12, 0, d.y1 + c, d.z0 - c, d.z0, frameMat);
  box(x1 - 0.03, x1 + 0.12, 0, d.y1 + c, d.z1, d.z1 + c, frameMat);
  box(x1 - 0.03, x1 + 0.12, d.y1, d.y1 + c, d.z0, d.z1, frameMat);

  // Swinging steel fire door leaf
  const door = new THREE.Group();
  door.position.set(x1 - 0.005, d.y0, d.z1);
  scene.add(door);
  box(0, 0.05, 0.006, dh - 0.006, -dw + 0.006, -0.006, leafMat, 1, door);
  // Kickplate at bottom + vertical wire-glass vision window frame
  box(-0.004, 0.002, 0.006, 0.28, -dw + 0.02, -0.02, steel, 1, door);
  const vz0 = -dw + 0.24, vz1 = -dw + 0.42, vy0 = 1.28, vy1 = 1.88;
  box(-0.008, 0.054, vy0, vy1, vz0, vz1, frameMat, 1, door);
  box(-0.01, 0.056, vy0 + 0.025, vy1 - 0.025, vz0 + 0.025, vz1 - 0.025, dark, 1, door);
  // Panic push bar across the inside of the door
  cyl(0.016, dw - 0.24, steel, -0.055, 0.96, -dw / 2, Math.PI / 2, 0, door);
  for (const z of [-dw + 0.14, -0.14]) {
    box(-0.055, 0.002, 0.92, 1.0, z - 0.025, z + 0.025, frameMat, 1, door);
  }

  // Illuminated red EXIT sign box above the door lintel
  const exitFace = std({ map: exitSignTexture(), roughness: 0.35, emissive: 0xff2818, emissiveMap: exitSignTexture(), emissiveIntensity: 1.9 }, { porous: 0 });
  box(x1 - 0.075, x1, 2.38, 2.58, -0.24, 0.24, frameMat);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.18), exitFace);
  sign.rotation.y = -Math.PI / 2;
  sign.position.set(x1 - 0.077, 2.48, 0);
  scene.add(sign);
  const exitGlow = new THREE.PointLight(0xff2c1c, 1.8, 3.2, 2);
  exitGlow.position.set(x1 - 0.22, 2.46, 0);
  scene.add(exitGlow);

  // Dark flooded Backrooms corridor continuing behind the door
  const cx = x1 + 0.12, T = 0.24;
  const darkWall = wall.clone();
  darkWall.color = new THREE.Color(0x524c38);
  const darkCeil = std({ color: 0x26241a, roughness: 0.85 }, { porous: 0.2 });
  box(cx, d.end + T, 0, h, d.z0 - T, d.z0, darkWall, 0.5);
  box(cx, d.end + T, 0, h, d.z1, d.z1 + T, darkWall, 0.5);
  box(d.end, d.end + T, 0, h, d.z0, d.z1, darkWall, 0.5);
  box(cx, d.end, d.y1, d.y1 + T, d.z0, d.z1, darkCeil);
  // Faint dim fluorescent strip glowing in the dark corridor behind the door
  const dimStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.014, 0.32),
    std({ color: 0x8e8858, emissive: 0xb8a852, emissiveIntensity: 0.9 }, { porous: 0 }),
  );
  dimStrip.position.set(x1 + 0.9, d.y1 - 0.01, 0);
  scene.add(dimStrip);

  return door;
}
