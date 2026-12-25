// A euro pallet, 120 x 80 cm: five boards on three cross boards, nine blocks, and three boards underneath.
import { assemble, random } from '../shapes.js';
import { carpenter } from '../timber.js';

export default { mass: 21, rel: 0.48, make };

const L = 0.6, W = 0.4, T = 0.022;                  // half length, half width, how thick a board is

async function make(K) {
  const rnd = random(77231), { beam } = carpenter(rnd), list = [];
  const wood = await K.surf('rough_wood', { color: 0xd9c3a0 }, { porous: 0.6 });
  const board = (x0, x1, y, z, half) => list.push(beam(x0, x1, y, y + T, z - half, z + half));
  const rows = [[-W + 0.05, 0.05], [0, 0.0725], [W - 0.05, 0.05]], cols = [-L + 0.0725, 0, L - 0.0725];
  for (const [z, half] of rows) {
    board(-L, L, 0, z, half);
    for (const x of cols) list.push(beam(x - 0.0725, x + 0.0725, T, 0.1, z - half + 0.002, z + half - 0.002));
  }
  for (const x of cols) list.push(beam(x - 0.0725, x + 0.0725, 0.1, 0.1 + T, -W, W));
  for (const [z, half] of [[-0.3275, 0.0725], [-0.167, 0.05], [0, 0.0725], [0.167, 0.05], [0.3275, 0.0725]]) {
    const slip = rnd(-0.004, 0.004); board(-L + slip, L + slip, 0.1 + T, z, half);
  }
  return assemble([wood, ...list]);
}
