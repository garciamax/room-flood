// Parts that toys are made of: rounded blocks, wheels, cut-out sides, printed labels, letter cubes and bricks.
// Models look along +x, y up from the floor, in metres.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { lathe, painted, plain } from './shapes.js';

export const block = (x0, x1, y0, y1, z0, z1, r = 0.004) =>
  new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 2, r)
    .translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);

// Collision parts from the same six numbers. mid: the middle of the whole model.
export const parts = (mid, ...rows) => rows.map(([a, b, c, d, e, f]) =>
  [(a + b) / 2 - mid[0], (c + d) / 2 - mid[1], (e + f) / 2 - mid[2], (b - a) / 2, (d - c) / 2, (f - e) / 2]);

// Round things: lying across (axis z), lying along (axis x), standing, or between two points.
export const across = (r, w, x, y, z, n = 24) =>
  new THREE.CylinderGeometry(r, r, w, n).rotateX(Math.PI / 2).translate(x, y, z);
export const along = (r, l, x, y, z, n = 24, r2 = r) =>
  new THREE.CylinderGeometry(r, r2, l, n).rotateZ(-Math.PI / 2).translate(x, y, z);
export const upright = (r, h, x, y, z, n = 24, r2 = r) =>
  new THREE.CylinderGeometry(r2, r, h, n).translate(x, y, z);
export const rod = (r, from, to, n = 8) => {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), d = b.clone().sub(a);
  const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize());
  const m = a.add(b).multiplyScalar(0.5);
  return new THREE.CylinderGeometry(r, r, d.length(), n).applyQuaternion(q).translate(m.x, m.y, m.z);
};
export const bead = (r, x, y, z, [a, b, c] = [1, 1, 1], n = 20) =>
  new THREE.SphereGeometry(r, n, Math.round(n * 0.7)).scale(a, b, c).translate(x, y, z);

// A side cut from a board: corners [x, y] anticlockwise, from z0 to z1.
export const cut = (points, z0, z1, bevel = 0.003) => {
  const shape = new THREE.Shape(points.map((p) => new THREE.Vector2(...p)));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: z1 - z0 - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelOffset: -bevel,
    bevelThickness: bevel, bevelSegments: 2,
  });
  return g.translate(0, 0, z0 + bevel);
};

// A round body along a line, thick and thin: points [x, y, z, radius] from one end to the other. End on a
// tiny radius to close it. flat: how wide it is across, against its height.
export const swept = (points, seg = 48, n = 20, flat = 1) => {
  const line = (list) => new THREE.CatmullRomCurve3(list, false, 'centripetal');
  const path = line(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const thick = new THREE.CatmullRomCurve3(points.map((p, i) => new THREE.Vector3(i, p[3], 0)), false, 'catmullrom', 0.3);
  const g = new THREE.TubeGeometry(path, seg, 1, n), p = g.attributes.position, m = n + 1;
  for (let i = 0; i <= seg; i++) {
    const o = path.getPointAt(i / seg), r = Math.max(0.0005, thick.getPoint(path.getUtoTmapping(i / seg)).y);
    for (let k = i * m; k < (i + 1) * m; k++) {
      p.setXYZ(k, o.x + (p.getX(k) - o.x) * r, o.y + (p.getY(k) - o.y) * r, o.z + (p.getZ(k) - o.z) * r * flat);
    }
  }
  g.computeVertexNormals(); const q = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {                 // no seam where the ring closes
    a.fromBufferAttribute(q, i * m).add(b.fromBufferAttribute(q, i * m + n)).normalize();
    q.setXYZ(i * m, a.x, a.y, a.z); q.setXYZ(i * m + n, a.x, a.y, a.z);
  }
  return g;
};

// A tyre with treads, and the hub in it. s: which side is out, 1 or -1.
export const tyre = (r, w, x, y, z) => {
  const k = r * 0.62, e = w / 2, list = [lathe([
    [k, -e], [r * 0.9, -e], [r * 0.975, -e * 0.7], [r * 0.975, e * 0.7], [r * 0.9, e], [k, e], [k, -e],
  ], 28)];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    list.push(new THREE.BoxGeometry(r * 0.06, w * 0.8, r * 0.17).translate(r * 0.97, 0, 0).rotateY(a));
  }
  return list.map((g) => g.rotateX(Math.PI / 2).translate(x, y, z));
};
export const hub = (r, w, x, y, z, s) => [
  across(r * 0.63, w * 0.7, x, y, z), across(r * 0.26, w * 0.2, x, y, z + s * w * 0.4, 16),
  ...Array.from({ length: 5 }, (_, i) => (i * Math.PI * 2) / 5).map((a) =>
    across(r * 0.07, w * 0.12, x + Math.cos(a) * r * 0.43, y + Math.sin(a) * r * 0.43, z + s * w * 0.36, 8)),
];
// Rows for painted(): wheels at every x, on both sides.
export const wheels = (r, w, xs, z, rubber, rim) => {
  const both = xs.flatMap((x) => [-1, 1].map((s) => [r, w, x, r, s * z, s]));
  return [[rubber, ...both.flatMap((a) => tyre(...a))], [rim, ...both.flatMap((a) => hub(...a))]];
};

// Pale birch plywood: the scan is much darker than the wood of children's furniture.
export const birch = (K, more = {}) =>
  K.surf('plywood', { color: new THREE.Color(1.9, 1.95, 1.95), roughness: 0.65, ...more }, { porous: 0.35 });

// --- pictures. draw(g, width, height) paints on a canvas
export function picture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export const write = (g, text, x, y, size, ink, font = 'Arial Rounded MT Bold, Arial, sans-serif') => {
  g.fillStyle = ink; g.font = `bold ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, x, y);
};
// A sticker, facing +z.
export function sticker(K, w, h, map) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), K.std({ map, roughness: 0.4 }, { porous: 0 }));
  m.receiveShadow = true; return m;
}

// A wooden letter cube. letters: six of them, one for each face.
export const CUBE = 0.046;
export function letterCube(K, { paper, ink, frame }, letters) {
  const N = K.LITE ? 64 : 128, map = picture(N * 3, N * 2, (g) => {
    [...letters].forEach((c, i) => {
      const x = (i % 3) * N, y = ((i / 3) | 0) * N; g.save(); g.translate(x, y); g.scale(N / 128, N / 128);
      g.fillStyle = paper; g.fillRect(0, 0, 128, 128);
      for (let k = 0; k < 26; k++) {                // the grain
        g.fillStyle = `rgba(90,50,10,${0.02 + 0.05 * ((k * 0.618) % 1)})`;
        g.fillRect(0, (k * 47) % 128, 128, 1 + (k % 3));
      }
      g.strokeStyle = frame; g.lineWidth = 7; g.strokeRect(15, 15, 98, 98);
      write(g, c, 64, 69, 78, ink); g.restore();
    });
  });
  const g = plain(new RoundedBoxGeometry(CUBE, CUBE, CUBE, 3, 0.0035)), uv = g.attributes.uv, n = uv.count / 6;
  for (let i = 0; i < uv.count; i++) {
    const f = Math.floor(i / n), u = Math.min(1, Math.max(0, uv.getX(i))), v = Math.min(1, Math.max(0, uv.getY(i)));
    uv.setXY(i, ((f % 3) + u) / 3, 1 - (((f / 3) | 0) + 1 - v) / 2);
  }
  const m = new THREE.Mesh(g, K.std({ map, roughness: 0.5 }, { porous: 0.3 }));
  m.castShadow = m.receiveShadow = true; return new THREE.Group().add(m);
}
export const cube = (look, letters) => ({ mass: 0.056, rel: 0.6, make: (K) => letterCube(K, look, letters) });

// A large plastic building brick with two rows of four studs, 13 cm long.
export const BRICK = { x: 0.064, z: 0.032, h: 0.058, stud: 0.009 };
export const brick = (color) => ({
  mass: 0.07, rel: 0.45, make: (K) => {
    const { x, z, h, stud } = BRICK, list = [block(-x, x, 0, h, -z, z, 0.002)];
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      list.push(upright(0.0095, stud + 0.002, (i - 1.5) * 0.032, h + stud / 2 - 0.001, s * 0.016, 20));
    }
    return painted(K, [[color, list]], { roughness: 0.22 });
  },
  // without the studs, which sink into the brick on top
  parts: parts([0, (BRICK.h + BRICK.stud) / 2, 0], [-BRICK.x, BRICK.x, 0, BRICK.h, -BRICK.z, BRICK.z]),
});
