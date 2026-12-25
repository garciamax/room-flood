// The loop of a toy railway, seen from above: a rectangle with round corners. Layouts, the train and the
// picture of the track all measure along it. TRAIN: { at: [x, z], half: [x, z], r, speed }

const QUARTER = Math.PI / 2;

export function rails({ at: [cx, cz], half: [a, b], r }) {
  const A = a - r, B = b - r, bend = QUARTER * r;
  const corners = [[A, B], [A, -B], [-A, -B], [-A, B]];
  const length = 4 * (A + B + bend);

  // The place s metres along, and which way a model that looks along +x has to turn there.
  const on = (s) => {
    s = ((s % length) + length) % length;
    for (let k = 0; ; k++) {
      const [px, pz] = corners[(k + 3) % 4], [qx, qz] = corners[k % 4], side = k % 2 ? 2 * B : 2 * A;
      const turn = k * QUARTER;
      if (s < side) {
        const x = px + Math.cos(turn) * s, z = pz - Math.sin(turn) * s;
        return { x: cx + x + Math.sin(turn) * r, z: cz + z + Math.cos(turn) * r, turn };
      }
      s -= side; const yaw = turn + s / r;
      if (s < bend || k === 3) {
        return { x: cx + qx + Math.sin(yaw) * r, z: cz + qz + Math.cos(yaw) * r, turn: yaw };
      }
      s -= bend;
    }
  };

  // How far along the loop the point nearest to x, z is.
  const near = (x, z) => {
    let best = 0, least = Infinity;
    const look = (s) => {
      const p = on(s), d = Math.hypot(p.x - x, p.z - z); if (d < least) { least = d; best = s; }
    };
    for (let s = 0; s < length; s += 0.02) look(s);
    for (let step = 0.01; step > 1e-5; step /= 2) for (const s of [best - step, best + step]) look(s);
    return best;
  };
  return { length, on, near };
}

// Rows for LAYOUT: a train with its front s metres along. cars: [prop, half its length, height of its middle]
export function standing(T, s, cars, gap = 0.02) {
  const path = rails(T);
  return cars.map(([name, half, y]) => {
    const p = path.on(s - half); s -= 2 * half + gap; return [name, [p.x, y, p.z], p.turn];
  });
}
