// Timber roof trusses, 3-tier cantilever lumber rack, braced barn workshop door, sawdust heap, and cut-list board.
import * as THREE from 'three';
import { ROOM, DOOR, HEAPS, heapAt } from '../../config.js';
import { merge, random } from '../../shapes.js';
import { carpenter } from '../../timber.js';
import { noise } from '../../rock.js';
import { rod } from '../../lean.js';
import { LITE } from '../../device.js';
import { RACK } from './layout.js';

export function addWoodwork(scene, K, mats) {
  const { std, box } = K, { brass, dark } = K.mats;
  const { oak, darkOak, iron, shavings } = mats;
  const { x0, x1, z0, z1, h } = ROOM;
  const rnd = random(71823), { beam } = carpenter(rnd);

  // --- 1. Exposed timber roof trusses, wall plates, and purlins
  {
    const truss = [], straps = [];
    // Wall plates along north and south walls
    truss.push(beam(x0, x1, h - 0.24, h - 0.08, z0, z0 + 0.14, 0.8), beam(x0, x1, h - 0.24, h - 0.08, z1 - 0.14, z1, 0.8));
    // Purlins running along x under the plank ceiling
    for (const z of [-1.8, -0.6, 0.6, 1.8]) truss.push(beam(x0, x1, h - 0.1, h, z - 0.045, z + 0.045, 0.9));
    // Three king-post timber tie beams spanning Z
    for (const x of [-2.4, 0, 2.4]) {
      truss.push(
        beam(x - 0.08, x + 0.08, h - 0.56, h - 0.36, z0, z1, 0.8),             // main tie beam
        beam(x - 0.07, x + 0.07, h - 0.36, h, -0.07, 0.07, 1.1),               // king post
      );
      for (const s of [-1, 1]) {
        // Knee braces at the walls + diagonal queen struts up to ceiling
        const knee = beam(-0.055, 0.055, -0.36, 0.36, -0.055, 0.055, 1.1);
        knee.rotateX(s * 0.78).translate(x, h - 0.72, s * (z1 - 0.28));
        truss.push(knee);
        const strut = beam(-0.05, 0.05, -0.45, 0.45, -0.05, 0.05, 1.1);
        strut.rotateX(-s * 1.15).translate(x, h - 0.21, s * 0.42);
        truss.push(strut);
      }
      // Forged iron king-post stirrup strap
      straps.push(beam(x - 0.086, x + 0.086, h - 0.57, h - 0.24, -0.08, 0.08));
    }
    merge(truss, darkOak, scene);
    merge(straps, iron, scene);
  }

  // --- 2. 3-tier cantilever lumber rack along the south wall
  {
    const { posts, z0: rz0, z1: rz1, top, shelves, thick } = RACK;
    const timber = [], brackets = [];
    for (const x of posts) {
      timber.push(beam(x - 0.05, x + 0.05, 0, top, rz1 - 0.14, rz1, 1.2));
      for (const y of shelves) {
        // Cantilevered support arm + diagonal brace underneath
        timber.push(beam(x - 0.042, x + 0.042, y - thick, y, rz0, rz1 - 0.14, 1.2));
        const brace = beam(-0.024, 0.024, -0.22, 0.22, -0.024, 0.024, 1.3);
        brace.rotateX(-0.78).translate(x, y - thick - 0.14, rz1 - 0.29);
        timber.push(brace);
        brackets.push(beam(x - 0.054, x + 0.054, y - thick - 0.02, y + 0.01, rz1 - 0.15, rz1 - 0.12));
      }
    }
    // Longitudinal ledger rails so planks sit flush on the rack arms (matching HUNG)
    for (const y of shelves) {
      timber.push(
        beam(posts[0] - 0.05, posts.at(-1) + 0.05, y - thick, y, rz0 + 0.02, rz0 + 0.1, 0.8),
        beam(posts[0] - 0.05, posts.at(-1) + 0.05, y - thick, y, rz1 - 0.24, rz1 - 0.16, 0.8),
      );
    }
    merge(timber, oak, scene);
    merge(brackets, iron, scene);
  }

  // --- 3. Golden sawdust & wood-shavings mound in the southwest corner
  for (const [hx, hz, r] of HEAPS) {
    const ring = new THREE.RingGeometry(0.001, r + 0.12, LITE ? 36 : 64, LITE ? 12 : 22);
    ring.rotateX(-Math.PI / 2);
    for (let i = 0, p = ring.attributes.position, u = ring.attributes.uv; i < p.count; i++) {
      const x = Math.max(x0 + 0.01, Math.min(x1 - 0.01, p.getX(i) + hx));
      const z = Math.max(z0 + 0.01, Math.min(z1 - 0.01, p.getZ(i) + hz));
      const y = heapAt(x, z);
      const bump = y > 0 ? (noise(x * 9, 2, z * 9) - 0.5) * 0.035 : -0.03;
      p.setXYZ(i, x, Math.max(-0.02, y + bump), z);
      u.setXY(i, x * 1.1, z * 1.1);
    }
    ring.computeVertexNormals();
    const m = new THREE.Mesh(ring, shavings);
    m.receiveShadow = m.castShadow = true;
    scene.add(m);
  }

  // --- 4. Chalkboard cut-list mounted on the south-east wall (next to the door)
  {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 384;
    const g = c.getContext('2d');
    g.fillStyle = '#222b28'; g.fillRect(0, 0, 512, 384);
    g.strokeStyle = 'rgba(235,232,218,0.18)'; g.lineWidth = 2;
    g.strokeRect(18, 18, 476, 348);
    g.fillStyle = '#eee9d6'; g.font = 'bold 34px Georgia, serif';
    g.fillText('CUT LIST — OAK TABLE', 36, 68);
    g.strokeStyle = 'rgba(238,233,214,0.45)'; g.beginPath(); g.moveTo(36, 84); g.lineTo(474, 84); g.stroke();
    g.font = '24px monospace';
    const lines = ['4x LEGS     720 x 65 x 65', '2x APRONS  1360 x 110 x 28', '5x PLANKS  1400 x 220 x 40', '2x TENONS   60 mm MORTISE'];
    lines.forEach((t, i) => g.fillText(t, 40, 134 + i * 44));
    // Little dovetail joinery sketch in the bottom right
    g.strokeStyle = '#e7d7a6'; g.lineWidth = 3;
    g.strokeRect(320, 290, 145, 58);
    g.beginPath();
    g.moveTo(360, 290); g.lineTo(372, 348); g.moveTo(410, 290); g.lineTo(398, 348);
    g.stroke();
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const slate = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.66, 0.88), std({ map, roughness: 0.78 }, { porous: 0.25 }));
    slate.position.set(x1 - 0.015, 1.72, -1.05); slate.receiveShadow = true; scene.add(slate);
    // Timber frame around the chalkboard
    const fz0 = -1.49, fz1 = -0.61, fy0 = 1.39, fy1 = 2.05;
    merge([
      beam(x1 - 0.035, x1, fy0 - 0.035, fy0, fz0 - 0.035, fz1 + 0.035),
      beam(x1 - 0.035, x1, fy1, fy1 + 0.035, fz0 - 0.035, fz1 + 0.035),
      beam(x1 - 0.035, x1, fy0, fy1, fz0 - 0.035, fz0),
      beam(x1 - 0.035, x1, fy0, fy1, fz1, fz1 + 0.035),
    ], oak, scene);
  }

  // --- 5. Heavy braced timber workshop door (hinged on z1, swings into the room)
  const d = DOOR, c = 0.09, dw = d.z1 - d.z0, dh = d.y1 - d.y0;
  // Heavy timber jambs & lintel
  box(x1 - 0.03, x1, 0, d.y1 + c, d.z0 - c, d.z0, darkOak, 0.9);
  box(x1 - 0.03, x1, 0, d.y1 + c, d.z1, d.z1 + c, darkOak, 0.9);
  box(x1 - 0.03, x1, d.y1, d.y1 + c, d.z0 - c, d.z1 + c, darkOak, 0.9);

  const door = new THREE.Group();
  door.position.set(x1 - 0.005, d.y0, d.z1);
  scene.add(door);

  // Vertical planked leaf + stiles, rails, and classic Z-braces on the inside face
  box(0, 0.055, 0.004, dh - 0.004, -dw + 0.004, -0.004, oak, 0.8, door);
  const braces = [
    beam(-0.022, 0, 0.08, 0.22, -dw + 0.05, -0.05, 1.1),
    beam(-0.022, 0, dh / 2 - 0.07, dh / 2 + 0.07, -dw + 0.05, -0.05, 1.1),
    beam(-0.022, 0, dh - 0.22, dh - 0.08, -dw + 0.05, -0.05, 1.1),
  ];
  for (const yc of [dh * 0.28, dh * 0.72]) {
    const diag = beam(-0.02, 0, -0.58, 0.58, -0.055, 0.055, 1.1);
    diag.rotateX(0.92).translate(0, yc, -dw / 2);
    braces.push(diag);
  }
  merge(braces, darkOak, door);
  // Forged iron strap hinges and door handle
  const hardware = [
    beam(-0.03, 0, 0.28, 0.34, -0.62, -0.01),
    beam(-0.03, 0, dh - 0.34, dh - 0.28, -0.62, -0.01),
    beam(-0.035, 0, 0.92, 1.14, -dw + 0.14, -dw + 0.08),
    rod(0.011, [-0.075, 0.96, -dw + 0.11], [-0.075, 1.1, -dw + 0.11], 12),
    rod(0.009, [-0.075, 0.96, -dw + 0.11], [-0.025, 0.96, -dw + 0.11], 10),
    rod(0.009, [-0.075, 1.1, -dw + 0.11], [-0.025, 1.1, -dw + 0.11], 10),
  ];
  merge(hardware, iron, door);
  merge([new THREE.SphereGeometry(0.016, 12, 10).translate(-0.032, 0.88, -dw + 0.11)], brass, door);
  return door;
}
