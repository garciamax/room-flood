// Fixed workshop machinery and benches: joiner's workbench, tool wall, table saw, lathe, and tool chest.
import * as THREE from 'three';
import { lathe, merge, random } from '../../shapes.js';
import { carpenter } from '../../timber.js';
import { rod, upright } from '../../lean.js';
import { BENCH, LATHE, TABLESAW, TOOLCHEST } from './layout.js';

export function addMachines(scene, K, mats) {
  const { std, box } = K, { steel, brass, dark, red } = K.mats;
  const { oak, darkOak, pine, iron, enamel, benchTop } = mats;
  const { beam } = carpenter(random(33817));

  // --- 1. Main joiner's workbench under the sunlit north window
  {
    const [x0, x1, z0, z1, top] = BENCH, t = 0.085;
    // Heavy laminated oak butcher-block top, slightly overhanging the cabinet base.
    box(x0, x1, top - t, top, z0, z1, benchTop, 0.65);
    // Recessed tool-well strip along the back edge and dark bench-dog holes along the front.
    const dogs = [beam(x0 + 0.06, x1 - 0.06, top - 0.005, top + 0.002, z0 + 0.05, z0 + 0.14)];
    for (let x = x0 + 0.28; x <= x1 - 0.45; x += 0.34) dogs.push(beam(x - 0.014, x + 0.014, top - 0.002, top + 0.002, z1 - 0.14, z1 - 0.11));
    merge(dogs, dark, scene);

    // Solid cabinet body with corner stiles, framed drawer bank, and recessed kickplate.
    box(x0 + 0.02, x1 - 0.02, 0.05, top - t, z0 + 0.01, z1 - 0.03, darkOak, 0.7);
    const trim = [], pulls = [];
    for (const x of [x0 + 0.04, x0 + 1.12, x1 - 1.12, x1 - 0.04]) trim.push(beam(x - 0.04, x + 0.04, 0, top - t, z1 - 0.045, z1 - 0.01, 1.3));
    trim.push(beam(x0, x1, 0, 0.08, z1 - 0.05, z1 - 0.02, 1.3));
    // Nine drawers in 3 bays with raised fronts and brass cup pulls.
    const bays = [[x0 + 0.1, x0 + 1.06], [x0 + 1.18, x1 - 1.18], [x1 - 1.06, x1 - 0.1]];
    for (const [bx0, bx1] of bays) for (const [y0, y1] of [[0.11, 0.34], [0.37, 0.56], [0.59, 0.76]]) {
      trim.push(beam(bx0, bx1, y0, y1, z1 - 0.03, z1 - 0.008, 1.1));
      const mx = (bx0 + bx1) / 2, my = (y0 + y1) / 2;
      pulls.push(
        new THREE.BoxGeometry(0.11, 0.026, 0.018).translate(mx, my, z1 - 0.002),
        new THREE.CylinderGeometry(0.006, 0.006, 0.09, 10).rotateZ(Math.PI / 2).translate(mx, my, z1 + 0.012),
      );
    }
    merge(trim, oak, scene);
    merge(pulls, brass, scene);

    // Traditional wooden front face-vise jaw on the left end of the bench.
    const vx = x0 + 0.48;
    merge([beam(vx - 0.22, vx + 0.22, top - 0.19, top - 0.01, z1 + 0.01, z1 + 0.055, 1.3)], oak, scene);
    merge([
      rod(0.018, [vx, top - 0.11, z1], [vx, top - 0.11, z1 + 0.11], 16),
      rod(0.01, [vx - 0.14, top - 0.11, z1], [vx - 0.14, top - 0.11, z1 + 0.075], 12),
      rod(0.01, [vx + 0.14, top - 0.11, z1], [vx + 0.14, top - 0.11, z1 + 0.075], 12),
      rod(0.011, [vx - 0.15, top - 0.11, z1 + 0.095], [vx + 0.15, top - 0.11, z1 + 0.095], 12),
    ], iron, scene);
  }

  // --- 2. Wall-mounted pegboard tool rack on the north wall beside the window
  {
    const zW = -2.99;
    // Left panel: chisels, try-square, calipers; Right panel: hanging bar clamps & T-square.
    const panels = [[-3.75, -2.18, 1.35, 2.38], [2.18, 3.65, 1.35, 2.38]];
    const frames = [], boards = [], blades = [], handles = [];
    for (const [a, b, y0, y1] of panels) {
      boards.push(beam(a + 0.03, b - 0.03, y0 + 0.03, y1 - 0.03, zW, zW + 0.022, 0.8));
      frames.push(
        beam(a, b, y0, y0 + 0.04, zW, zW + 0.038), beam(a, b, y1 - 0.04, y1, zW, zW + 0.038),
        beam(a, a + 0.04, y0, y1, zW, zW + 0.038), beam(b - 0.04, b, y0, y1, zW, zW + 0.038),
      );
    }
    // Chisels on left rack
    for (let i = 0; i < 6; i++) {
      const x = -3.45 + i * 0.12, w = 0.008 + i * 0.003;
      handles.push(new THREE.CylinderGeometry(0.014, 0.011, 0.13, 12).translate(x, 2.08, zW + 0.04));
      blades.push(new THREE.BoxGeometry(w * 2, 0.16, 0.005).translate(x, 1.94, zW + 0.036));
    }
    // Carpenter's framing square on left rack
    blades.push(
      new THREE.BoxGeometry(0.42, 0.045, 0.005).translate(-2.55, 2.12, zW + 0.036),
      new THREE.BoxGeometry(0.05, 0.52, 0.005).translate(-2.36, 1.88, zW + 0.036),
    );
    // Hanging F-clamps & wooden T-square on right rack (above lathe)
    for (let i = 0; i < 4; i++) {
      const x = 2.45 + i * 0.22;
      blades.push(
        new THREE.BoxGeometry(0.018, 0.48, 0.008).translate(x, 1.85, zW + 0.038),
        new THREE.BoxGeometry(0.11, 0.022, 0.022).translate(x + 0.045, 2.08, zW + 0.042),
        new THREE.BoxGeometry(0.11, 0.022, 0.022).translate(x + 0.045, 1.72, zW + 0.042),
      );
      handles.push(new THREE.CylinderGeometry(0.013, 0.013, 0.11, 10).translate(x + 0.085, 1.64, zW + 0.042));
    }
    handles.push(
      beam(3.25, 3.55, 2.15, 2.2, zW + 0.03, zW + 0.05),
      beam(3.38, 3.42, 1.52, 2.15, zW + 0.032, zW + 0.048),
    );
    merge(boards, pine, scene);
    merge(frames, darkOak, scene);
    merge(blades, steel, scene);
    merge(handles, oak, scene);
  }

  // --- 3. Cast-iron Cabinet Table Saw (west side)
  {
    const [x0, x1, z0, z1, top] = TABLESAW, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const yellow = std({ color: 0xd9a11e, roughness: 0.42 }, { porous: 0.05 });
    const green = std({ color: 0x3b634f, roughness: 0.42, metalness: 0.25 }, { porous: 0.05 });
    const castTop = std({ color: 0x7c8488, roughness: 0.34, metalness: 0.8 }, { porous: 0.05 });

    // Enamel cabinet pedestal (inset under the cast-iron extension wings)
    box(x0 + 0.16, x1 - 0.16, 0, top - 0.07, z0 + 0.14, z1 - 0.14, green);
    // Brushed cast-iron precision table top + extension wings
    box(x0, x1, top - 0.07, top, z0, z1, castTop);
    // Miter T-slots and yellow throat insert plate
    merge([
      beam(x0 + 0.02, x1 - 0.02, top - 0.004, top + 0.002, cz - 0.24, cz - 0.215),
      beam(x0 + 0.02, x1 - 0.02, top - 0.004, top + 0.002, cz + 0.215, cz + 0.24),
    ], dark, scene);
    box(cx - 0.22, cx + 0.22, top - 0.002, top + 0.004, cz - 0.05, cz + 0.05, yellow);

    // Circular steel saw blade rising through the throat + brass riving knife
    const blade = new THREE.CylinderGeometry(0.14, 0.14, 0.006, 36).rotateX(Math.PI / 2).translate(cx, top - 0.02, cz);
    const fenceRail = [
      beam(x0 - 0.02, x1 + 0.02, top - 0.06, top - 0.015, z0 - 0.03, z0),
      beam(x0 - 0.02, x1 + 0.02, top - 0.06, top - 0.015, z1, z1 + 0.03),
      // Rip fence locked across the table
      beam(x0 + 0.02, x1 - 0.02, top, top + 0.085, cz - 0.36, cz - 0.3),
      // Blade elevation handwheel on the east face of the cabinet
      new THREE.TorusGeometry(0.085, 0.011, 10, 28).rotateY(Math.PI / 2).translate(x1 - 0.12, 0.56, cz),
      rod(0.008, [x1 - 0.12, 0.56, cz - 0.08], [x1 - 0.12, 0.56, cz + 0.08], 10),
      rod(0.012, [x1 - 0.16, 0.56, cz], [x1 - 0.11, 0.56, cz], 12),
    ];
    merge([blade, ...fenceRail], steel, scene);
    merge([new THREE.BoxGeometry(0.04, 0.08, 0.005).translate(cx - 0.14, top + 0.04, cz)], brass, scene);
    // Start/stop switch box on the east side facing the room
    box(x1 - 0.16, x1 - 0.07, 0.62, 0.78, z0 + 0.24, z0 + 0.36, dark);
    merge([new THREE.CylinderGeometry(0.016, 0.016, 0.02, 14).rotateZ(Math.PI / 2).translate(x1 - 0.065, 0.67, z0 + 0.3)], red, scene);
  }

  // --- 4. Wood-Turning Lathe (northeast corner)
  {
    const [x0, x1, z0, z1, top] = LATHE, cz = (z0 + z1) / 2;
    const latheGreen = std({ color: 0x3b584a, roughness: 0.42, metalness: 0.3 }, { porous: 0.05 });

    // Heavy timber bench stand with lower shelf
    box(x0, x1, 0.76, 0.84, z0, z1, benchTop, 0.7);
    const stand = [beam(x0 + 0.08, x1 - 0.08, 0.2, 0.26, z0 + 0.08, z1 - 0.08, 1.2)];
    for (const sx of [x0 + 0.07, x1 - 0.07]) for (const sz of [z0 + 0.07, z1 - 0.07]) {
      stand.push(beam(sx - 0.05, sx + 0.05, 0, 0.76, sz - 0.05, sz + 0.05, 1.3));
    }
    merge(stand, oak, scene);

    // Cast-iron twin bed ways + headstock (left) + tailstock (right)
    const cast = [
      beam(x0 + 0.08, x1 - 0.08, 0.84, top, cz - 0.09, cz - 0.025),
      beam(x0 + 0.08, x1 - 0.08, 0.84, top, cz + 0.025, cz + 0.09),
      beam(x0 + 0.08, x0 + 0.38, top, top + 0.26, cz - 0.13, cz + 0.13),         // headstock
      beam(x1 - 0.32, x1 - 0.08, top, top + 0.21, cz - 0.1, cz + 0.1),          // tailstock
      beam(x0 + 0.62, x0 + 0.88, top, top + 0.08, cz - 0.06, cz + 0.14),        // banjo
    ];
    merge(cast, latheGreen, scene);

    // Chrome spindle, tool rest, and tailstock handwheel
    const sy = top + 0.16;
    merge([
      rod(0.018, [x0 + 0.36, sy, cz], [x0 + 0.45, sy, cz], 16),
      rod(0.015, [x1 - 0.42, sy, cz], [x1 - 0.04, sy, cz], 16),
      new THREE.TorusGeometry(0.07, 0.01, 10, 24).rotateY(Math.PI / 2).translate(x1 - 0.03, sy, cz),
      rod(0.007, [x1 - 0.03, sy - 0.065, cz], [x1 - 0.03, sy + 0.065, cz], 10),
      beam(x0 + 0.52, x0 + 1.02, sy - 0.035, sy - 0.01, cz + 0.09, cz + 0.115), // tool rest bar
      upright(0.012, 0.09, x0 + 0.75, top + 0.08, cz + 0.1, 12),
    ], steel, scene);

    // Turned pine table leg spinning between the lathe centers!
    const profile = [
      [0.001, 0], [0.032, 0], [0.032, 0.09], [0.018, 0.14], [0.042, 0.22],
      [0.022, 0.3], [0.036, 0.38], [0.025, 0.46], [0.038, 0.56], [0.02, 0.62],
      [0.03, 0.66], [0.03, 0.72], [0.001, 0.72],
    ];
    const work = lathe(profile, 28).rotateZ(-Math.PI / 2).translate(x0 + 0.44, sy, cz);
    merge([work], pine, scene);
  }

  // --- 5. Red-enamel Workshop Tool Cabinet (east wall)
  {
    const [x0, x1, z0, z1, top] = TOOLCHEST;
    box(x0 + 0.02, x1, 0.08, top - 0.02, z0 + 0.01, z1 - 0.01, enamel);
    box(x0 + 0.01, x1, top - 0.02, top, z0, z1, dark);                          // rubber mat on top
    // Recessed casters underneath + drawer strips & chrome pulls facing -x
    const pulls = [], drawers = [];
    for (const y of [0.16, 0.34, 0.5, 0.64, 0.76, 0.88]) {
      drawers.push(beam(x0, x0 + 0.022, y - 0.055, y + 0.055, z0 + 0.05, z1 - 0.05));
      pulls.push(beam(x0 - 0.012, x0 + 0.005, y + 0.02, y + 0.042, z0 + 0.09, z1 - 0.09));
    }
    merge(drawers, enamel, scene);
    merge(pulls, steel, scene);
    for (const sz of [z0 + 0.09, z1 - 0.09]) for (const sx of [x0 + 0.1, x1 - 0.1]) {
      merge([new THREE.CylinderGeometry(0.04, 0.04, 0.03, 16).rotateX(Math.PI / 2).translate(sx, 0.04, sz)], dark, scene);
    }
  }
}
