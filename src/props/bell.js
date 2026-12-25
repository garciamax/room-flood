// A church bell of half a ton, 96 cm across, cast in bronze. Its clapper moves on its own when it hangs, see bell.js.
import * as THREE from 'three';
import { assemble, lathe, ring, stretch } from '../shapes.js';

const MID = 0.5, HANG = 0.76;                     // half its height, and where the clapper hangs inside
const band = (R, t, y, h) => ring(R, t, t).map(([x, z]) => [x, y + h / 2 - MID, z, t, h / 2, t]);

export default {
  mass: 520, rel: 8.8, make,
  parts: [...band(0.4, 0.075, 0, 0.28), ...band(0.285, 0.07, 0.28, 0.28), [0, 0.2, 0, 0.23, 0.14, 0.23], [0, 0.42, 0, 0.1, 0.08, 0.06]],
};

// Up the inside is out of sight, so the line starts there: down to the lip, and up the outside.
const WALL = [
  [0, 0.77], [0.15, 0.765], [0.22, 0.74], [0.24, 0.68], [0.258, 0.55], [0.292, 0.4], [0.335, 0.25], [0.375, 0.15],
  [0.4, 0.08], [0.445, 0.006], [0.46, 0], [0.474, 0.008], [0.48, 0.04], [0.468, 0.085], [0.43, 0.15], [0.375, 0.25],
  [0.325, 0.4], [0.288, 0.55], [0.268, 0.68], [0.258, 0.74], [0.235, 0.785], [0.19, 0.815], [0.12, 0.832], [0, 0.835],
];
const RIBS = [[0.449, 0.122, 0.006], [0.436, 0.14, 0.004], [0.327, 0.4, 0.004], [0.323, 0.412, 0.004], [0.271, 0.665, 0.005], [0.266, 0.7, 0.004], [0.262, 0.725, 0.005]];

async function make(K) {
  const bronze = await K.surf('rusty_metal_04', { map: null, color: 0x73603f, metalness: 0.9, normalScale: new THREE.Vector2(0.22, 0.22) }, { porous: 0 });
  const iron = K.std({ color: 0x35383a, roughness: 0.55, metalness: 0.75 }, { porous: 0.05 });
  const ribs = RIBS.map(([r, y, t]) => new THREE.TorusGeometry(r, t, 6, 64).rotateX(Math.PI / 2).translate(0, y, 0));
  // the loops on its head, by which it is bolted to the beam
  const loops = [0, 1, 2, 3].map((i) => {
    const g = new THREE.TorusGeometry(0.062, 0.02, 10, 20).scale(1, 1.05, 1);
    return g.translate(i % 2 ? 0.055 : -0.055, 0.9, 0).rotateY(i < 2 ? 0 : Math.PI / 2);
  });
  const block = new THREE.CylinderGeometry(0.035, 0.05, 0.18, 16).translate(0, 0.91, 0);
  const bell = assemble([bronze, stretch(lathe(WALL, 72), 4, 1), ...ribs, ...loops, block]);
  const tongue = assemble([iron,
    new THREE.CylinderGeometry(0.016, 0.024, 0.6, 12).translate(0, -0.31, 0),
    new THREE.SphereGeometry(0.078, 24, 16).translate(0, -0.655, 0),
    new THREE.CylinderGeometry(0.026, 0.02, 0.05, 12).translate(0, -0.73, 0),
  ]);
  tongue.name = 'clapper'; tongue.position.y = HANG; bell.add(tongue);
  return bell;
}
