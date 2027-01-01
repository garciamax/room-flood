// The stone and the tiles of the washroom, worked out point by point: colour, shine and relief.
import * as THREE from 'three';
import { LITE } from '../../device.js';

// Noise that repeats after n cells, so that the pictures do too.
const hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const noise = (u, v, n, s) => {
  const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j;
  const a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), at = (p, q) => hash((p % n + n) % n, (q % n + n) % n, s);
  const lo = at(i, j) * (1 - a) + at(i + 1, j) * a, hi = at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a;
  return lo * (1 - b) + hi * b;
};
const cloud = (u, v, n, s) => noise(u, v, n, s) * 0.5 + noise(u, v, n * 2, s + 1) * 0.27 + noise(u, v, n * 4, s + 2) * 0.15 + noise(u, v, n * 8, s + 3) * 0.08;
const mix = (a, b, t) => a.map((c, i) => c + (b[i] - c) * t);
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// at(x, y) in metres gives [colour 0 to 255, roughness, height in metres]; w by h metres are drawn and repeated.
function surface(an, w, h, fine, at) {
  const W = LITE ? fine / 2 : fine, H = Math.round((W * h) / w), up = new Float32Array(W * H);
  const col = new Uint8Array(W * H * 4), arm = new Uint8Array(W * H * 4), nor = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, q = i * 4, [c, rough, high] = at(((x + 0.5) / W) * w, ((y + 0.5) / H) * h);
    up[i] = high; for (let k = 0; k < 3; k++) col[q + k] = Math.min(255, Math.max(0, c[k]));
    arm[q] = col[q + 3] = arm[q + 3] = nor[q + 3] = 255; arm[q + 1] = rough * 255;
  }
  const s = W / w / 2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const q = (y * W + x) * 4, dx = (up[y * W + ((x + W - 1) % W)] - up[y * W + ((x + 1) % W)]) * s;
    const dy = (up[((y + H - 1) % H) * W + x] - up[((y + 1) % H) * W + x]) * s, l = Math.hypot(dx, dy, 1);
    nor[q] = (dx / l) * 127 + 128; nor[q + 1] = (dy / l) * 127 + 128; nor[q + 2] = 127 / l + 128;
  }
  const [map, normalMap, roughnessMap] = [col, nor, arm].map((a, i) => {
    const t = new THREE.DataTexture(a, W, H); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
    t.anisotropy = Math.min(8, an); t.repeat.set(1 / w, 1 / h); if (!i) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
  });
  return { map, normalMap, roughnessMap, roughness: 1, metalness: 0 };
}

// Tiles of a by b metres, every other row moved by half. Returns how far inside the tile, and a number of its own.
const tiled = (x, y, a, b, shift, nx, ny) => {
  const r = Math.floor(y / b), u = x / a + (r % 2) * shift, c = Math.floor(u);
  const e = Math.min((u - c) * a, (1 - u + c) * a, y - r * b, (r + 1) * b - y);
  return [e, hash((c % nx + nx) % nx, r % ny, 5)];
};

// Large dark slate-blue tiles, polished.
export const floorTiles = (an) => surface(an, 1.2, 1.2, 1024, (x, y) => {
  const [e, own] = tiled(x, y, 0.6, 0.3, 0.5, 2, 4), t = step(0.0012, 0.0032, e), c = cloud(x / 1.2, y / 1.2, 5, 11);
  const stone = mix([26, 33, 52], [46, 57, 82], c * 0.9 + own * 0.35 - 0.15);
  return [mix([16, 20, 32], stone, t), 0.75 + (0.12 + c * 0.12 - 0.75) * t, t * 0.0012 + (own - 0.5) * 0.0001];
});
// The shower: tall glazed tiles in a strong blue.
export const blueTiles = (an) => surface(an, 1.2, 1.2, 768, (x, y) => {
  const [e, own] = tiled(x, y, 0.6, 1.2, 0, 2, 1), t = step(0.001, 0.003, e), c = cloud(x / 1.2, y / 1.2, 3, 31);
  return [mix([12, 32, 84], mix([10, 92, 196], [26, 128, 232], c + own * 0.2 - 0.1), t), 0.6 + (0.1 + c * 0.06 - 0.6) * t, t * 0.001 + c * 0.0006];
});
// The pale strip in its middle, finely ribbed across.
export const ribbedTiles = (an) => surface(an, 0.6, 0.6, 768, (x, y) => {
  const e = Math.min(x, 0.6 - x, y, 0.6 - y), t = step(0.001, 0.003, e), r = Math.sin((y / 0.02) * Math.PI * 2);
  return [mix([150, 150, 190], mix([206, 208, 240], [226, 228, 250], r * 0.5 + 0.5), t), 0.28, t * 0.001 + r * 0.0011 * t];
});
// The sunny wall: white tiles with waves pressed into them.
export const waveTiles = (an) => surface(an, 1.2, 0.6, 1024, (x, y) => {
  const [e] = tiled(x, y, 0.6, 0.3, 0, 2, 2), t = step(0.0006, 0.002, e), p = Math.PI * 2;
  const bend = Math.sin((x / 0.6) * p) * 0.5 + Math.sin((x / 0.3) * p + 1.3) * 0.22, w = Math.sin((y / 0.05) * p + bend * 2.6);
  return [mix([196, 194, 204], [238, 236, 242], t), 0.34, t * 0.0008 + w * 0.0017];
});
// Plain white tiles along its foot.
export const whiteTiles = (an) => surface(an, 0.8, 0.5, 512, (x, y) => {
  const [e, own] = tiled(x, y, 0.4, 0.25, 0, 2, 2), t = step(0.001, 0.003, e);
  return [mix([170, 172, 186], mix([228, 229, 238], [240, 241, 247], own), t), 0.6 - 0.45 * t, t * 0.0012];
});

// A vein lies where warped noise crosses its middle; `thin` says how sharply.
const vein = (u, v, n, s, thin, warp = 0.16) => {
  const a = u + (cloud(u, v, 3, s + 20) - 0.5) * warp * 2, b = v + (cloud(u, v, 3, s + 40) - 0.5) * warp * 2;
  return Math.max(0, 1 - Math.abs(cloud(a, b, n, s) - 0.5) * thin) ** 2 * step(0.38, 0.62, noise(u, v, 4, s + 60));
};
// White marble with veins of gold.
export const whiteMarble = (an) => surface(an, 1.6, 1.6, 768, (x, y) => {
  const u = x / 1.6, v = y / 1.6, c = cloud(u, v, 3, 71), g = vein(u, v, 2, 73, 48), s = vein(u, v, 3, 91, 16);
  return [mix(mix(mix([224, 222, 238], [246, 244, 250], c), [178, 178, 204], s * 0.5), [188, 132, 62], g * 0.9), 0.14 + g * 0.1, 0];
});
// Black marble with white ones, for the slab.
export const blackMarble = (an) => surface(an, 1, 1, 1024, (x, y) => {
  const c = cloud(x, y, 4, 131), a = vein(x, y, 3, 133, 52, 0.2), b = vein(x, y, 5, 151, 42, 0.14);
  return [mix(mix([14, 15, 24], [34, 36, 54], c), [224, 226, 240], Math.min(1, a * 0.9 + b * 0.45)), 0.1 + a * 0.08, 0];
});
