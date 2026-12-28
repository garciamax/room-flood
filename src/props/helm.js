// A ship's wheel of varnished wood, 1.24 m from handle to handle: eight turned spokes, a rim inlaid with brass, and a
// brass hub. It faces along z. The handle at the top has a brass collar: with it upright, the rudder is amidships.
import * as THREE from 'three';
import { assemble, lathe, stretch } from '../shapes.js';
import { across } from '../toys.js';

const RIM = 0.4, N = 8, TIP = 0.62;
const round = Array.from({ length: N }, (_, i) => (i * Math.PI * 2) / N);
const spots = (r, t, d) => round.map((a) => [Math.cos(a) * r, Math.sin(a) * r, 0, t, t, d]);
export default {
  mass: 20, rel: 0.95, make,
  parts: [[0, 0, 0, 0.1, 0.1, 0.055], ...spots(RIM, 0.09, 0.03), ...spots(0.56, 0.035, 0.02)],
};

// Turned on a lathe: [radius, distance from the hub]
const SPOKE = [
  [0.024, 0.08], [0.024, 0.115], [0.017, 0.125], [0.022, 0.137], [0.016, 0.15], [0.021, 0.21], [0.021, 0.25],
  [0.016, 0.31], [0.022, 0.323], [0.017, 0.335], [0.024, 0.345], [0.024, 0.455], [0.015, 0.462], [0.019, 0.475],
  [0.0135, 0.49], [0.0185, 0.545], [0.0205, 0.58], [0.017, 0.607], [0.008, 0.6185], [0.0005, TIP],
];
// A flat ring with soft edges, facing z.
const band = (r0, r1, d, seg = 72, e = 0.004) => lathe([
  [r0, -d + e], [r0 + e, -d], [r1 - e, -d], [r1, -d + e], [r1, d - e], [r1 - e, d], [r0 + e, d], [r0, d - e], [r0, -d + e],
], seg).rotateX(Math.PI / 2);

// The grain of the picture runs along u, and that of a spoke along its length.
const along = (g) => {
  const q = g.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, q.getY(i), q.getX(i));
  return g;
};

async function make(K) {
  const look = { color: new THREE.Color(1.15, 0.8, 0.6), roughness: 0.4 };
  const wood = await K.surf('dark_wood', look, { porous: 0.1 });
  const brass = K.std({ color: 0xd2a44c, roughness: 0.22, metalness: 1 }, { porous: 0 });
  const turned = round.map((a) => along(stretch(lathe(SPOKE, 18), 0.12, 0.9)).rotateZ(a));
  const rim = stretch(band(RIM - 0.052, RIM + 0.052, 0.027), 4, 0.3);
  const hub = stretch(band(0.03, 0.108, 0.036, 48), 1, 0.2);
  const metal = [band(RIM - 0.012, RIM + 0.012, 0.0285, 72, 0.001), across(0.074, 0.084, 0, 0, 0, 40)];
  metal.push(across(0.03, 0.12, 0, 0, 0, 6), new THREE.SphereGeometry(0.022, 20, 14).translate(0, 0, 0.058));
  metal.push(lathe([[0.0185, 0], [0.021, 0.002], [0.021, 0.016], [0.0185, 0.018]], 20).translate(0, 0.505, 0));
  for (const a of round) for (const s of [-1, 1]) for (const r of [RIM - 0.033, RIM + 0.033]) {
    metal.push(across(0.0055, 0.002, Math.cos(a) * r, Math.sin(a) * r, s * 0.0272, 10));
  }
  return assemble([wood, rim, hub, ...turned], [brass, ...metal]);
}
