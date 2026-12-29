// A die-cast British express steam locomotive and tender (4-6-2 Pacific) in blue livery, 66 cm long.
// Built in metres of the real locomotive (1:32 scale): +x is forward, y up from the railhead, z to its right.
import * as THREE from 'three';
import { merge, plain, random, tinted } from '../shapes.js';
import { across, along, bead, block, cut, parts, picture, rod, upright, write } from '../toys.js';

const S = 32;
const MID = [0.08, 2.015, 0];
const SIDES = [-1, 1];
const span = (s, a, b) => (s > 0 ? [a, b] : [-b, -a]);

export default {
  mass: 2.8, rel: 2.2, low: 0.55, make,
  parts: parts(MID,
    [-1.8, 10.45, 0, 1.9, -1.3, 1.3],
    [0.0, 9.2, 1.9, 3.85, -1.1, 1.1],
    [-1.8, 0.0, 1.9, 3.96, -1.3, 1.3],
    [-10.25, -2.2, 0, 1.56, -1.24, 1.24],
    [-9.9, -2.2, 1.56, 3.55, -1.24, 1.24],
    [-2.2, -1.8, 0.5, 3.2, -0.75, 0.75],
  ).map((r) => r.map((v) => v / S)),
};

const box = (x0, x1, y0, y1, z0, z1) =>
  new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0)
    .translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);

// One open-spoked locomotive or tender wheel on side s (±1). Flange bottom sits at y = 0.
function wheel(steel, iron, r, x, s, spokes, { drive = false } = {}) {
  const z = s * 0.74, tread = r * 0.94, rimOut = r * 0.85, rimIn = r * 0.75, hub = r * 0.21;
  const seg = drive ? 26 : 18;
  // Steel tyre ring (hollow outside, solid tyre thickness) and inner flange ring
  const ring = (rO, rI, w, zc) => {
    const sh = new THREE.Shape().absarc(0, 0, rO, 0, Math.PI * 2, false);
    sh.holes.push(new THREE.Path().absarc(0, 0, rI, 0, Math.PI * 2, true));
    return new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false, curveSegments: seg })
      .translate(x, r, zc - w / 2);
  };
  steel.push(
    ring(tread, rimOut, 0.135, z),
    ring(r, rimOut, 0.032, s * 0.675),
  );
  // Dark iron inner rim, central hub, and open radial spokes
  iron.push(
    ring(rimOut + 0.005, rimIn, 0.12, z),
    across(hub, 0.16, x, r, z + s * 0.015, 12),
  );
  const spokeW = drive ? 0.034 : 0.028, spokeLen = rimIn - hub * 0.65;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    iron.push(new THREE.BoxGeometry(spokeLen, spokeW, 0.055)
      .translate(hub * 0.65 + spokeLen / 2, 0, 0)
      .rotateZ(a)
      .translate(x, r, z + s * 0.015));
  }
  if (drive) {
    // Crescent counterbalance weight opposite the crankpin + crank boss & steel crankpin
    const crescent = new THREE.Shape();
    crescent.absarc(0, 0, rimIn + 0.015, 0.34 * Math.PI, 0.66 * Math.PI, false);
    crescent.absarc(0, 0, rimIn * 0.58, 0.66 * Math.PI, 0.34 * Math.PI, true);
    crescent.closePath();
    iron.push(new THREE.ExtrudeGeometry(crescent, { depth: 0.065, bevelEnabled: false, curveSegments: 12 })
      .translate(x, r, z - 0.0325));
    iron.push(across(0.14, 0.1, x, r - 0.34, z + s * 0.055, 12));
    steel.push(across(0.066, 0.17, x, r - 0.34, z + s * 0.135, 10));
  }
}

// Running plate, curved S-drop valance, bold curved splashers, front buffer beam, lamps & vacuum pipe.
function runningPlate(blue, cream, red, black, steel, white, glass) {
  // Deep crimson front buffer beam + corner angle plates
  red.push(block(10.08, 10.26, 0.64, 1.32, -1.32, 1.32, 0.015));
  // Front low running plate + curved S-drop rising to high running plate
  const plateTop = [
    [10.12, 1.32], [8.98, 1.32], [8.76, 1.44], [8.54, 1.68], [8.34, 1.84], [8.16, 1.9],
    [-1.76, 1.9], [-1.76, 1.82], [8.12, 1.82], [8.3, 1.76], [8.5, 1.58], [8.72, 1.34],
    [8.96, 1.24], [10.12, 1.24],
  ];
  black.push(cut(plateTop, -1.27, 1.27, 0.008));

  // Blue outer valance skirt with delicate hairline cream pinstripe
  const valance = [
    [10.12, 1.34], [8.98, 1.34], [8.76, 1.46], [8.54, 1.7], [8.34, 1.86], [8.16, 1.92],
    [-1.76, 1.92], [-1.76, 1.74], [8.12, 1.74], [8.32, 1.66], [8.54, 1.42], [8.78, 1.18],
    [9.02, 1.12], [10.12, 1.12],
  ];
  const stripe = [
    [10.12, 1.335], [8.98, 1.335], [8.76, 1.455], [8.54, 1.695], [8.34, 1.855], [8.16, 1.915],
    [-1.76, 1.915], [-1.76, 1.895], [8.16, 1.895], [8.34, 1.835], [8.54, 1.675], [8.76, 1.435],
    [8.98, 1.315], [10.12, 1.315],
  ];
  for (const s of SIDES) {
    blue.push(cut(valance, ...span(s, 1.26, 1.32), 0.005));
    cream.push(cut(stripe, ...span(s, 1.31, 1.328), 0.002));
  }

  // Three prominent curved wheel splashers over the big driving wheels (x = 5.1, 3.0, 0.9)
  for (const cx of [5.1, 3.0, 0.9]) {
    const rOut = 1.25, yBase = 1.88, spanA = Math.acos((yBase - 1.0) / rOut);
    const outer = new THREE.Shape();
    outer.absarc(cx, 1.0, rOut, Math.PI / 2 - spanA, Math.PI / 2 + spanA, false);
    outer.closePath();
    const trim = new THREE.Shape();
    trim.absarc(cx, 1.0, rOut + 0.014, Math.PI / 2 - spanA, Math.PI / 2 + spanA, false);
    trim.absarc(cx, 1.0, rOut - 0.012, Math.PI / 2 + spanA, Math.PI / 2 - spanA, true);
    trim.closePath();
    for (const s of SIDES) {
      blue.push(new THREE.ExtrudeGeometry(outer, { depth: 0.38, bevelEnabled: false, curveSegments: 20 })
        .translate(0, 0, s > 0 ? 0.88 : -1.26));
      cream.push(new THREE.ExtrudeGeometry(trim, { depth: 0.018, bevelEnabled: false, curveSegments: 20 })
        .translate(0, 0, s > 0 ? 1.248 : -1.266));
    }
  }

  // Front buffers (red housings, bright silver heads), guard irons, white headlamps
  for (const s of SIDES) {
    red.push(
      along(0.15, 0.16, 10.34, 1.02, s * 0.88, 16, 0.18),
      along(0.11, 0.14, 10.48, 1.02, s * 0.88, 14),
    );
    steel.push(
      along(0.08, 0.08, 10.56, 1.02, s * 0.88, 14),
      along(0.22, 0.07, 10.625, 1.02, s * 0.88, 20, 0.2),
      box(10.02, 10.1, 0.12, 0.68, ...span(s, 0.7, 0.78)),
    );
    // White British railway headlamps sitting on front running plate
    white.push(
      block(9.62, 9.86, 1.34, 1.62, ...span(s, 0.8, 1.04), 0.015),
      upright(0.085, 0.09, 9.74, 1.66, s * 0.92, 12, 0.055),
      new THREE.TorusGeometry(0.055, 0.012, 6, 12).rotateY(Math.PI / 2).translate(9.74, 1.72, s * 0.92),
    );
    glass.push(along(0.072, 0.03, 9.865, 1.48, s * 0.92, 14));
    steel.push(new THREE.TorusGeometry(0.075, 0.012, 6, 14).rotateY(Math.PI / 2).translate(9.87, 1.48, s * 0.92));
  }
  // Front screw coupling & hook
  steel.push(
    box(10.24, 10.44, 0.96, 1.08, -0.05, 0.05),
    rod(0.024, [10.4, 0.96, 0], [10.36, 0.64, 0], 8),
    new THREE.TorusGeometry(0.09, 0.022, 6, 12).rotateY(Math.PI / 2).translate(10.37, 0.56, 0),
  );
  // Prominent black vacuum brake standpipe & arched flexible hose on front left (-z)
  black.push(
    upright(0.048, 0.86, 9.98, 1.74, -0.46, 10),
    upright(0.075, 0.1, 9.98, 1.36, -0.46, 10),
  );
  red.push(rod(0.034, [10.32, 0.66, -0.22], [10.32, 1.2, -0.22], 8));
  const hosePts = [
    [9.98, 2.16, -0.46], [9.95, 2.3, -0.6], [9.88, 2.12, -0.78], [9.84, 1.68, -0.82], [9.88, 1.36, -0.74],
  ].map((p) => new THREE.Vector3(...p));
  black.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hosePts), 14, 0.04, 8, false));
  const lowHose = [
    [10.32, 0.68, -0.22], [10.38, 0.42, -0.5], [10.34, 0.56, -0.74], [10.28, 0.96, -0.74],
  ].map((p) => new THREE.Vector3(...p));
  black.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lowHose), 12, 0.03, 8, false));
}

// Black smokebox, German smoke deflectors, double Kylchap chimney, blue tapered boiler, dome & firebox.
function boilerAndSmokebox(blue, cream, black, steel, brass) {
  // Smokebox barrel & saddle
  black.push(
    along(0.93, 2.74, 7.7, 2.86, 0, 28),
    box(6.5, 8.85, 1.32, 2.48, -0.82, 0.82),
    // Dished smokebox door & outer locking ring
    along(0.84, 0.12, 9.1, 2.86, 0, 28, 0.92),
    bead(0.82, 9.1, 2.86, 0, [0.22, 1, 1], 20),
    new THREE.TorusGeometry(0.86, 0.035, 6, 28).rotateY(Math.PI / 2).translate(9.08, 2.86, 0),
  );
  // Smokebox door dart handles, hinge straps, front handrail
  steel.push(
    along(0.055, 0.14, 9.28, 2.86, 0, 10),
    rod(0.022, [9.32, 2.86, 0], [9.32, 2.54, 0.16], 6),
    rod(0.022, [9.32, 2.86, 0], [9.32, 3.04, -0.26], 6),
    box(9.06, 9.18, 3.12, 3.17, -0.88, -0.18),
    box(9.06, 9.18, 2.55, 2.6, -0.88, -0.18),
    new THREE.TorusGeometry(0.76, 0.016, 6, 24, Math.PI * 1.15).rotateZ(-0.22).rotateY(Math.PI / 2).translate(9.18, 2.86, 0),
  );

  // Sleek double Kylchap chimney
  const chim = new THREE.Shape();
  chim.absarc(8.26, 0, 0.25, -Math.PI / 2, Math.PI / 2, false);
  chim.absarc(7.82, 0, 0.25, Math.PI / 2, Math.PI * 1.5, false);
  chim.closePath();
  black.push(
    new THREE.ExtrudeGeometry(chim, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2, curveSegments: 14 })
      .rotateX(-Math.PI / 2).translate(0, 3.56, 0),
  );
  const rim = new THREE.Shape();
  rim.absarc(8.26, 0, 0.31, -Math.PI / 2, Math.PI / 2, false);
  rim.absarc(7.82, 0, 0.31, Math.PI / 2, Math.PI * 1.5, false);
  rim.closePath();
  black.push(
    new THREE.ExtrudeGeometry(rim, { depth: 0.055, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 2, curveSegments: 14 })
      .rotateX(-Math.PI / 2).translate(0, 3.96, 0),
  );

  // Iconic German (Witte) smoke deflectors flanking the smokebox (pulled cleanly behind door rim)
  const defShape = [
    [6.58, 2.3], [8.88, 2.3], [9.02, 2.48], [9.02, 3.36], [8.76, 3.6], [6.76, 3.6], [6.58, 3.44],
  ];
  for (const s of SIDES) {
    const def = cut(defShape, -0.022, 0.022, 0.006);
    const p = def.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const lean = y > 3.12 ? (y - 3.12) * 0.25 : 0;
      p.setZ(i, p.getZ(i) + s * (1.18 - lean));
    }
    def.computeVertexNormals();
    black.push(def);
    for (const [x, y] of [[6.95, 2.58], [8.65, 2.58], [7.0, 3.32], [8.62, 3.32]]) {
      black.push(rod(0.024, [x, y, s * 0.85], [x, y, s * 1.14], 6));
    }
  }

  // Tapered BLUE boiler barrel (front r=0.93 at x=6.35 to rear r=0.99 at x=2.2)
  blue.push(along(0.93, 4.18, 4.27, 2.86, 0, 32, 0.99));
  // Subtle dark boiler bands with ultra-fine hairline trim
  for (const x of [5.55, 4.65, 3.75, 2.85, 2.2]) {
    const r = 0.93 + ((6.35 - x) / 4.15) * 0.06;
    black.push(along(r + 0.011, 0.045, x, 2.86, 0, 28));
    cream.push(along(r + 0.008, 0.066, x, 2.86, 0, 28));
  }
  // Streamlined blue steam dome on top of boiler
  blue.push(
    bead(0.4, 4.65, 3.75, 0, [1.52, 0.58, 0.8], 20),
    upright(0.35, 0.2, 4.65, 3.68, 0, 18, 0.29),
  );
  // Twin brass Ross pop safety valves & chime whistle
  for (const x of [1.92, 1.62]) {
    brass.push(
      upright(0.075, 0.2, x, 3.86, 0, 12, 0.068),
      upright(0.088, 0.036, x, 3.96, 0, 12),
    );
  }
  brass.push(along(0.04, 0.24, 0.95, 3.9, 0, 10));

  // Flared blue firebox blending cleanly down to running plate
  const fb = new THREE.Shape();
  fb.moveTo(-1.08, 1.88);
  fb.lineTo(1.08, 1.88);
  fb.lineTo(1.04, 2.75);
  fb.absarc(0, 2.86, 0.995, 0, Math.PI, false);
  fb.lineTo(-1.04, 2.75);
  fb.closePath();
  blue.push(new THREE.ExtrudeGeometry(fb, { depth: 2.35, bevelEnabled: false, curveSegments: 24 })
    .rotateY(Math.PI / 2).translate(-0.1, 0, 0));

  // Boiler handrails, stanchions, copper/brass external steam pipe & center splasher brass nameplate
  for (const s of SIDES) {
    steel.push(rod(0.017, [0.05, 3.16, s * 1.07], [8.8, 3.16, s * 1.04], 6));
    for (const x of [0.8, 2.2, 3.6, 5.0, 6.4, 7.6, 8.7]) {
      steel.push(rod(0.014, [x, 3.16, s * 0.9], [x, 3.16, s * 1.07], 6));
    }
    brass.push(
      rod(0.024, [0.05, 2.42, s * 1.04], [6.35, 2.42, s * 0.98], 6),
      box(2.44, 3.56, 2.12, 2.23, ...span(s, 1.255, 1.28)),
    );
  }
}

// Iconic LNER V-front blue cab with twin side windows, gold accents, and arched black roof.
function cab(blue, cream, black, steel, brass, glass) {
  // Solid dark cab core (firebox backhead & floor inside) so there are zero holes
  black.push(
    box(-1.55, 0.02, 1.9, 3.58, -1.18, 1.18),
    box(-1.74, -1.5, 1.9, 2.75, -1.02, 1.02),
  );
  for (const s of SIDES) {
    const yaw = s * 0.2;
    blue.push(box(-0.1, 0.1, 1.9, 3.6, -0.66, 0.66).rotateY(yaw).translate(-0.04, 0, s * 0.64));
    glass.push(box(0.0, 0.06, 2.98, 3.42, -0.18, 0.18).rotateY(yaw).translate(0.02, 0, s * 0.86));
    brass.push(box(0.0, 0.07, 2.95, 2.99, -0.2, 0.2).rotateY(yaw).translate(0.02, 0, s * 0.86));

    // Blue cab side walls
    blue.push(block(-1.74, -0.12, 1.9, 3.62, ...span(s, 1.18, 1.28), 0.012));
    // Hairline side panel lining
    cream.push(
      box(-1.68, -0.18, 2.02, 2.042, ...span(s, 1.272, 1.286)),
      box(-1.68, -0.18, 2.7, 2.722, ...span(s, 1.272, 1.286)),
    );
    // Two dark recessed cab side windows with slim sills
    for (const [x0, x1] of [[-0.84, -0.28], [-1.52, -0.96]]) {
      glass.push(box(x0, x1, 2.86, 3.42, ...span(s, 1.26, 1.295)));
      black.push(box(x0 - 0.03, x1 + 0.03, 2.82, 2.865, ...span(s, 1.265, 1.305)));
    }
    // Warm gold/brass vertical cabside builder's plate & grab handrails + steps
    brass.push(box(-0.34, -0.24, 2.1, 2.62, ...span(s, 1.272, 1.292)));
    steel.push(
      rod(0.017, [-1.72, 1.98, s * 1.3], [-1.72, 3.42, s * 1.3], 6),
      box(-1.72, -1.36, 0.72, 0.78, ...span(s, 1.12, 1.3)),
      box(-1.72, -1.36, 1.18, 1.24, ...span(s, 1.12, 1.3)),
      box(-1.72, -1.66, 0.72, 1.88, ...span(s, 1.16, 1.22)),
      box(-1.42, -1.36, 0.72, 1.88, ...span(s, 1.16, 1.22)),
    );
  }

  // Arched black cab roof + ventilator hatch
  const n = 14, W = 1.32, y0 = 3.58, rise = 0.36;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = -1 + (2 * i) / n;
    pts.push([a * W, y0 + rise * (1 - a * a) + 0.045]);
  }
  for (let i = n; i >= 0; i--) {
    const a = -1 + (2 * i) / n;
    pts.push([a * W, y0 + rise * (1 - a * a) - 0.03]);
  }
  black.push(
    cut(pts, -1.94, 0.14, 0.008).rotateY(Math.PI / 2),
    block(-1.05, -0.35, 3.92, 4.02, -0.44, 0.44, 0.015),
  );
}

// 4-6-2 Pacific open-spoked wheels, frames, tucked outside cylinders, and Walschaerts valve gear.
function chassisAndMotion(black, steel, iron) {
  // Main chassis plate frames & ashpan
  iron.push(
    box(-1.78, 10.08, 0.56, 1.84, -0.64, 0.64),
    box(-1.7, 0.1, 0.36, 1.0, -0.54, 0.54),
  );

  // Leading 4-wheel bogie (x = 9.05, 7.25, r = 0.48)
  for (const x of [9.05, 7.25]) {
    iron.push(across(0.08, 1.48, x, 0.48, 0, 10));
    for (const s of SIDES) wheel(steel, iron, 0.48, x, s, 10);
  }
  // Bogie side frames & outside cylinders (tucked flush within ±1.30 loading gauge)
  for (const s of SIDES) {
    iron.push(box(6.8, 9.5, 0.42, 0.62, ...span(s, 0.84, 0.92)));
    black.push(
      along(0.38, 1.72, 7.62, 1.02, s * 0.92, 18),
      block(6.76, 8.48, 0.64, 1.52, ...span(s, 0.66, 1.28), 0.045),
      along(0.22, 1.62, 7.62, 1.44, s * 0.94, 14),
    );
    steel.push(
      along(0.31, 0.08, 8.5, 1.02, s * 0.92, 16),
      along(0.18, 0.08, 8.45, 1.44, s * 0.94, 12),
    );
  }

  // Six huge coupled driving wheels (x = 5.1, 3.0, 0.9, r = 1.0)
  for (const x of [5.1, 3.0, 0.9]) {
    iron.push(across(0.11, 1.48, x, 1.0, 0, 12));
    for (const s of SIDES) wheel(steel, iron, 1.0, x, s, 16, { drive: true });
  }

  // Trailing Cartazzi axle (x = -1.1, r = 0.56) + outside Cartazzi frame & spring
  iron.push(across(0.09, 1.48, -1.1, 0.56, 0, 10));
  for (const s of SIDES) {
    wheel(steel, iron, 0.56, -1.1, s, 10);
    iron.push(
      box(-1.58, -0.62, 0.56, 1.12, ...span(s, 0.92, 1.08)),
      box(-1.26, -0.94, 0.44, 0.84, ...span(s, 1.04, 1.16)),
    );
  }

  // Walschaerts valve gear, coupling rods, connecting rods, slidebars & crosshead (both sides)
  for (const s of SIDES) {
    const zC = s * 0.94, zM = s * 1.04, zV = s * 1.11;
    // Coupling rod joining all 3 driving crankpins
    steel.push(box(0.84, 5.16, 0.61, 0.71, zC - 0.03, zC + 0.03));
    for (const x of [5.1, 3.0, 0.9]) steel.push(across(0.11, 0.09, x, 0.66, zC, 10));
    // Slidebars, motion bracket & crosshead
    steel.push(
      box(5.6, 6.82, 1.12, 1.18, zM - 0.03, zM + 0.03),
      box(5.6, 6.82, 0.84, 0.9, zM - 0.03, zM + 0.03),
      box(5.96, 6.28, 0.8, 1.22, zM - 0.06, zM + 0.06),
      rod(0.046, [6.8, 1.01, zM], [6.12, 1.01, zM], 8),
      rod(0.046, [6.12, 1.01, zM], [3.0, 0.66, zM], 8),
    );
    iron.push(box(5.52, 5.76, 0.78, 1.84, ...span(s, 0.76, 1.12)));
    // Valve gear: eccentric crank, eccentric rod, expansion link, radius rod, combination lever
    steel.push(
      rod(0.026, [3.0, 0.66, zV], [2.78, 0.94, zV], 6),
      rod(0.022, [2.78, 0.94, zV], [5.64, 1.14, zV], 6),
      box(5.58, 5.72, 1.08, 1.56, zV - 0.024, zV + 0.024),
      rod(0.022, [5.64, 1.44, zV], [6.68, 1.44, zV], 6),
      rod(0.022, [6.68, 1.5, zV], [6.68, 0.8, zV], 6),
      rod(0.02, [6.68, 0.8, zV], [6.12, 0.8, zV], 6),
    );
  }
}

// 8-wheel LNER corridor tender in blue livery with flared top coping, heaped coal, and rear buffers.
function tender(blue, cream, red, black, steel, iron, coal) {
  // Cab-to-tender drawbar, footplate & corridor gangway bellows
  iron.push(box(-2.3, -1.72, 0.72, 1.54, -0.54, 0.54));
  black.push(
    box(-2.32, -1.72, 1.86, 3.24, -0.52, 0.52),
    box(-2.34, -1.72, 1.52, 1.88, -1.04, 1.04),
  );

  // Tender footplate & valance
  black.push(box(-10.02, -2.24, 1.46, 1.58, -1.28, 1.28));
  for (const s of SIDES) {
    blue.push(box(-10.02, -2.24, 1.38, 1.58, ...span(s, 1.24, 1.31)));
    cream.push(box(-10.02, -2.24, 1.54, 1.56, ...span(s, 1.3, 1.318)));
  }

  // Main blue tender tank body with signature inward-curved coping rave along top edges
  const body = new THREE.Shape();
  body.moveTo(-1.24, 1.58);
  body.lineTo(1.24, 1.58);
  body.lineTo(1.24, 3.26);
  body.quadraticCurveTo(1.22, 3.44, 1.06, 3.5);
  body.lineTo(0.92, 3.5);
  body.lineTo(0.92, 3.3);
  body.lineTo(-0.92, 3.3);
  body.lineTo(-0.92, 3.5);
  body.lineTo(-1.06, 3.5);
  body.quadraticCurveTo(-1.22, 3.44, -1.24, 3.26);
  body.closePath();
  blue.push(new THREE.ExtrudeGeometry(body, { depth: 7.64, bevelEnabled: false, curveSegments: 10 })
    .rotateY(Math.PI / 2).translate(-9.92, 0, 0));

  // Front coal bulkhead (blue) and rear deck & water filler hatch
  blue.push(
    box(-2.46, -2.28, 1.58, 3.46, -1.22, 1.22),
    box(-9.92, -9.74, 1.58, 3.42, -1.22, 1.22),
  );
  black.push(
    box(-9.78, -7.5, 3.26, 3.38, -0.96, 0.96),
    upright(0.28, 0.22, -8.85, 3.46, 0, 14, 0.26),
    box(-8.2, -7.6, 3.34, 3.54, -0.78, -0.28),
    box(-8.2, -7.6, 3.34, 3.54, 0.28, 0.78),
  );

  // Subtle hairline side panel lining, handrails, and front tender steps
  for (const s of SIDES) {
    cream.push(
      box(-9.68, -2.52, 1.72, 1.742, ...span(s, 1.236, 1.25)),
      box(-9.68, -2.52, 3.138, 3.16, ...span(s, 1.236, 1.25)),
      box(-9.68, -9.658, 1.72, 3.16, ...span(s, 1.236, 1.25)),
      box(-2.542, -2.52, 1.72, 3.16, ...span(s, 1.236, 1.25)),
    );
    steel.push(
      rod(0.017, [-2.34, 1.88, s * 1.28], [-2.34, 3.26, s * 1.28], 6),
      rod(0.017, [-9.92, 1.7, s * 1.18], [-9.92, 3.26, s * 1.18], 6),
      box(-2.62, -2.28, 0.74, 0.8, ...span(s, 1.12, 1.3)),
      box(-2.62, -2.28, 1.14, 1.2, ...span(s, 1.12, 1.3)),
    );
  }
  // Rear tender corridor door bulge & ladder
  blue.push(block(-10.02, -9.9, 1.72, 3.24, -0.48, 0.48, 0.02));
  for (const z of [-0.72, -0.96]) steel.push(rod(0.017, [-9.98, 1.56, z], [-9.98, 3.36, z], 6));
  for (let y = 1.8; y <= 3.25; y += 0.34) steel.push(rod(0.013, [-9.98, y, -0.96], [-9.98, y, -0.72], 6));

  // Heaped matte black coal load in the tender bunker
  const rnd = random(60103);
  coal.push(box(-7.52, -2.46, 3.22, 3.44, -0.94, 0.94));
  for (let i = 0; i < 42; i++) {
    const x = rnd(-7.3, -2.7), z = rnd(-0.8, 0.8);
    const dome = Math.max(0, 1 - ((x + 4.9) / 2.6) ** 2 - (z / 0.95) ** 2);
    const y = 3.38 + dome * 0.34 + rnd(0, 0.08);
    const r = rnd(0.14, 0.28);
    coal.push(new THREE.DodecahedronGeometry(r, 0).scale(1.15, 0.72, 1).rotateY(rnd(0, 6)).translate(x, y, z));
  }

  // Rear red buffer beam, rear buffers & coupling hook
  red.push(block(-10.1, -9.92, 0.64, 1.38, -1.32, 1.32, 0.015));
  for (const s of SIDES) {
    red.push(
      along(0.18, 0.16, -10.18, 1.02, s * 0.88, 16, 0.15),
      along(0.11, 0.14, -10.32, 1.02, s * 0.88, 14),
    );
    steel.push(
      along(0.08, 0.08, -10.4, 1.02, s * 0.88, 14),
      along(0.2, 0.07, -10.465, 1.02, s * 0.88, 20, 0.22),
    );
  }
  steel.push(box(-10.28, -10.08, 0.96, 1.08, -0.05, 0.05));

  // Tender underframe, 4 axles (8 wheels), outside axleboxes & leaf springs
  iron.push(box(-9.92, -2.3, 0.64, 1.48, -0.64, 0.64));
  const axles = [-3.45, -5.2, -6.95, -8.7];
  for (const x of axles) {
    iron.push(across(0.09, 1.48, x, 0.6, 0, 10));
    for (const s of SIDES) wheel(steel, iron, 0.6, x, s, 10);
  }
  for (const s of SIDES) {
    black.push(box(-9.92, -2.3, 0.78, 1.48, ...span(s, 0.98, 1.12)));
    for (const x of axles) {
      iron.push(
        box(x - 0.18, x + 0.18, 0.44, 0.92, ...span(s, 1.06, 1.2)),
        box(x - 0.46, x + 0.46, 0.92, 1.06, ...span(s, 1.04, 1.17)),
      );
    }
  }
}

// Transparent canvas atlas for smokebox numberplate, cabside number, and tender heraldic crest.
function decals(K, hi = false) {
  const N = hi ? (K.LITE ? 512 : 1024) : (K.LITE ? 256 : 512);
  const map = picture(N, N, (g, w) => {
    g.scale(w / 512, w / 512);
    // Top-left: opaque black smokebox numberplate with crisp white border & digits
    g.fillStyle = '#141618'; g.fillRect(0, 0, 256, 128);
    g.strokeStyle = '#d8dce0'; g.lineWidth = 7; g.strokeRect(10, 10, 236, 108);
    write(g, '60103', 128, 68, 68, '#f2f4f6', 'Georgia, serif');

    // Top-right: gold cabside number on transparent background (seamless over blue enamel)
    write(g, '60103', 384, 68, 64, '#e8b648', 'Georgia, serif');

    // Bottom half: white/silver & gold heraldic crest on transparent background
    const cx = 256, cy = 310;
    g.strokeStyle = '#f2efe6'; g.lineWidth = 12;
    g.beginPath(); g.arc(cx, cy, 114, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#f2efe6';
    g.beginPath(); g.arc(cx, cy, 88, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#144a96';
    g.beginPath(); g.arc(cx, cy, 66, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e8b648';
    g.fillRect(cx - 44, cy - 20, 88, 40);
    g.beginPath(); g.arc(cx, cy - 32, 22, Math.PI, 0); g.fill();
    g.fillStyle = '#f2efe6'; g.fillRect(cx - 150, cy + 80, 300, 44);
    g.strokeStyle = '#144a96'; g.lineWidth = 4; g.strokeRect(cx - 145, cy + 84, 290, 36);
    write(g, 'EXPRESS', cx, cy + 103, 27, '#144a96', 'Georgia, serif');
  });

  const patch = (w, h, u0, v0, u1, v1) => {
    const g = plain(new THREE.PlaneGeometry(w, h));
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
    }
    return g;
  };
  const list = [
    patch(0.62, 0.24, 0.01, 0.76, 0.49, 0.99).rotateY(Math.PI / 2).translate(9.285, 3.24, 0),
  ];
  for (const s of SIDES) {
    const turn = s > 0 ? 0 : Math.PI;
    list.push(patch(0.76, 0.3, 0.51, 0.76, 0.99, 0.99).rotateY(turn).translate(-1.02, 2.38, s * 1.288));
    list.push(patch(1.16, 0.92, 0.05, 0.04, 0.95, 0.72).rotateY(turn).translate(-6.1, 2.44, s * 1.248));
  }
  const mat = K.std({ map, transparent: true, alphaTest: 0.35, roughness: 0.32 }, { porous: 0 });
  return [mat, list];
}

// Metre-scale triplanar UVs so steel grain and coal rock map cleanly at full 1:1 size.
function grainUV(list, scale = 0.5) {
  return list.map((shape) => {
    const g = plain(shape), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      const u = ax > ay && ax > az ? p.getZ(i) : p.getX(i);
      const v = ay > ax && ay > az ? p.getZ(i) : p.getY(i);
      uv.setXY(i, u * scale, v * scale);
    }
    return g;
  });
}

function buildParts() {
  const blue = [], cream = [], red = [], white = [], glass = [];
  const black = [], coal = [];
  const steel = [], iron = [], brass = [];
  runningPlate(blue, cream, red, black, steel, white, glass);
  boilerAndSmokebox(blue, cream, black, steel, brass);
  cab(blue, cream, black, steel, brass, glass);
  chassisAndMotion(black, steel, iron);
  tender(blue, cream, red, black, steel, iron, coal);
  return { blue, cream, red, white, glass, black, coal, steel, iron, brass };
}

function make(K) {
  const { blue, cream, red, white, glass, black, coal, steel, iron, brass } = buildParts();
  const scale = (list) => list.map((g) => g.scale(1 / S, 1 / S, 1 / S));
  const g = new THREE.Group();

  // 1. Glossy painted enamel livery (rich express royal blue, crimson buffer beams, warm cream lining, white lamps, glass)
  merge(tinted([
    ['#144a96', scale(blue)], ['#dfd8c3', scale(cream)], ['#961c18', scale(red)],
    ['#f3f5f6', scale(white)], ['#111b22', scale(glass)],
  ]), K.std({ vertexColors: true, roughness: 0.24, metalness: 0.14 }, { porous: 0 }), g);

  // 2. Satin charcoal black (smokebox, deflectors, cylinders, cab roof, tender frames) & matte coal
  merge(tinted([
    ['#171a1e', scale(black)], ['#101215', scale(coal)],
  ]), K.std({ vertexColors: true, roughness: 0.56, metalness: 0.18 }, { porous: 0.05 }), g);

  // 3. Machined steel tyres/valve gear, dark iron frames/spokes, and polished brass fittings
  merge(tinted([
    ['#c4cbd1', scale(steel)], ['#282d33', scale(iron)], ['#dda83a', scale(brass)],
  ]), K.std({ vertexColors: true, roughness: 0.32, metalness: 0.72 }, { porous: 0 }), g);

  // 4. Numberplates & tender crest decals
  const [decalMat, decalGeo] = decals(K);
  merge(scale(decalGeo), decalMat, g);

  return g;
}

// The full-size 1:1 locomotive and tender (21.1 m long) for the train depot, with steel grain and real coal.
export async function realSteamTrain(K) {
  const { blue, cream, red, white, glass, black, coal, steel, iron, brass } = buildParts();
  const flat = (k) => new THREE.Vector2(k, k);
  const [enamel, soot, metal, coalMat] = await Promise.all([
    K.surf('rusty_metal_04', {
      map: null, vertexColors: true, roughness: 0.32, metalness: 0.2, normalScale: flat(0.14),
    }, { porous: 0.05 }),
    K.surf('rusty_metal_04', {
      map: null, vertexColors: true, roughness: 0.64, metalness: 0.28, normalScale: flat(0.35),
    }, { porous: 0.12, grime: 0.15 }),
    K.surf('rusty_metal_04', {
      map: null, vertexColors: true, roughness: 0.36, metalness: 0.78, normalScale: flat(0.22),
    }, { porous: 0.05 }),
    K.surf('dark_rock_02', {
      color: 0x383a3d, roughness: 0.88, normalScale: flat(1.1),
    }, { porous: 0.25 }),
  ]);
  const g = new THREE.Group();
  merge(tinted([
    ['#144a96', grainUV(blue, 0.45)], ['#e2dcc6', grainUV(cream, 0.45)],
    ['#9c1e1a', grainUV(red, 0.45)], ['#f2f4f5', grainUV(white, 0.45)],
    ['#101b24', grainUV(glass, 0.45)],
  ]), enamel, g);
  merge(tinted([['#1b1e22', grainUV(black, 0.5)]]), soot, g);
  merge(grainUV(coal, 0.9), coalMat, g);
  merge(tinted([
    ['#cbd2d8', grainUV(steel, 0.6)], ['#2b3036', grainUV(iron, 0.6)], ['#e0ab3c', grainUV(brass, 0.6)],
  ]), metal, g);
  const [decalMat, decalGeo] = decals(K, true);
  merge(decalGeo, decalMat, g);
  return g;
}
