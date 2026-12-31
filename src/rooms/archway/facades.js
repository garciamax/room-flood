// The three courtyard house walls: arch surround, plinth, porch entrance, cornice, balcony, downpipes and details.
import * as THREE from 'three';
import { merge, plain } from '../../shapes.js';
import { picture } from '../../toys.js';
import { DOWNPIPE, PASSAGE, PORCH, YARD } from './layout.js';
import { addWindows, uvBox, wallBox } from './windows.js';

const TOP = 12.5, BAND = 4.0, T = 0.24;

// Lift the downward-only sky RectAreaLight (at y=6.34) to the roof opening (y=12.6) for upper materials.
const LIFT_LIGHTS = THREE.ShaderChunk.lights_fragment_begin.replace(
  'rectAreaLight = rectAreaLights[ i ];',
  `rectAreaLight = rectAreaLights[ i ];
  rectAreaLight.position += ( viewMatrix * vec4( 0.0, 6.26, 0.0, 0.0 ) ).xyz;
  rectAreaLight.halfWidth *= 1.5; rectAreaLight.halfHeight *= 1.5;
  rectAreaLight.color *= 1.08;`,
);
export function liftSky(mat) {
  mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', LIFT_LIGHTS);
  };
  mat.customProgramCacheKey = () => 'liftsky';
  return mat;
}

// Punch rectangular openings out of a wall strip [u0..u1, y0..y1] using horizontal bands + vertical piers.
function wallWithHoles(list, wall, u0, u1, y0, y1, holes, d0 = -T, d1 = 0) {
  const ys = [...new Set([y0, y1, ...holes.flatMap((h) => [h.y0, h.y1])])]
    .filter((y) => y >= y0 - 1e-4 && y <= y1 + 1e-4).sort((a, b) => a - b);
  for (let i = 0; i < ys.length - 1; i++) {
    const a = ys[i], b = ys[i + 1]; if (b - a < 1e-4) continue;
    const mid = (a + b) / 2;
    const cuts = holes.filter((h) => h.y0 < mid && h.y1 > mid).sort((p, q) => p.u0 - q.u0);
    let cur = u0;
    for (const h of cuts) {
      if (h.u0 > cur + 1e-4) list.push(wallBox(wall, cur, Math.min(h.u0, u1), a, b, d0, d1, 0.42));
      cur = Math.max(cur, h.u1);
    }
    if (cur < u1 - 1e-4) list.push(wallBox(wall, cur, u1, a, b, d0, d1, 0.42));
  }
}

// Exact spandrel closing the East wall between the elliptical passage vault and y = 4.0.
function archSpandrel() {
  const { z: rz, spring, h } = PASSAGE, ry = h - spring, n = 28;
  const s = new THREE.Shape();
  s.moveTo(-rz, h); s.lineTo(rz, h); s.lineTo(rz, spring);
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI;
    s.lineTo(Math.cos(t) * (rz + 0.004), spring + Math.sin(t) * (ry + 0.004));
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false });
  g.rotateY(-Math.PI / 2).translate(YARD.x1 + T, 0, 0);
  const p = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(nor.getX(i)) > 0.5) uv.setXY(i, p.getZ(i) * 0.42, p.getY(i) * 0.42);
    else uv.setXY(i, p.getX(i) * 0.42, p.getZ(i) * 0.42);
  }
  return g;
}

// Molded stucco archivolt following the exact elliptical curve of the passage.
function archMolding(rx0, ry0, rx1, ry1, depth, xFace = YARD.x1) {
  const { spring } = PASSAGE, n = 28, s = new THREE.Shape();
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(t) * rx1, spring + Math.sin(t) * ry1);
  }
  for (let i = n; i >= 0; i--) {
    const t = (i / n) * Math.PI;
    s.lineTo(Math.cos(t) * rx0, spring + Math.sin(t) * ry0);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  g.rotateY(-Math.PI / 2).translate(xFace, 0, 0);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getZ(i) * 0.5, p.getY(i) * 0.5);
  return g;
}

// Heavy painted double entrance door, transom, intercom, blank number plaque, canopy and west handrail.
function addEntrance(scene, K, mats, B) {
  const P = PORCH, cx = -2.40, u0 = -3.00, u1 = -1.80, y0 = P.top, y1 = 2.86, yt = 2.38;
  const doorG = [], canopyG = [];
  B.trimLo.push(
    wallBox('N', u0 - 0.11, u0, y0, y1 + 0.12, 0, 0.05),
    wallBox('N', u1, u1 + 0.11, y0, y1 + 0.12, 0, 0.05),
    wallBox('N', u0 - 0.13, u1 + 0.13, y1, y1 + 0.13, 0, 0.055),
    wallBox('N', u0, u0 + 0.02, y0, y1, -0.18, 0),
    wallBox('N', u1 - 0.02, u1, y0, y1, -0.18, 0),
    wallBox('N', u0, u1, y1 - 0.02, y1, -0.18, 0),
  );
  // outer door frame, transom bar and double leaves
  const d0 = -0.165, d1 = -0.115, split = u0 + 0.74;
  doorG.push(
    wallBox('N', u0 + 0.02, u0 + 0.08, y0, y1, -0.17, -0.09),
    wallBox('N', u1 - 0.08, u1 - 0.02, y0, y1, -0.17, -0.09),
    wallBox('N', u0 + 0.02, u1 - 0.02, y1 - 0.07, y1, -0.17, -0.09),
    wallBox('N', u0 + 0.02, u1 - 0.02, yt - 0.035, yt + 0.035, -0.17, -0.085),
    wallBox('N', u0 + 0.08, split - 0.004, y0 + 0.01, yt - 0.035, d0, d1),
    wallBox('N', split + 0.004, u1 - 0.08, y0 + 0.01, yt - 0.035, d0, d1),
  );
  for (const [la, lb] of [[u0 + 0.14, split - 0.06], [split + 0.06, u1 - 0.14]]) {
    for (const [pa, pb] of [[y0 + 0.24, y0 + 0.96], [y0 + 1.12, yt - 0.16]]) {
      const m = 0.032;
      doorG.push(
        wallBox('N', la, lb, pa, pa + m, d1, d1 + 0.02),
        wallBox('N', la, lb, pb - m, pb, d1, d1 + 0.02),
        wallBox('N', la, la + m, pa, pb, d1, d1 + 0.02),
        wallBox('N', lb - m, lb, pa, pb, d1, d1 + 0.02),
      );
    }
  }
  // kickplate, pull handle, hinges
  B.ironLo.push(
    wallBox('N', u0 + 0.08, u1 - 0.08, y0 + 0.01, y0 + 0.18, d1, d1 + 0.008),
    wallBox('N', split - 0.09, split - 0.055, y0 + 0.95, y0 + 1.25, d1 + 0.025, d1 + 0.045),
    wallBox('N', split - 0.08, split - 0.065, y0 + 0.98, y0 + 1.01, d1, d1 + 0.03),
    wallBox('N', split - 0.08, split - 0.065, y0 + 1.19, y0 + 1.22, d1, d1 + 0.03),
  );
  for (const y of [y0 + 0.35, y0 + 1.15, y0 + 1.75]) {
    B.ironLo.push(
      wallBox('N', u0 + 0.07, u0 + 0.095, y - 0.04, y + 0.04, d1, d1 + 0.02),
      wallBox('N', u1 - 0.095, u1 - 0.07, y - 0.04, y + 0.04, d1, d1 + 0.02),
    );
  }
  // glazed transom above door (3 panes)
  const tw = (u1 - u0 - 0.16) / 3;
  for (const k of [1, 2]) {
    B.woodLo.push(wallBox('N', u0 + 0.08 + k * tw - 0.015, u0 + 0.08 + k * tw + 0.015, yt + 0.035, y1 - 0.07, -0.15, -0.11));
  }
  const tBack = new THREE.Mesh(
    new THREE.PlaneGeometry(u1 - u0 - 0.16, y1 - yt - 0.10),
    new THREE.MeshStandardMaterial({ color: 0x3c3428, emissive: 0x705026, emissiveIntensity: 0.4, roughness: 0.8 }),
  );
  tBack.position.set(cx, (yt + y1) / 2 - 0.015, -4.8 - 0.18); scene.add(tBack);
  B.glass.push(new THREE.PlaneGeometry(u1 - u0 - 0.16, y1 - yt - 0.10).translate(cx, (yt + y1) / 2 - 0.015, -4.8 - 0.13));

  // intercom keypad plate & weathered blank house number plaque
  const icMap = picture(128, 192, (g) => {
    g.fillStyle = '#686e72'; g.fillRect(0, 0, 128, 192);
    g.strokeStyle = '#2c3032'; g.lineWidth = 5; g.strokeRect(4, 4, 120, 184);
    g.fillStyle = '#1e2224'; g.fillRect(20, 18, 88, 30);
    for (let i = 0; i < 6; i++) { g.fillStyle = '#383d40'; g.fillRect(26 + i * 13, 24, 6, 18); }
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
      g.fillStyle = '#202426'; g.fillRect(22 + c * 30, 68 + r * 26, 20, 17);
      g.fillStyle = '#d4d0c4'; g.fillRect(26 + c * 30, 72 + r * 26, 12, 9);
    }
    g.fillStyle = '#992a20'; g.beginPath(); g.arc(98, 172, 7, 0, Math.PI * 2); g.fill();
  });
  const ic = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.17, 0.022),
    K.std({ map: icMap, roughness: 0.45, metalness: 0.5 }, { porous: 0.05 }),
  );
  ic.position.set(u1 - 0.24, y0 + 1.06, -4.8 + d1 + 0.011); ic.castShadow = true; scene.add(ic);

  const numMap = picture(256, 160, (g) => {
    g.fillStyle = '#233b54'; g.fillRect(0, 0, 256, 160);
    g.strokeStyle = '#dbd5c5'; g.lineWidth = 8; g.strokeRect(12, 12, 232, 136);
    g.fillStyle = 'rgba(218,210,192,0.14)'; g.fillRect(24, 24, 208, 112);
    for (const [x, y] of [[24, 24], [232, 24], [24, 136], [232, 136]]) {
      g.fillStyle = '#756f64'; g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = 'rgba(110,60,35,0.42)'; g.beginPath(); g.arc(218, 126, 18, 0, Math.PI * 2); g.fill();
  });
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.16, 0.014),
    K.std({ map: numMap, roughness: 0.5, metalness: 0.2 }, { porous: 0.1 }),
  );
  plate.position.set(u0 - 0.28, 2.28, -4.793); plate.castShadow = true; scene.add(plate);

  // sheet-metal canopy EXACTLY at x -3.36..-1.44, y 3.04..3.12, z -4.8..-3.52
  canopyG.push(
    uvBox(-3.36, -1.44, 3.04, 3.065, -4.80, -3.52, 0.6),
    uvBox(-3.36, -1.44, 3.065, 3.12, -4.80, -3.54, 0.6),
    uvBox(-3.36, -1.44, 3.04, 3.12, -3.54, -3.52, 0.6),
  );
  for (let x = -3.30; x <= -1.48; x += 0.36) canopyG.push(uvBox(x - 0.01, x + 0.01, 3.105, 3.12, -4.80, -3.52, 1));
  for (const bx of [-3.28, -1.52]) {
    B.ironLo.push(
      uvBox(bx - 0.018, bx + 0.018, 2.54, 3.04, -4.80, -4.75),
      uvBox(bx - 0.016, bx + 0.016, 3.01, 3.04, -4.78, -3.58),
      new THREE.TorusGeometry(0.11, 0.011, 6, 16).rotateY(Math.PI / 2).translate(bx, 2.90, -4.60),
    );
    const brace = new THREE.BoxGeometry(0.024, 0.028, 1.04);
    brace.rotateX(-Math.atan2(0.45, 0.96)).translate(bx, 2.81, -4.27);
    B.ironLo.push(brace);
  }
  // vintage cage porch lamp tucked under canopy right above bulb [-2.4, 2.86, -4.0]
  B.ironLo.push(
    new THREE.CylinderGeometry(0.065, 0.08, 0.03, 12).translate(-2.4, 3.025, -4.0),
    new THREE.CylinderGeometry(0.05, 0.04, 0.09, 10, 1, true).translate(-2.4, 2.97, -4.0),
  );
  const bulbMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.038, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xffe4b8, emissive: 0xffc670, emissiveIntensity: 1.8, roughness: 0.3 }),
  );
  bulbMesh.position.set(-2.4, 2.96, -4.0); scene.add(bulbMesh);

  // thin iron handrail on the west side of the landing
  const rx = P.x0 + 0.015;
  B.ironLo.push(
    uvBox(rx - 0.014, rx + 0.014, P.top + 0.84, P.top + 0.865, P.z0, P.z1 - 0.04),
    uvBox(rx - 0.01, rx + 0.01, P.top + 0.14, P.top + 0.16, P.z0, P.z1 - 0.05),
  );
  for (const rz of [P.z0 + 0.06, -4.20, P.z1 - 0.06]) {
    B.ironLo.push(new THREE.CylinderGeometry(0.012, 0.012, 0.86, 8).translate(rx, P.top + 0.43, rz));
  }
  for (const rz of [-4.58, -4.40, -4.00, -3.82]) {
    B.ironLo.push(new THREE.CylinderGeometry(0.007, 0.007, 0.70, 6).translate(rx, P.top + 0.50, rz));
  }

  merge(doorG, mats.doorWood, scene);
  merge(canopyG, mats.canopy, scene);
}

// Cornice, sloped standing-seam roof edge, zinc gutters and three downpipes.
function addRoofAndPipes(scene, mats, B) {
  const { x0, x1, z0, z1 } = YARD, roof = [];
  const addCornice = (wall, a, b) => {
    B.trimHi.push(
      wallBox(wall, a, b, 11.96, 12.04, 0, 0.07),
      wallBox(wall, a, b, 12.04, 12.24, 0, 0.03),
      wallBox(wall, a, b, 12.24, 12.34, 0, 0.12),
      wallBox(wall, a, b, 12.34, 12.46, 0, 0.22),
      wallBox(wall, a, b, 12.46, 12.56, 0, 0.30),
    );
    for (let u = a + 0.14; u < b - 0.14; u += 0.24) {
      B.trimHi.push(wallBox(wall, u - 0.055, u + 0.055, 12.14, 12.24, 0.03, 0.11));
    }
  };
  addCornice('N', x0, x1); addCornice('S', x0, x1); addCornice('E', z0, z1);

  // sloped standing-seam metal roof eaves rising cleanly from the top of the cornice
  const addSlope = (w, d, px, py, pz, ry) => {
    roof.push(new THREE.BoxGeometry(w, 0.07, d).rotateX(0.56).rotateY(ry).translate(px, py, pz));
    for (let s = -w / 2 + 0.35; s < w / 2 - 0.2; s += 0.56) {
      const rib = new THREE.BoxGeometry(0.025, 0.055, d).translate(s, 0.04, 0);
      roof.push(rib.rotateX(0.56).rotateY(ry).translate(px, py, pz));
    }
  };
  addSlope(x1 - x0 + 2.8, 2.8, (x0 + x1) / 2 + 0.8, 13.26, z0 - 0.82, 0);
  addSlope(x1 - x0 + 2.8, 2.8, (x0 + x1) / 2 + 0.8, 13.26, z1 + 0.82, Math.PI);
  addSlope(z1 - z0 + 2.8, 2.8, x1 + 0.82, 13.26, 0, -Math.PI / 2);

  // zinc gutters along eaves + gutter brackets
  B.zincHi.push(
    uvBox(x0, x1, 12.42, 12.50, z0 + 0.18, z0 + 0.31, 1),
    uvBox(x0, x1, 12.42, 12.50, z1 - 0.31, z1 - 0.18, 1),
    uvBox(x1 - 0.31, x1 - 0.18, 12.42, 12.50, z0 + 0.18, z1 - 0.18, 1),
  );
  for (let x = x0 + 0.6; x < x1 - 0.3; x += 1.2) {
    B.ironHi.push(uvBox(x - 0.015, x + 0.015, 12.37, 12.43, z0 + 0.15, z0 + 0.32));
    B.ironHi.push(uvBox(x - 0.015, x + 0.015, 12.37, 12.43, z1 - 0.32, z1 - 0.15));
  }
  for (let z = z0 + 0.6; z < z1 - 0.3; z += 1.2) {
    B.ironHi.push(uvBox(x1 - 0.32, x1 - 0.15, 12.37, 12.43, z - 0.015, z + 0.015));
  }

  const addPipe = (px, pz, r, yBot, offX, offZ, shoe) => {
    const yTop = 12.18;
    if (yBot < BAND) {
      const hLo = BAND - yBot;
      B.zincLo.push(new THREE.CylinderGeometry(r, r, hLo, 14).translate(px, yBot + hLo / 2, pz));
      for (let y = Math.max(yBot + 0.4, 0.8); y < BAND - 0.2; y += 1.4) {
        B.ironLo.push(new THREE.CylinderGeometry(r + 0.008, r + 0.008, 0.028, 12).translate(px, y, pz));
      }
      if (shoe) {
        const sc = new THREE.CatmullRomCurve3([
          new THREE.Vector3(px, yBot + 0.12, pz), new THREE.Vector3(px, yBot, pz),
          new THREE.Vector3(px + shoe[0], yBot - 0.06, pz + shoe[1]),
        ]);
        B.zincLo.push(new THREE.TubeGeometry(sc, 8, r, 10, false));
      }
    }
    const yHi0 = Math.max(yBot, BAND), hHi = yTop - yHi0;
    B.zincHi.push(new THREE.CylinderGeometry(r, r, hHi, 14).translate(px, yHi0 + hHi / 2, pz));
    for (let y = yHi0 + 0.9; y < yTop - 0.4; y += 1.8) {
      B.ironHi.push(new THREE.CylinderGeometry(r + 0.008, r + 0.008, 0.028, 12).translate(px, y, pz));
    }
    B.zincHi.push(new THREE.CylinderGeometry(r * 1.9, r * 1.05, 0.24, 12).translate(px + offX, 12.30, pz + offZ));
    const neck = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px + offX, 12.22, pz + offZ),
      new THREE.Vector3(px + offX * 0.5, 12.16, pz + offZ * 0.5),
      new THREE.Vector3(px, yTop - 0.04, pz),
    ]);
    B.zincHi.push(new THREE.TubeGeometry(neck, 8, r, 10, false));
  };

  addPipe(DOWNPIPE.x, DOWNPIPE.z, 0.06, 3.22, 0, -0.10, null);
  addPipe(x1 - 0.052, z0 + 0.052, 0.048, 0.20, -0.16, 0.16, [-0.11, 0.11]);
  addPipe(x1 - 0.052, z1 - 0.052, 0.048, 0.20, -0.16, -0.16, [-0.11, -0.11]);
  merge(roof, mats.roof, scene);
}

// Floor 3 small wrought-iron balcony, AC unit, satellite dish and sagging cables.
function addUpperProps(scene, mats, B) {
  // --- Wrought-iron balcony on East wall Floor 3 (z = -1.08, y = 7.12 m, well above 5 m)
  const bz0 = -1.86, bz1 = -0.30, bx = YARD.x1, bd = 0.68, by = 7.12, rh = 0.96;
  B.trimHi.push(
    uvBox(bx - bd, bx, by, by + 0.11, bz0, bz1, 0.6),
    uvBox(bx - bd - 0.02, bx, by + 0.08, by + 0.12, bz0 - 0.02, bz1 + 0.02, 0.6),
  );
  for (const bz of [bz0 + 0.18, bz1 - 0.18]) {
    B.ironHi.push(uvBox(bx - 0.06, bx, by - 0.52, by, bz - 0.02, bz + 0.02));
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bx - 0.03, by - 0.50, bz),
      new THREE.Vector3(bx - 0.24, by - 0.26, bz),
      new THREE.Vector3(bx - bd + 0.08, by - 0.02, bz),
    ]);
    B.ironHi.push(new THREE.TubeGeometry(c, 12, 0.022, 8, false));
  }
  const rx = bx - bd + 0.03, ry0 = by + 0.12, ry1 = ry0 + rh, ryF = ry1 - 0.16;
  B.ironHi.push(
    uvBox(rx - 0.018, rx + 0.018, ry1 - 0.024, ry1, bz0 + 0.02, bz1 - 0.02),
    uvBox(rx - 0.014, rx + 0.014, ryF - 0.01, ryF + 0.01, bz0 + 0.02, bz1 - 0.02),
    uvBox(rx - 0.014, rx + 0.014, ry0 + 0.06, ry0 + 0.08, bz0 + 0.02, bz1 - 0.02),
    uvBox(rx - 0.018, bx, ry1 - 0.024, ry1, bz0 + 0.02, bz0 + 0.056),
    uvBox(rx - 0.018, bx, ry1 - 0.024, ry1, bz1 - 0.056, bz1 - 0.02),
    uvBox(rx - 0.014, bx, ry0 + 0.06, ry0 + 0.08, bz0 + 0.02, bz0 + 0.052),
    uvBox(rx - 0.014, bx, ry0 + 0.06, ry0 + 0.08, bz1 - 0.052, bz1 - 0.02),
  );
  for (let z = bz0 + 0.04; z <= bz1 - 0.03; z += 0.13) {
    B.ironHi.push(new THREE.CylinderGeometry(0.008, 0.008, rh, 6).translate(rx, ry0 + rh / 2, z));
    if (z + 0.13 <= bz1 - 0.03) {
      const ring = new THREE.TorusGeometry(0.055, 0.007, 5, 12).rotateY(Math.PI / 2);
      B.ironHi.push(ring.translate(rx, (ryF + ry1) / 2, z + 0.065));
    }
  }
  for (const s of [bz0 + 0.036, bz1 - 0.036]) {
    for (let x = rx + 0.12; x < bx - 0.06; x += 0.13) {
      B.ironHi.push(new THREE.CylinderGeometry(0.008, 0.008, rh, 6).translate(x, ry0 + rh / 2, s));
    }
  }
  // small terracotta pot & green bush sitting inside the balcony
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.08, 0.20, 12).translate(bx - 0.34, ry0 + 0.10, bz0 + 0.26),
    liftSky(new THREE.MeshStandardMaterial({ color: 0xa8583c, roughness: 0.78 })),
  );
  const bush = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.16, 1).scale(1, 0.85, 1).translate(bx - 0.34, ry0 + 0.29, bz0 + 0.26),
    liftSky(new THREE.MeshStandardMaterial({ color: 0x3b5832, roughness: 0.85 })),
  );
  pot.castShadow = bush.castShadow = true; scene.add(pot, bush);

  // --- Air conditioner box neatly below South wall Floor 2 Bay 2 window (x = -4.00, y = 4.24)
  const ax = -4.00, ay = 4.24, az = YARD.z1 - 0.16;
  const acMap = picture(256, 256, (g) => {
    g.fillStyle = '#c8c3b4'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#242728'; g.beginPath(); g.arc(98, 130, 74, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#626664'; g.lineWidth = 5;
    for (let r = 18; r <= 72; r += 13) { g.beginPath(); g.arc(98, 130, r, 0, Math.PI * 2); g.stroke(); }
    for (let a = 0; a < 4; a++) {
      g.beginPath(); g.moveTo(98 - Math.cos(a * 0.785) * 74, 130 - Math.sin(a * 0.785) * 74);
      g.lineTo(98 + Math.cos(a * 0.785) * 74, 130 + Math.sin(a * 0.785) * 74); g.stroke();
    }
    g.fillStyle = '#b4afa0'; g.fillRect(190, 26, 48, 204);
    for (let y = 40; y < 210; y += 16) { g.fillStyle = '#706c62'; g.fillRect(198, y, 32, 5); }
  });
  const ac = new THREE.Mesh(
    new THREE.BoxGeometry(0.64, 0.45, 0.24),
    liftSky(new THREE.MeshStandardMaterial({ map: acMap, roughness: 0.55, metalness: 0.15 })),
  );
  ac.position.set(ax, ay + 0.225, az); ac.castShadow = ac.receiveShadow = true; scene.add(ac);
  for (const dx of [-0.24, 0.24]) {
    B.ironHi.push(
      uvBox(ax + dx - 0.014, ax + dx + 0.014, ay - 0.06, ay, YARD.z1 - 0.04, YARD.z1),
      uvBox(ax + dx - 0.014, ax + dx + 0.014, ay - 0.025, ay, YARD.z1 - 0.28, YARD.z1),
    );
  }
  const pipeC = new THREE.CatmullRomCurve3([
    new THREE.Vector3(ax - 0.32, ay + 0.14, az + 0.04),
    new THREE.Vector3(ax - 0.40, ay + 0.10, az + 0.10),
    new THREE.Vector3(ax - 0.36, ay + 0.26, YARD.z1),
  ]);
  B.ironHi.push(new THREE.TubeGeometry(pipeC, 10, 0.014, 8, false));

  // --- Satellite dish on North wall Floor 3 wide pier (x = -1.14, y = 7.55, visible in shots 2 & 5)
  const sx = -1.14, sy = 7.55, sz = YARD.z0 + 0.30;
  const pts = [[0, 0], [0.10, 0.01], [0.22, 0.035], [0.32, 0.085], [0.33, 0.085], [0.22, 0.03], [0, -0.008]];
  const dish = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 20);
  dish.rotateX(Math.PI / 2 - 0.35).rotateY(-0.42).translate(sx, sy, sz);
  merge([dish], mats.dish, scene);
  B.ironHi.push(
    uvBox(sx - 0.05, sx + 0.05, sy - 0.10, sy + 0.10, YARD.z0, YARD.z0 + 0.03),
    new THREE.CylinderGeometry(0.014, 0.014, 0.32, 8).rotateX(Math.PI / 2).translate(sx, sy, YARD.z0 + 0.15),
    new THREE.CylinderGeometry(0.008, 0.008, 0.36, 6)
      .rotateX(Math.PI / 2 - 0.55).rotateY(-0.42).translate(sx - 0.08, sy - 0.05, sz + 0.15),
  );

  // --- Sagging overhead & wall-clipped cables
  const cable = (a, b, sag, r = 0.009) => {
    const mid = a.clone().lerp(b, 0.5); mid.y -= sag;
    B.ironHi.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, mid, b]), 16, r, 6, false));
  };
  cable(new THREE.Vector3(-7.15, 4.18, YARD.z0 + 0.04), new THREE.Vector3(1.52, 4.18, YARD.z0 + 0.04), 0.08, 0.008);
  cable(new THREE.Vector3(-7.15, 4.22, YARD.z1 - 0.04), new THREE.Vector3(1.52, 4.22, YARD.z1 - 0.04), 0.10, 0.008);
  cable(new THREE.Vector3(-6.9, 9.6, YARD.z0 + 0.08), new THREE.Vector3(1.52, 10.2, 2.2), 0.65, 0.009);
  cable(new THREE.Vector3(-6.9, 9.4, YARD.z0 + 0.08), new THREE.Vector3(1.52, 10.0, 2.2), 0.78, 0.007);
  cable(new THREE.Vector3(-4.8, 10.4, YARD.z1 - 0.08), new THREE.Vector3(1.52, 9.8, -2.3), 0.52, 0.008);
}

// Rising-damp spalled plaster patches along the plinth top (y = 0.63 m) exposing bare brick.
function addBrickPatches(scene, brickMat, M) {
  const bricks = [], rims = [];
  const spall = (wall, u, w, h, seed, depth, scale) => {
    const n = 14, s = new THREE.Shape();
    s.moveTo(-w * 0.5, 0);
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = (t - 0.5) * w, arch = Math.pow(Math.sin(t * Math.PI), 0.55);
      const skew = 0.82 + 0.32 * Math.sin(t * 5.2 + seed * 1.9) + 0.14 * Math.cos(t * 11 - seed * 2.3);
      s.lineTo(x, Math.max(0.015, arch * h * skew));
    }
    s.lineTo(w * 0.5, 0); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
    if (wall === 'N') g.translate(u, 0.632, YARD.z0 + 0.001);
    else if (wall === 'S') g.rotateY(Math.PI).translate(u, 0.632, YARD.z1 - 0.001);
    else g.rotateY(-Math.PI / 2).translate(YARD.x1 - 0.001, 0.632, u);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      uv.setXY(i, (wall === 'E' ? p.getZ(i) : p.getX(i)) * scale, p.getY(i) * scale);
    }
    return g;
  };
  const spots = [
    ['N', -5.18, 0.96, 0.54, 1], ['N', -0.96, 0.76, 0.44, 2],
    ['S', -4.96, 1.05, 0.58, 3], ['S', -2.76, 0.72, 0.42, 4], ['S', 0.88, 0.86, 0.50, 5],
    ['E', -2.44, 0.80, 0.46, 6], ['E', 2.48, 0.98, 0.56, 7],
  ];
  for (const [w, u, bw, bh, seed] of spots) {
    rims.push(spall(w, u, bw + 0.11, bh + 0.07, seed, 0.002, 0.45));
    bricks.push(spall(w, u, bw, bh, seed, 0.0045, 0.58));
  }
  const rm = merge(rims, M.plaster, scene); rm.castShadow = false;
  const bm = merge(bricks, brickMat, scene); bm.castShadow = false;
}

// Faded enamel signs, stencilled marks and restrained harmless graffiti decals.
function addSignsAndMarks(scene, K) {
  const decal = (wall, u, y, w, h, map, rough = 0.82) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      K.std(
        { map, transparent: true, roughness: rough, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 },
        { porous: 0.35 },
      ),
    );
    if (wall === 'N') m.position.set(u, y, YARD.z0 + 0.005);
    else if (wall === 'S') { m.rotation.y = Math.PI; m.position.set(u, y, YARD.z1 - 0.005); }
    else { m.rotation.y = -Math.PI / 2; m.position.set(YARD.x1 - 0.005, y, u); }
    m.receiveShadow = true; scene.add(m);
  };
  decal('N', -1.56, 2.26, 0.30, 0.16, picture(256, 128, (g) => {
    g.fillStyle = '#2b445c'; g.fillRect(4, 4, 248, 120);
    g.strokeStyle = '#d8d2c2'; g.lineWidth = 5; g.strokeRect(10, 10, 236, 108);
    g.fillStyle = '#ddd6c5'; g.font = 'bold 40px Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('КВ. 1–16', 128, 66);
    g.fillStyle = 'rgba(110,72,44,0.38)'; g.fillRect(4, 90, 56, 34);
  }), 0.45);
  decal('N', 1.18, 1.54, 0.34, 0.20, picture(256, 128, (g) => {
    g.fillStyle = 'rgba(34,32,30,0.68)'; g.strokeStyle = 'rgba(34,32,30,0.68)';
    g.lineWidth = 5; g.strokeRect(14, 14, 228, 100);
    g.font = 'bold 44px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ПГ  4', 128, 64);
  }));
  decal('E', -2.42, 2.22, 0.42, 0.22, picture(256, 128, (g) => {
    g.fillStyle = 'rgba(218,210,190,0.78)'; g.fillRect(8, 8, 240, 112);
    g.strokeStyle = 'rgba(42,46,50,0.75)'; g.lineWidth = 5; g.strokeRect(14, 14, 228, 100);
    g.fillStyle = 'rgba(42,46,50,0.78)'; g.font = 'bold 34px Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ДВОР  2', 128, 65);
  }), 0.65);
  decal('S', -5.05, 1.52, 0.92, 0.46, picture(512, 256, (g) => {
    g.save(); g.translate(256, 128); g.rotate(-0.07);
    g.font = 'italic bold 88px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 9; g.strokeStyle = 'rgba(28,36,42,0.42)'; g.strokeText('SOVA 96', 0, 0);
    g.fillStyle = 'rgba(56,88,96,0.46)'; g.fillText('SOVA 96', 0, 0);
    g.strokeStyle = 'rgba(44,58,64,0.38)'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(-165, 48); g.quadraticCurveTo(0, 34, 170, 52); g.stroke();
    g.restore();
  }));
  decal('E', 2.48, 1.46, 0.56, 0.46, picture(256, 256, (g) => {
    g.strokeStyle = 'rgba(225,220,205,0.48)'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.arc(128, 138, 44, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(92, 114); g.lineTo(84, 72); g.lineTo(114, 96); g.stroke();
    g.beginPath(); g.moveTo(164, 114); g.lineTo(172, 72); g.lineTo(142, 96); g.stroke();
    g.fillStyle = 'rgba(225,220,205,0.48)';
    g.beginPath(); g.arc(112, 132, 5, 0, Math.PI * 2); g.arc(144, 132, 5, 0, Math.PI * 2); g.fill();
    g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText('KOT', 128, 218);
  }));
}

export async function addFacades(scene, K, M) {
  const { x0, x1, z0, z1 } = YARD, A = PASSAGE;
  const flat = (k) => new THREE.Vector2(k, k);

  // Paired materials: flood-aware below y = 4.0, plain MeshStandardMaterial (+ lifted sky) above 4.0
  const [ochreLo, trimLo, doorWood, canopy, brickPatch] = await Promise.all([
    K.surf('painted_plaster_wall', { color: 0xd9ba82, normalScale: flat(0.75) }, { porous: 0.6, grime: 0.35 }),
    K.surf('painted_plaster_wall', { color: 0xe6decb, normalScale: flat(0.35) }, { porous: 0.5, grime: 0.15 }),
    K.surf('painted_plaster_wall', { color: 0x4d665a, roughness: 0.62, normalScale: flat(0.3) }, { porous: 0.2 }),
    K.surf('box_profile_metal_sheet', { color: 0x4b5552, roughness: 0.58, metalness: 0.45 }, { porous: 0.05 }),
    K.surf('red_brick_03', { color: 0xe6c8ae, normalScale: flat(0.75) }, { porous: 0.6, grime: 0.18 }),
  ]);
  const woodLo = K.std({ color: 0xded6c2, roughness: 0.62 }, { porous: 0.3 });
  const zincLo = K.std({ color: 0x8b9294, roughness: 0.5, metalness: 0.7 }, { porous: 0.05 });

  const ochreHi = liftSky(new THREE.MeshStandardMaterial({
    map: ochreLo.map, normalMap: ochreLo.normalMap, roughnessMap: ochreLo.roughnessMap,
    normalScale: flat(0.75), color: 0xd8b880, roughness: 1, metalness: 0,
  }));
  const trimHi = liftSky(new THREE.MeshStandardMaterial({
    map: trimLo.map, normalMap: trimLo.normalMap, roughnessMap: trimLo.roughnessMap,
    normalScale: flat(0.35), color: 0xe6decb, roughness: 1, metalness: 0,
  }));
  const woodHi = liftSky(new THREE.MeshStandardMaterial({ color: 0xe2dac6, roughness: 0.62 }));
  const ironHi = liftSky(new THREE.MeshStandardMaterial({ color: 0x262a2d, roughness: 0.55, metalness: 0.65 }));
  const zincHi = liftSky(new THREE.MeshStandardMaterial({ color: 0x90989a, roughness: 0.5, metalness: 0.7 }));
  const roof = liftSky(new THREE.MeshStandardMaterial({
    map: canopy.map, normalMap: canopy.normalMap, roughnessMap: canopy.roughnessMap,
    color: 0x4c5854, roughness: 0.62, metalness: 0.42,
  }));
  const dish = liftSky(new THREE.MeshStandardMaterial({ color: 0xd0cdc4, roughness: 0.48, metalness: 0.15 }));
  const mats = { ochreLo, ochreHi, trimLo, trimHi, woodLo, woodHi, doorWood, canopy, roof, zincLo, zincHi, ironHi, dish };

  // Window & cellar layout across the three facades
  const windows = [];
  const pushWin = (wall, u, w, y0, y1, floor, extra = {}) =>
    windows.push({ wall, u0: u - w / 2, u1: u + w / 2, y0, y1, floor, cell: windows.length, ...extra });

  const floors = [[1, 1.32, 2.94, 1.04], [2, 4.82, 6.62, 1.06], [3, 7.72, 9.38, 1.06], [4, 10.32, 11.70, 1.04]];
  for (const [fl, y0, y1, w] of floors) {
    for (const u of [-6.00, -4.20, 0.02]) {
      pushWin('N', u, w, y0, y1, fl, { lit: fl === 2 && u === -4.20 ? 1 : 0, open: fl === 2 && u === 0.02 });
    }
    if (fl > 1) pushWin('N', -2.40, 1.12, y0 - 0.18, y1 + 0.10, fl, { stair: true });
    for (const u of [-5.95, -4.00, -2.05, -0.10]) {
      pushWin('S', u, w, y0, y1, fl, { lit: fl === 2 && u === -2.05 ? 2 : 0, open: fl === 2 && u === -4.00 });
    }
    for (const u of fl === 1 ? [-3.36, 3.36] : [-3.36, -1.08, 1.08, 3.36]) {
      const door = fl === 3 && u === -1.08;
      const lit = fl === 2 && u === 1.08 ? 1 : 0, open = fl === 2 && u === -1.08;
      pushWin('E', u, w, door ? 7.24 : y0, y1, fl, { door, lit, open });
    }
  }
  const cellars = [
    { wall: 'N', u0: -6.42, u1: -5.58, y0: 0.12, y1: 0.54 },
    { wall: 'N', u0: -4.62, u1: -3.78, y0: 0.12, y1: 0.54 },
    { wall: 'S', u0: -6.38, u1: -5.52, y0: 0.16, y1: 0.56 },
    { wall: 'S', u0: -2.48, u1: -1.62, y0: 0.16, y1: 0.56 },
    { wall: 'S', u0: -0.53, u1: 0.33, y0: 0.16, y1: 0.56 },
    { wall: 'E', u0: 2.94, u1: 3.78, y0: 0.12, y1: 0.54 },
  ];

  // Shared geometry buckets so each material merges into a single draw call
  const B = {
    wallLo: [], wallHi: [], plinth: [], trimLo: [], trimHi: [],
    woodLo: [], woodHi: [], ironLo: [], ironHi: [], zincLo: [], zincHi: [], glass: [],
  };
  const holesFor = (wall) => [
    ...windows.filter((w) => w.wall === wall),
    ...(wall === 'N' ? [{ u0: -3.00, u1: -1.80, y0: PORCH.top, y1: 2.86 }] : []),
    ...(wall === 'E' ? [{ u0: -A.z, u1: A.z, y0: 0, y1: A.h }] : []),
  ];
  const cellHoles = (wall) => [
    ...cellars.filter((c) => c.wall === wall),
    ...(wall === 'N' ? [{ u0: -3.00, u1: -1.80, y0: 0, y1: 0.66 }] : []),
    ...(wall === 'E' ? [{ u0: -A.z, u1: A.z, y0: 0, y1: 0.66 }] : []),
  ];

  for (const [wall, a, b] of [['N', x0, x1 + T], ['S', x0, x1 + T], ['E', z0, z1]]) {
    const h = holesFor(wall), ch = cellHoles(wall);
    wallWithHoles(B.wallLo, wall, a, b, 0.62, BAND, h);
    wallWithHoles(B.wallHi, wall, a, b, BAND, TOP, h);
    wallWithHoles(B.plinth, wall, a, b, 0, 0.62, ch, -T, 0.036);
    wallWithHoles(B.plinth, wall, a, b, 0.585, 0.635, ch, 0.0, 0.048);
  }
  B.wallLo.push(archSpandrel());

  // Passage arch surround: dressed jambs + imposts below 3.04, curved archivolt + stepped keystone above
  for (const s of [-1, 1]) {
    const zIn = s * A.z, zOut = s * (A.z + 0.22), za = Math.min(zIn, zOut), zb = Math.max(zIn, zOut);
    B.trimLo.push(wallBox('E', za, zb, 0.62, A.spring, -0.025, 0.052));
    for (let y = 0.90; y < A.spring - 0.15; y += 0.36) B.trimLo.push(wallBox('E', za, zb, y, y + 0.32, 0.038, 0.058));
    B.trimLo.push(
      wallBox('E', za - 0.03, zb + 0.03, A.spring - 0.10, A.spring - 0.02, 0, 0.075),
      wallBox('E', za - 0.05, zb + 0.05, A.spring - 0.02, A.spring + 0.05, 0, 0.095),
    );
  }
  B.trimHi.push(
    archMolding(A.z, A.h - A.spring, A.z + 0.22, A.h - A.spring + 0.20, 0.085),
    archMolding(A.z + 0.16, A.h - A.spring + 0.14, A.z + 0.24, A.h - A.spring + 0.22, 0.11),
  );
  const ks = new THREE.Shape([[-0.13, 3.92], [0.13, 3.92], [0.20, 4.35], [-0.20, 4.35]].map((p) => new THREE.Vector2(...p)));
  const kg = new THREE.ExtrudeGeometry(ks, {
    depth: 0.145, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2,
  });
  kg.rotateY(-Math.PI / 2).translate(x1, 0, 0);
  const kp = kg.attributes.position, kuv = kg.attributes.uv;
  for (let i = 0; i < kp.count; i++) kuv.setXY(i, kp.getZ(i) * 0.5, kp.getY(i) * 0.5);
  B.trimHi.push(kg, wallBox('E', -0.22, 0.22, 4.34, 4.39, 0, 0.16));

  // String course (stucco belt ~16 cm at y = 4.00..4.16) stopping cleanly at the passage archivolt
  const addBelt = (wall, a, b) => {
    B.trimHi.push(
      wallBox(wall, a, b, 3.99, 4.03, 0, 0.058),
      wallBox(wall, a, b, 4.03, 4.13, 0, 0.078),
      wallBox(wall, a, b, 4.13, 4.17, 0, 0.095),
    );
  };
  addBelt('N', x0, x1); addBelt('S', x0, x1);
  addBelt('E', z0, -1.25); addBelt('E', 1.25, z1);

  for (const [wall, u] of [['N', x1 - 0.14], ['S', x1 - 0.14], ['E', z0 + 0.14], ['E', z1 - 0.14]]) {
    B.trimLo.push(wallBox(wall, u - 0.14, u + 0.14, 0.62, BAND, 0, 0.032));
    B.trimHi.push(wallBox(wall, u - 0.14, u + 0.14, BAND, 11.96, 0, 0.038));
  }

  addWindows(scene, windows, cellars, B);
  addEntrance(scene, K, mats, B);
  addRoofAndPipes(scene, mats, B);
  addUpperProps(scene, mats, B);
  addBrickPatches(scene, brickPatch, M);
  addSignsAndMarks(scene, K);

  // Merge every bucket into one draw call per material
  merge(B.wallLo, ochreLo, scene);
  merge(B.wallHi, ochreHi, scene);
  merge(B.plinth, M.stone, scene);
  merge(B.trimLo, trimLo, scene);
  merge(B.trimHi, trimHi, scene);
  merge(B.woodLo, woodLo, scene);
  merge(B.woodHi, woodHi, scene);
  merge(B.ironLo, M.iron, scene);
  merge(B.ironHi, ironHi, scene);
  merge(B.zincLo, zincLo, scene);
  merge(B.zincHi, zincHi, scene);
  const gm = merge(B.glass.map(plain), new THREE.MeshStandardMaterial({
    color: 0x526b80, roughness: 0.03, metalness: 0.38, transparent: true, opacity: 0.42, depthWrite: false,
  }), scene);
  gm.castShadow = false; gm.receiveShadow = false;
}
