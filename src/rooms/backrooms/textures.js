// Procedural Backrooms Level 0 textures: iconic mono-yellow patterned wallpaper, moist commercial
// loop carpet with damp patches, water-stained acoustic drop-ceiling tiles, and glowing EXIT sign.
import * as THREE from 'three';
import { random } from '../../shapes.js';
import { picture } from '../../toys.js';

const wrap = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

// Classic Level 0 mono-yellow wallpaper: vertical damask arrow/chevron stripes, seams, subtle grime.
// Covers 2.0 m x 2.0 m in world space when used with box scale 0.5.
export function wallpaperTexture(lite) {
  const N = lite ? 512 : 1024, rnd = random(701);
  return wrap(picture(N, N, (g) => {
    g.fillStyle = '#c8b464';
    g.fillRect(0, 0, N, N);

    // Subtle vertical tonal variation and ageing mottling
    for (let i = 0; i < 180; i++) {
      const x = rnd(0, N), y = rnd(0, N), r = rnd(N * 0.04, N * 0.18);
      const a = rnd(0.015, 0.045);
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, rnd() > 0.45 ? `rgba(130,108,42,${a})` : `rgba(222,208,136,${a})`);
      grad.addColorStop(1, 'rgba(130,108,42,0)');
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // Repeating vertical damask/chevron stripes (16 columns across 2 m = 12.5 cm repeat)
    const cols = 16, cw = N / cols, rows = 32, rh = N / rows;
    for (let c = 0; c < cols; c++) {
      const x0 = c * cw, cx = x0 + cw * 0.5;
      // Alternating subtle light/dark vertical bands
      g.fillStyle = c % 2 === 0 ? 'rgba(218,204,132,0.16)' : 'rgba(154,134,58,0.14)';
      g.fillRect(x0, 0, cw, N);

      // Fine vertical pinstripes flanking each column
      g.fillStyle = 'rgba(146,126,52,0.22)';
      g.fillRect(x0 + cw * 0.08, 0, Math.max(1, N / 512), N);
      g.fillRect(x0 + cw * 0.92, 0, Math.max(1, N / 512), N);

      // Iconic subtle Backrooms chevron/arrow-dot vertical motif
      g.strokeStyle = 'rgba(148,128,50,0.34)';
      g.lineWidth = Math.max(1.2, N / 420);
      g.fillStyle = 'rgba(156,136,56,0.28)';
      for (let r = 0; r < rows; r++) {
        const y = (r + (c % 2) * 0.5) * rh;
        const w = cw * 0.28, h = rh * 0.36;
        g.beginPath();
        g.moveTo(cx - w, y + h);
        g.lineTo(cx, y - h * 0.5);
        g.lineTo(cx + w, y + h);
        g.stroke();

        // Small vertical stem / dot inside the chevron
        g.fillRect(cx - cw * 0.055, y + h * 0.15, cw * 0.11, rh * 0.22);
      }
    }

    // Subtle vertical wallpaper sheet seams every 0.5 m (4 per tile)
    g.fillStyle = 'rgba(110,92,38,0.28)';
    for (let s = 0; s < 4; s++) {
      g.fillRect(s * (N / 4), 0, Math.max(1.5, N / 380), N);
      g.fillStyle = 'rgba(232,220,152,0.14)';
      g.fillRect(s * (N / 4) + Math.max(1.5, N / 380), 0, Math.max(1, N / 512), N);
      g.fillStyle = 'rgba(110,92,38,0.28)';
    }

    // Fine paper grain
    for (let i = 0; i < (lite ? 4500 : 12000); i++) {
      const k = rnd() > 0.5 ? 235 : 95;
      g.fillStyle = `rgba(${k},${k - 18},${k - 55},0.05)`;
      g.fillRect(rnd(0, N), rnd(0, N), 2, 2);
    }
  }));
}

// Damp mustard-tan commercial loop-pile office carpet with subtle 0.6 m tile seams and moisture stains.
// Covers 2.4 m x 2.4 m when used with box scale 1 / 2.4.
export function carpetTexture(lite) {
  const N = lite ? 512 : 1024, rnd = random(709);
  return wrap(picture(N, N, (g) => {
    g.fillStyle = '#7e6f3d';
    g.fillRect(0, 0, N, N);

    // Commercial carpet tile grid (4x4 = 0.6 m tiles) with subtle alternating nap direction
    const tiles = 4, ts = N / tiles;
    for (let j = 0; j < tiles; j++) for (let i = 0; i < tiles; i++) {
      const d = ((i + j) % 2 ? 4 : -4) + rnd(-3, 3);
      g.fillStyle = `rgb(${126 + d},${111 + d},${61 + d * 0.7})`;
      g.fillRect(i * ts, j * ts, ts, ts);
    }

    // Damp blotches & water-stained patches (seamless-ish soft blobs)
    for (let i = 0; i < 48; i++) {
      const x = rnd(0, N), y = rnd(0, N), r = rnd(N * 0.05, N * 0.24);
      const dark = rnd() > 0.2, a = rnd(0.06, 0.2);
      for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) {
        if (x + ox + r < 0 || x + ox - r > N || y + oy + r < 0 || y + oy - r > N) continue;
        const grad = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        grad.addColorStop(0, dark ? `rgba(62,50,20,${a})` : `rgba(156,140,84,${a * 0.65})`);
        grad.addColorStop(1, 'rgba(62,50,20,0)');
        g.fillStyle = grad;
        g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }

    // Fine looped commercial carpet weave
    const step = lite ? 4 : 3;
    for (let y = 0; y < N; y += step) {
      g.fillStyle = y % (step * 2) === 0 ? 'rgba(54,44,18,0.14)' : 'rgba(176,158,98,0.09)';
      g.fillRect(0, y, N, 1);
    }
    for (let i = 0; i < (lite ? 9000 : 28000); i++) {
      const bright = rnd() > 0.52;
      g.fillStyle = bright ? 'rgba(174,158,100,0.15)' : 'rgba(56,45,18,0.18)';
      g.fillRect(rnd(0, N), rnd(0, N), 2, 2);
    }

    // Subtle carpet tile seam lines
    g.strokeStyle = 'rgba(58,48,20,0.26)';
    g.lineWidth = Math.max(1, N / 700);
    for (let k = 0; k < tiles; k++) {
      g.beginPath(); g.moveTo(k * ts, 0); g.lineTo(k * ts, N); g.stroke();
      g.beginPath(); g.moveTo(0, k * ts); g.lineTo(N, k * ts); g.stroke();
    }
  }));
}

// Mineral-fiber acoustic drop-ceiling tiles with pin-fissures and realistic water-stain rings.
// Covers 2.4 m x 2.4 m (2 x 4 grid of 1.2 m x 0.6 m tiles).
export function ceilingTileTexture(lite) {
  const N = lite ? 512 : 1024, rnd = random(719);
  return wrap(picture(N, N, (g) => {
    const nx = 2, nz = 4, tw = N / nx, th = N / nz;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x0 = i * tw, y0 = j * th, k = rnd(-6, 5);
      g.fillStyle = `rgb(${198 + k},${192 + k},${158 + k})`;
      g.fillRect(x0, y0, tw, th);

      // Subtle yellowed vignette along tile borders
      g.strokeStyle = 'rgba(138,128,88,0.35)';
      g.lineWidth = Math.max(4, N / 120);
      g.strokeRect(x0 + 2, y0 + 2, tw - 4, th - 4);

      // Occasional brown water-stain rings on some tiles
      if ((i + j * 2) % 3 === 1) {
        const sx = x0 + rnd(tw * 0.25, tw * 0.75), sy = y0 + rnd(th * 0.25, th * 0.75);
        const sr = rnd(th * 0.22, th * 0.42);
        const grad = g.createRadialGradient(sx, sy, sr * 0.2, sx, sy, sr);
        grad.addColorStop(0, 'rgba(128,104,54,0.22)');
        grad.addColorStop(0.78, 'rgba(116,90,42,0.32)');
        grad.addColorStop(1, 'rgba(116,90,42,0)');
        g.fillStyle = grad;
        g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill();
      }
    }

    // Acoustic pin-holes and mineral-fiber fissures
    for (let i = 0; i < (lite ? 5000 : 14000); i++) {
      g.fillStyle = rnd() > 0.35 ? 'rgba(92,84,58,0.24)' : 'rgba(240,236,214,0.18)';
      const w = rnd() > 0.8 ? rnd(3, 8) : 2;
      g.fillRect(rnd(0, N), rnd(0, N), w, 2);
    }

    // Dark recessed T-bar shadow lines
    g.strokeStyle = 'rgba(90,86,68,0.65)';
    g.lineWidth = Math.max(2, N / 240);
    for (let i = 0; i <= nx; i++) { g.beginPath(); g.moveTo(i * tw, 0); g.lineTo(i * tw, N); g.stroke(); }
    for (let j = 0; j <= nz; j++) { g.beginPath(); g.moveTo(0, j * th); g.lineTo(N, j * th); g.stroke(); }
  }));
}

// Single broken water-stained acoustic ceiling tile (no T-bar cross lines).
export function singleTileTexture() {
  const N = 256, rnd = random(733);
  return picture(N, N, (g) => {
    g.fillStyle = '#c4bc96';
    g.fillRect(0, 0, N, N);
    const grad = g.createRadialGradient(N * 0.45, N * 0.55, N * 0.08, N * 0.45, N * 0.55, N * 0.46);
    grad.addColorStop(0, 'rgba(116,90,42,0.34)');
    grad.addColorStop(0.75, 'rgba(104,78,34,0.42)');
    grad.addColorStop(1, 'rgba(104,78,34,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, N, N);
    for (let i = 0; i < 2400; i++) {
      g.fillStyle = rnd() > 0.35 ? 'rgba(84,76,52,0.28)' : 'rgba(235,230,204,0.18)';
      g.fillRect(rnd(0, N), rnd(0, N), rnd() > 0.8 ? rnd(2, 5) : 1.5, 1.5);
    }
    g.strokeStyle = 'rgba(92,82,56,0.5)';
    g.lineWidth = 4;
    g.strokeRect(2, 2, N - 4, N - 4);
  });
}

// Illuminated institutional red EXIT sign face.
export function exitSignTexture() {
  return picture(512, 220, (g, W, H) => {
    g.fillStyle = '#1d1614';
    g.fillRect(0, 0, W, H);
    const pad = 16;
    g.fillStyle = '#3c0b09';
    g.fillRect(pad, pad, W - pad * 2, H - pad * 2);
    g.strokeStyle = '#6c1b15';
    g.lineWidth = 6;
    g.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
    g.fillStyle = '#ff3624';
    g.shadowColor = '#ff2214';
    g.shadowBlur = 18;
    g.font = 'bold 142px Arial, Helvetica, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('EXIT', W / 2, H * 0.54);
  });
}
