// The steel street gate in two leaves. The game turns the first leaf; the second follows through rotation._onChange.
import * as THREE from 'three';
import { merge, tinted } from '../../shapes.js';
import { across, along, upright, rod } from '../../toys.js';
import { DOOR } from '../../config.js';
import { addPassageThings, dye, iron, paintOf } from './passage.js';
export { addPassageThings } from './passage.js';

const W = 1.6, H = 3.2, T = 0.05, F = 0.058;   // F: how far the frame stands out on the yard side
const slab = (a, b, c, d, e, f) => new THREE.BoxGeometry(b - a, d - c, f - e).translate((a + b) / 2, (c + d) / 2, (e + f) / 2);
const rivet = (x, y, z) => new THREE.SphereGeometry(0.009, 6, 3).scale(0.55, 1, 1).translate(x, y, z);
const ring = (r, t, x, y, z) => new THREE.TorusGeometry(r, t, 8, 18).rotateY(Math.PI / 2).translate(x, y, z);

// One leaf, drawn from its hinge: s = 1 towards +z, s = -1 towards -z. wicket: the small door for people.
function leaf(s, wicket) {
  const P = [], D = [], z = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
  const B = (a, b, c, d, e, f, l = P) => { const [lo, hi] = z(e, f); l.push(slab(a, b, c, d, lo, hi)); };
  B(-0.008, 0.008, 0.02, H - 0.02, 0, W);                         // the sheet, closed
  for (const e of [0, W - T]) B(-F, -0.008, 0, H, e, e + T);       // frame of square tube
  for (const c of [0, H - T, 1.56]) B(-F, -0.008, c, c + T, 0, W);
  const dy = H - 0.46, dz = W - 0.46, L = Math.hypot(dy, dz);     // the brace, corner to corner, clear of the post
  // on the street side, so it does not cross the wicket
  P.push(new THREE.BoxGeometry(0.04, L, 0.04).rotateX(Math.atan2(s * dz, dy)).translate(0.034, H / 2, s * W / 2));
  for (const e of [0.025, W - 0.025]) for (let y = 0.2; y < H; y += 0.4) for (const x of [-F - 0.004, 0.012]) P.push(rivet(x, y, s * e));
  for (const c of [0.025, H - 0.025, 1.585]) for (let e = 0.2; e < W - 0.1; e += 0.4) for (const x of [-F - 0.004, 0.012]) P.push(rivet(x, c, s * e));
  for (const [e, c] of [[0.04, 0.04], [0.04, H - 0.04], [W - 0.04, 0.04], [W - 0.04, H - 0.04]]) P.push(rivet(0.054, c, s * e));
  B(-0.02, 0.02, 0, H, W - 0.012, W + 0.006, D);                   // the dark seam where the leaves meet
  for (const y of [0.35, 1.6, 2.85]) {                             // three hinges: a barrel on the pin, a strap with rivets
    P.push(upright(0.024, 0.17, 0, y, 0, 12));
    B(-F - 0.009, -F, y - 0.03, y + 0.03, 0.02, 0.3);
    for (const e of [0.1, 0.25]) P.push(rivet(-F - 0.012, y, s * e));
  }
  // the drop bolt at the foot, in two guides, with a handle
  P.push(upright(0.011, 0.62, -0.035, 0.34, s * (W - 0.12), 10));
  for (const y of [0.3, 0.62]) B(-0.05, -0.02, y - 0.02, y + 0.02, W - 0.16, W - 0.08);
  P.push(across(0.008, 0.07, -0.035, 0.66, s * (W - 0.12), 8));
  // the pull ring on a boss
  P.push(along(0.016, 0.02, -0.05, 1.42, s * (W - 0.42), 10), ring(0.07, 0.009, -0.06, 1.35, s * (W - 0.42)));
  if (wicket) {
    const a = 0.52, b = 1.2, h = 1.98;
    for (const e of [a, b]) { B(-0.03, -0.008, 0.05, h, e - 0.02, e + 0.02); B(0.008, 0.016, 0.05, h, e - 0.012, e + 0.012); }
    B(-0.03, -0.008, h - 0.02, h + 0.02, a - 0.02, b + 0.02); B(0.008, 0.016, h - 0.012, h + 0.012, a, b);
    for (const y of [0.45, 1.5]) {                                // its own hinges, by the gate hinge
      P.push(upright(0.012, 0.1, -0.038, y, s * (a - 0.01), 8)); B(-0.038, -0.03, y - 0.02, y + 0.02, a, a + 0.16);
    }
    P.push(along(0.02, 0.03, -0.025, 1.1, s * (b - 0.12), 12), rod(0.008, [-0.045, 1.1, s * (b - 0.12)], [-0.045, 1.1, s * (b - 0.27)]));
    P.push(along(0.014, 0.016, 0.016, 1.1, s * (b - 0.12), 10));  // a handle on the street side too
    B(-0.046, -0.03, 0.98, 1.1, b - 0.22, b - 0.08);              // the lock
    D.push(new THREE.SphereGeometry(0.006, 8, 6).scale(0.5, 1, 1).translate(-0.047, 1.04, s * (b - 0.15)));
    B(-0.04, -0.025, 1.12, 1.18, b, W + 0.03);                    // a latch bar over to the other leaf
    D.push(slab(-0.03, 0.01, H - 0.5, H - 0.5 + 0.004, 0.2, 0.9));
  } else {
    B(-0.066, -0.03, 1.0, 1.3, W - 0.32, W - 0.06);               // the lock case
    B(-0.05, -0.03, 0.88, 1.0, W - 0.23, W - 0.13);
    P.push(ring(0.03, 0.007, -0.045, 0.9, s * (W - 0.18)));        // a padlock on the hasp
    B(-0.055, -0.035, 0.83, 0.9, W - 0.21, W - 0.15);
  }
  D.push(slab(-0.02, -0.014, 0.7, 0.9, W - 0.1, W - 0.03));      // the keep for the latch bar, dark
  return { P, D };
}

export async function addGate(scene, K) {
  const d = DOOR, x = d.x + 0.02, steel = await iron(K), S = [], D = [];
  for (const e of [d.z0, d.z1]) {                                // hinge posts with caps, and the pins
    const lo = e < 0 ? e - 0.14 : e, hi = e < 0 ? e : e + 0.14;
    S.push(slab(x - 0.08, x + 0.1, 0, 3.3, lo, hi), slab(x - 0.09, x + 0.11, 3.3, 3.34, lo - 0.01, hi + 0.01));
    S.push(upright(0.011, 2.9, x, 1.6, e, 10));
  }
  S.push(slab(x - 0.08, x + 0.08, 3.3, 3.44, -1.78, 1.78));     // the lintel over the gate
  D.push(slab(x - 0.14, x + 0.16, 0, 0.018, -1.76, 1.76));      // the iron sill
  for (const e of [-0.12, 0.12]) D.push(upright(0.024, 0.006, x - 0.035, 0.02, e, 12));
  merge([...dye(S, paintOf.post), ...tinted([[0x15171a, D]])], steel, scene);

  // Two leaves. The game turns the first; the second does the same the other way round.
  const door = new THREE.Group(), other = new THREE.Group();
  door.position.set(x, d.y0, d.z0); other.position.set(x, d.y0, d.z1); scene.add(door, other);
  const green = paintOf.gate;
  for (const [g, s, w] of [[door, 1, true], [other, -1, false]]) {
    const { P, D } = leaf(s, w);
    merge([...dye(P, green), ...tinted([[0x101212, D]])], steel, g);
  }
  const own = door.rotation._onChangeCallback;
  door.rotation._onChange(() => { own(); other.rotation.y = -door.rotation.y; });
  return door;
}
