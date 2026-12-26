// A carpenter's wooden sawhorse, 86 cm long and 74 cm high.
import { assemble, legs, random } from '../shapes.js';
import { carpenter } from '../timber.js';

export default {
  mass: 7.5, rel: 0.56, low: 0.15, make,
  parts: [
    [0, 0.325, 0, 0.43, 0.045, 0.04],
    ...legs(0.32, 0.14, -0.025, 0.345, 0.03),
    [-0.32, -0.14, 0, 0.02, 0.03, 0.15],
    [0.32, -0.14, 0, 0.02, 0.03, 0.15],
  ],
};

async function make(K) {
  const { beam } = carpenter(random(53911));
  const wood = await K.surf('rough_wood', { color: 0xcfa978 }, { porous: 0.6 });
  const list = [beam(-0.43, 0.43, 0.65, 0.74, -0.04, 0.04, 1.3)];
  for (const sx of [-1, 1]) {
    const x = sx * 0.32;
    for (const sz of [-1, 1]) {
      const leg = beam(-0.028, 0.028, -0.355, 0.355, -0.022, 0.022, 1.3);
      leg.rotateX(-sz * 0.25).translate(x, 0.345, sz * 0.125);
      list.push(leg);
    }
    list.push(beam(x - 0.015, x + 0.015, 0.2, 0.26, -0.16, 0.16, 1.3));
  }
  return assemble([wood, ...list]);
}
