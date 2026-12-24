// World layout, in metres. y is up. The simulated domain is the room plus the
// flooded corridor behind the door (x > 4).
export const ROOM = { x0: -4, x1: 4, z0: -3, z1: 3, h: 3 };
export const DX = 0.05;
export const NX = 192, NZ = 120;                 // 9.6 m x 6 m
export const DOMAIN = { x: -4, z: -3, w: NX * DX, d: NZ * DX };
export const DOOR = { x: 4, z0: 1.3, z1: 2.3, y0: 0.54, y1: 2.64, end: 5.55 };
export const WINDOW = { x0: -1.2, x1: 1.6, y0: 0.95, y1: 2.45, z: -3 };
export const PIPE = { x: -3.88, z: 0.35, burst: 1.95, valve: 1.15 };
export const DRAIN = { x: 0.75, z: 1.55, r: 0.2 };
export const STEPS = [                            // solid floor blocks: x0,x1,z0,z1,top
  [2.2, 2.5, 0.6, 3, 0.18], [2.5, 2.8, 0.6, 3, 0.36], [2.8, 4, 0.6, 3, 0.54],
];
export const SOLIDS = [                           // furniture that never moves
  { name: 'sofa', box: [-2.6, -0.8, 2.12, 2.94, 0.4] },
  { name: 'sofaBack', box: [-2.6, -0.8, 2.72, 2.94, 0.7] },
  { name: 'shelf', box: [-4, -3.42, -2.5, -1.12, 2.06] },
];
export const SUN = [0.22, 0.6, -1];               // towards the sun
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
