// Windows, cellar grates, sills, stucco surrounds, grilles and interiors for the archway courtyard.
import * as THREE from 'three';
import { merge, plain } from '../../shapes.js';
import { picture } from '../../toys.js';

// World-scaled box geometry so stucco/stone UVs keep uniform scale across all trims.
export function uvBox(x0, x1, y0, y1, z0, z1, s = 0.5) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + cx, y = p.getY(i) + cy, z = p.getZ(i) + cz;
    if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, x * s, z * s);
    else if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, z * s, y * s);
    else uv.setXY(i, x * s, y * s);
  }
  return g.translate(cx, cy, cz);
}

// Convert wall-local coords (u along wall, y up, d outward into yard) to world geometry.
export function wallBox(wall, u0, u1, y0, y1, d0, d1, s = 0.5) {
  if (wall === 'N') return uvBox(u0, u1, y0, y1, -4.8 + d0, -4.8 + d1, s);
  if (wall === 'S') return uvBox(u0, u1, y0, y1, 4.8 - d1, 4.8 - d0, s);
  return uvBox(1.6 - d1, 1.6 - d0, y0, y1, u0, u1, s);
}

// Wall-local plane facing into the yard, positioned at depth d, with optional UV atlas tile.
function wallPane(wall, u0, u1, y0, y1, d, tile = null) {
  const w = u1 - u0, h = y1 - y0, um = (u0 + u1) / 2, ym = (y0 + y1) / 2;
  const g = new THREE.PlaneGeometry(w, h);
  if (tile) {
    const [tx, ty, cols, rows] = tile, uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (tx + uv.getX(i)) / cols, 1 - (ty + 1 - uv.getY(i)) / rows);
    }
  }
  if (wall === 'N') return g.translate(um, ym, -4.8 + d);
  if (wall === 'S') return g.rotateY(Math.PI).translate(um, ym, 4.8 - d);
  return g.rotateY(-Math.PI / 2).translate(1.6 - d, ym, um);
}

// 4x2 atlas of dark rooms, curtains, blinds, stairwell, and warm lit flats.
function interiorAtlas() {
  return picture(1024, 512, (g) => {
    const cw = 256, ch = 256;
    const cell = (col, row, fn) => {
      g.save(); g.translate(col * cw, row * ch);
      g.beginPath(); g.rect(0, 0, cw, ch); g.clip();
      fn(cw, ch); g.restore();
    };
    cell(0, 0, (w, h) => {
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#161c22'); bg.addColorStop(1, '#090c0f');
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(222,218,204,0.52)';
      g.beginPath(); g.moveTo(w * 0.46, 0); g.lineTo(w, 0); g.lineTo(w, h);
      g.quadraticCurveTo(w * 0.72, h * 0.6, w * 0.56, 0); g.fill();
      for (let i = 0; i < 6; i++) {
        g.fillStyle = 'rgba(255,250,238,0.16)'; g.fillRect(w * 0.56 + i * 18, 0, 7, h);
      }
    });
    cell(1, 0, (w, h) => {
      g.fillStyle = '#11161b'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#3f352e'; g.fillRect(0, 0, w * 0.25, h); g.fillRect(w * 0.75, 0, w * 0.25, h);
      g.fillStyle = 'rgba(224,218,206,0.24)'; g.fillRect(w * 0.25, 0, w * 0.50, h);
      g.fillStyle = '#1e2f1d'; g.beginPath(); g.arc(w * 0.5, h * 0.80, 28, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#683826'; g.fillRect(w * 0.43, h * 0.87, w * 0.14, h * 0.13);
    });
    cell(2, 0, (w, h) => {
      g.fillStyle = '#181d22'; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(218,212,198,0.44)'; g.fillRect(0, 0, w, h);
      for (let x = 8; x < w; x += 22) { g.fillStyle = 'rgba(38,42,46,0.16)'; g.fillRect(x, 0, 8, h); }
      g.fillStyle = 'rgba(24,22,20,0.42)'; g.fillRect(w * 0.15, h * 0.62, w * 0.7, h * 0.38);
    });
    cell(3, 0, (w, h) => {
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#363d3a'); bg.addColorStop(0.6, '#262d2a'); bg.addColorStop(1, '#1a201d');
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(18,22,20,0.55)'; g.lineWidth = 10;
      g.beginPath(); g.moveTo(0, h * 0.78); g.lineTo(w, h * 0.36); g.stroke();
    });
    cell(0, 1, (w, h) => {
      g.fillStyle = '#101519'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#c8c3b6'; g.fillRect(0, 0, w, h * 0.56);
      for (let y = 6; y < h * 0.56; y += 11) { g.fillStyle = 'rgba(30,32,36,0.34)'; g.fillRect(0, y, w, 3); }
    });
    cell(1, 1, (w, h) => {
      g.fillStyle = '#0e1216'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#1d1f1c'; g.fillRect(w * 0.12, h * 0.1, w * 0.76, h * 0.8);
      g.fillStyle = '#090b0e'; g.fillRect(w * 0.36, h * 0.25, w * 0.28, h * 0.65);
    });
    cell(2, 1, (w, h) => {
      const rg = g.createRadialGradient(w * 0.5, h * 0.36, 12, w * 0.5, h * 0.44, w * 0.76);
      rg.addColorStop(0, '#ffe6ad'); rg.addColorStop(0.45, '#e8a856'); rg.addColorStop(1, '#78441e');
      g.fillStyle = rg; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(72,42,24,0.74)'; g.fillRect(0, 0, w * 0.23, h); g.fillRect(w * 0.77, 0, w * 0.23, h);
      g.fillStyle = '#fff5d8'; g.beginPath(); g.arc(w * 0.5, h * 0.24, 17, 0, Math.PI * 2); g.fill();
    });
    cell(3, 1, (w, h) => {
      const rg = g.createRadialGradient(w * 0.45, h * 0.45, 16, w * 0.5, h * 0.5, w * 0.72);
      rg.addColorStop(0, '#ffe0a2'); rg.addColorStop(0.55, '#d69246'); rg.addColorStop(1, '#663a1a');
      g.fillStyle = rg; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 20) { g.fillStyle = 'rgba(255,244,215,0.18)'; g.fillRect(x, 0, 9, h); }
      g.fillStyle = 'rgba(65,36,18,0.55)'; g.fillRect(0, h * 0.76, w, h * 0.24);
    });
  });
}

// Iron security grille for a ground-floor window (projects at most 0.055 m).
function addGrille(list, wall, u0, u1, y0, y1) {
  const d0 = 0.024, d1 = 0.054, r = 0.009, cols = 5, du = (u1 - u0) / (cols + 1);
  list.push(
    wallBox(wall, u0, u1, y0 + 0.02, y0 + 0.04, d0, d1),
    wallBox(wall, u0, u1, y1 - 0.04, y1 - 0.02, d0, d1),
    wallBox(wall, u0, u0 + 0.02, y0 + 0.02, y1 - 0.02, d0, d1),
    wallBox(wall, u1 - 0.02, u1, y0 + 0.02, y1 - 0.02, d0, d1),
  );
  const h1 = y0 + (y1 - y0) * 0.45, h2 = y1 - 0.24;
  list.push(
    wallBox(wall, u0, u1, h1 - 0.01, h1 + 0.01, d0, d1),
    wallBox(wall, u0, u1, h2 - 0.01, h2 + 0.01, d0, d1),
  );
  for (let i = 1; i <= cols; i++) {
    const u = u0 + i * du;
    list.push(wallBox(wall, u - r, u + r, y0 + 0.02, y1 - 0.02, d0 + 0.004, d1 - 0.004));
  }
  const ym = (h2 + y1 - 0.03) / 2, rh = (y1 - 0.04 - h2) * 0.34;
  for (let i = 0; i <= cols; i++) {
    const um = u0 + (i + 0.5) * du, rw = du * 0.28;
    list.push(
      wallBox(wall, um - rw, um + rw, ym - rh, ym - rh + 0.012, d0 + 0.004, d1 - 0.004),
      wallBox(wall, um - rw, um + rw, ym + rh - 0.012, ym + rh, d0 + 0.004, d1 - 0.004),
      wallBox(wall, um - rw, um - rw + 0.012, ym - rh, ym + rh, d0 + 0.004, d1 - 0.004),
      wallBox(wall, um + rw - 0.012, um + rw, ym - rh, ym + rh, d0 + 0.004, d1 - 0.004),
    );
  }
}

// Wooden casement sash with classic T-mullion, fortochka pane, and optional open vent.
function addSash(woodList, glassList, wall, u0, u1, y0, y1, opts = {}) {
  const f = 0.048, m = 0.026, dOut = -0.145, dIn = -0.195;
  const um = (u0 + u1) / 2, yh = opts.door ? y1 - 0.42 : y1 - (y1 - y0) * 0.30;
  woodList.push(
    wallBox(wall, u0, u0 + f, y0, y1, dIn, dOut),
    wallBox(wall, u1 - f, u1, y0, y1, dIn, dOut),
    wallBox(wall, u0, u1, y0, y0 + f, dIn, dOut),
    wallBox(wall, u0, u1, y1 - f, y1, dIn, dOut),
    wallBox(wall, u0 + f, u1 - f, yh - m / 2, yh + m / 2, dIn + 0.006, dOut),
  );
  if (opts.stair) {
    const y2 = y0 + (y1 - y0) * 0.34;
    woodList.push(
      wallBox(wall, u0 + f, u1 - f, y2 - m / 2, y2 + m / 2, dIn + 0.006, dOut),
      wallBox(wall, um - m / 2, um + m / 2, y0 + f, y1 - f, dIn + 0.006, dOut),
    );
  } else {
    woodList.push(
      wallBox(wall, um - m / 2, um + m / 2, y0 + f, yh, dIn + 0.006, dOut),
      wallBox(wall, um + 0.005, um + 0.035, yh, y1 - f, dIn + 0.008, dOut),
    );
    if (opts.door) woodList.push(wallBox(wall, u0 + f, u1 - f, y0 + f, y0 + 0.56, dIn + 0.01, dOut - 0.008));
  }
  const gd = dIn + 0.018;
  if (opts.open) {
    glassList.push(
      wallPane(wall, u0 + f, u1 - f, y0 + f, yh - m / 2, gd),
      wallPane(wall, u0 + f, um + 0.005, yh + m / 2, y1 - f, gd),
    );
    const fw = (u1 - f) - (um + 0.03), fh = (y1 - f) - (yh + m / 2);
    const fy = (yh + m / 2 + y1 - f) / 2, ang = 0.68, b = 0.024, hy = fh / 2;
    const place = (g) => {
      g.rotateY(ang);
      if (wall === 'N') g.translate(u1 - f, fy, -4.8 + dOut);
      else if (wall === 'S') g.rotateY(Math.PI).translate(u0 + f, fy, 4.8 - dOut);
      else g.rotateY(-Math.PI / 2).translate(1.6 - dOut, fy, u1 - f);
      return g;
    };
    woodList.push(
      place(uvBox(-fw, 0, hy - b, hy, -0.014, 0.014)),
      place(uvBox(-fw, 0, -hy, -hy + b, -0.014, 0.014)),
      place(uvBox(-fw, -fw + b, -hy, hy, -0.014, 0.014)),
      place(uvBox(-b, 0, -hy, hy, -0.014, 0.014)),
    );
    glassList.push(place(new THREE.PlaneGeometry(fw - 2 * b, fh - 2 * b).translate(-fw / 2, 0, 0)));
  } else {
    glassList.push(wallPane(wall, u0 + f, u1 - f, y0 + f, y1 - f, gd));
  }
}

export function addWindows(scene, windows, cellars, B) {
  const darkBack = [], litBack = [], darkVoid = [];
  for (const w of windows) {
    const { wall, u0, u1, y0, y1, floor, lit, open, stair, door } = w;
    const lo = y0 < 4.0, trim = lo ? B.trimLo : B.trimHi, wood = lo ? B.woodLo : B.woodHi;
    const cw = 0.085, td = lo ? 0.036 : 0.048, sd = lo ? 0.052 : 0.085;
    trim.push(
      wallBox(wall, u0, u0 + 0.015, y0, y1, -0.20, 0),
      wallBox(wall, u1 - 0.015, u1, y0, y1, -0.20, 0),
      wallBox(wall, u0, u1, y1 - 0.015, y1, -0.20, 0),
      wallBox(wall, u0 - cw, u0, y0, y1 + cw, 0, td),
      wallBox(wall, u1, u1 + cw, y0, y1 + cw, 0, td),
      wallBox(wall, u0 - cw, u1 + cw, y1, y1 + cw, 0, td + 0.01),
    );
    if (!door) {
      trim.push(wallBox(wall, u0 - cw - 0.03, u1 + cw + 0.03, y0 - 0.065, y0, -0.20, sd));
      if (!lo) {
        trim.push(
          wallBox(wall, u0 - 0.02, u0 + 0.06, y0 - 0.14, y0 - 0.065, 0, sd - 0.025),
          wallBox(wall, u1 - 0.06, u1 + 0.02, y0 - 0.14, y0 - 0.065, 0, sd - 0.025),
        );
      }
    }
    if (floor === 2 || floor === 3) {
      const capD = floor === 2 ? 0.115 : 0.085;
      trim.push(wallBox(wall, u0 - cw - 0.05, u1 + cw + 0.05, y1 + cw, y1 + cw + 0.075, 0, capD));
      if (floor === 2) {
        trim.push(wallBox(wall, u0 - cw - 0.02, u1 + cw + 0.02, y1 + cw + 0.075, y1 + cw + 0.125, 0, capD - 0.03));
      }
    }
    addSash(wood, B.glass, wall, u0, u1, y0, y1, { open, stair, door });
    if (lo) addGrille(B.ironLo, wall, u0, u1, y0, y1);
    const tile = lit ? [lit === 2 ? 3 : 2, 1, 4, 2]
      : stair ? [3, 0, 4, 2]
      : [w.cell % 4, Math.floor(w.cell / 4) % 2, 4, 2];
    (lit ? litBack : darkBack).push(wallPane(wall, u0, u1, y0, y1, -0.21, tile));
    darkVoid.push(wallBox(wall, u0 - 0.02, u1 + 0.02, y0 - 0.02, y1 + 0.02, -0.24, -0.22));
  }

  for (const c of cellars) {
    const { wall, u0, u1, y0, y1 } = c;
    B.plinth.push(
      wallBox(wall, u0 - 0.05, u1 + 0.05, y1, y1 + 0.055, 0, 0.05),
      wallBox(wall, u0 - 0.05, u0, y0, y1, 0, 0.045),
      wallBox(wall, u1, u1 + 0.05, y0, y1, 0, 0.045),
      wallBox(wall, u0 - 0.05, u1 + 0.05, y0 - 0.035, y0, -0.14, 0.05),
    );
    darkVoid.push(wallBox(wall, u0, u1, y0, y1, -0.18, -0.14));
    B.glass.push(wallPane(wall, u0 + 0.01, u1 - 0.01, y0 + 0.01, y1 - 0.01, -0.11));
    B.ironLo.push(wallBox(wall, u0, u1, (y0 + y1) / 2 - 0.008, (y0 + y1) / 2 + 0.008, -0.02, 0.01));
    for (let i = 1; i <= 4; i++) {
      const u = u0 + ((u1 - u0) * i) / 5;
      B.ironLo.push(wallBox(wall, u - 0.008, u + 0.008, y0, y1, -0.02, 0.01));
    }
  }

  const atlas = interiorAtlas();
  const matDark = new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.9, metalness: 0 });
  const matLit = new THREE.MeshStandardMaterial({
    map: atlas, emissiveMap: atlas, emissive: new THREE.Color(0xffc678), emissiveIntensity: 0.85, roughness: 0.7,
  });
  const matVoid = new THREE.MeshStandardMaterial({ color: 0x090b0d, roughness: 1 });
  merge(darkVoid, matVoid, scene);
  const dm = merge(darkBack, matDark, scene); dm.castShadow = false;
  if (litBack.length) { const lm = merge(litBack, matLit, scene); lm.castShadow = false; }
}
