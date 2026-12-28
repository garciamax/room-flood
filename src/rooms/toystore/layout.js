import { anchorAt } from '../../leaning.js';
import { standing } from '../../rails.js';

// The shelves: a unit along the far wall (x is long, goods look to -z) and one along the left wall (z is long,
// goods look to +x). ends: where the uprights stand, each T thick. Goods stand on the plinth and on every board.
const T = 0.06;
export const SHELVES = [
  { axis: 'x', ends: [-4.4, -3.2, -2, -0.8, 0.4, 1.6], at: [3.18, 3.6], signs: ['BOATS', 'ROBOTS', 'BEARS', 'GAMES', 'CARS'] },
  { axis: 'z', ends: [-2.6, -1.42, -0.24, 0.94], at: [-5, -4.58], signs: ['BRICKS', 'MUSIC', 'DINOS'] },
];
export const PLINTH = 0.12, BOARDS = [0.58, 1.04, 1.5], THICK = 0.03, SIDE = T;
export const STAGE = [-2.7, 2.7, -3.6, -2.88, 0.42];      // where the best toys stand, in the shop window
export const TABLE = [-1.2, 1.8, -1.5, 0.5, 0.21];         // the low table with the train
export const COUNTER = [3.3, 3.9, -2.52, -0.3, 0.94];
export const AWNING = { x: [3.05, 4.8], z: [-2.7, -0.15], y: [2.42, 2.78] };
export const BIN = { x: [2.08, 2.82], z: [2.8, 3.54], top: 0.72 };
export const TRAIN = { at: [0.3, -0.5], half: [1.28, 0.8], r: 0.55, speed: 0.4 };
export const RAIL = 0.012;                                 // how high the rails are
export const POND = { id: 'pond', at: [-2.6, 1.5], half: [1.05, 0.72], n: 2.6, rim: 0.46, wall: 0.1, floor: 0.12, slope: 0.2, fill: 0.4 };
export const LIGHTHOUSE = { r: 0.09, spout: 0.8, top: 1.06 };
export const LEAK = { x: -4.86, z: -3.36, burst: 2.36, valve: 1.2 };

const [px, pz] = POND.at, L = LIGHTHOUSE, FAR = 3.39, LEFT = -4.79, BACK = Math.PI, OUT = Math.PI / 2;
const slabs = ({ axis, ends, at }, y0, y1) => {
  const long = [ends[0], ends.at(-1) + T];
  return axis === 'x' ? [...long, y0, y1, ...at] : [...at, y0, y1, ...long];
};
const plan = ({ axis, at }, a, b) => (axis === 'x' ? [a, b, ...at] : [...at, a, b]);

// Half the height of everything that stands on something here.
const HALF = {
  ball: 0.111, beachball: 0.2, bigteddy: 0.5561, biplane: 0.0775, boardgame: 0.135, book: 0.0093,
  boxbot: 0.2195,
  brickblue: 0.0335, brickbox: 0.11, brickgreen: 0.0335, brickred: 0.0335, brickyellow: 0.0335, cubeblue: 0.023,
  cubegreen: 0.023, cubered: 0.023, cubewood: 0.023, cubeyellow: 0.023, cup: 0.0338, dino: 0.1505,
  dollhouse: 0.351, duck: 0.143, firetruck: 0.0874, jackbox: 0.1716, kidchair: 0.265, kidtable: 0.235,
  maus: 0.078, penguin: 0.1649, plushbear: 0.135, pizzatruck: 0.0746, plate: 0.009, puzzle: 0.13,
  racecar: 0.0637, rings: 0.1171, robotbox: 0.155, rocket: 0.22, rockinghorse: 0.4047, shopbasket: 0.1083,
  skittle: 0.16, spintop: 0.115, storage: 0.2149, swimring: 0.0892, tugboat: 0.0975, teapot: 0.0823,
  till: 0.205, tinrobot: 0.1356, toydrum: 0.0835, trainbox: 0.12, trike: 0.2818, xylophone: 0.0266,
  yacht: 0.2079,
};
// Rows for LAYOUT: what stands at this height. Each row: [prop, x, z, turn]
const on = (y, ...rows) => rows.map(([k, x, z, r = 0]) => [k, [x, y + HALF[k] + 0.001, z], r]);
const far = (y, r, ...rows) => on(y, ...rows.map(([k, x, more = 0, z = FAR]) => [k, x, z, r + more]));
const left = (y, r, ...rows) => on(y, ...rows.map(([k, z, more = 0, x = LEFT]) => [k, x, z, r + more]));
const [B1, B2, B3] = BOARDS, G = TABLE[4], S = STAGE[4], C = COUNTER[4];

const cars = standing(TRAIN, 1.6, [
  ['loco', 0.104, G + RAIL + 0.0657], ['gondola', 0.101, G + RAIL + 0.0385],
  ['coach', 0.106, G + RAIL + 0.0555], ['caboose', 0.086, G + RAIL + 0.0665],
], 0.004);

// A castle of bricks inside the track: [colour, x, z, course, turned a quarter?]
const COURSE = 0.0585, bricks = (x, z, ...rows) => rows.map(([c, a, b, n, turned]) =>
  [`brick${c}`, [x + a, G + 0.0345 + n * COURSE, z + b], turned ? OUT : 0]);
const tower = (x, z, ...colors) => bricks(x, z, ...colors.flatMap((c, n) => [-0.0325, 0.0325].map((d) => (n % 2 ? [c, d, 0, n, true] : [c, 0, d, n]))));
const castle = [
  ...tower(0.02, -0.72, 'red', 'yellow', 'red'), ...tower(0.58, -0.72, 'red', 'yellow', 'red'),
  ...bricks(0.3, -0.72, ['blue', -0.14, 0, 0], ['blue', 0.14, 0, 0], ['green', -0.14, 0, 1], ['green', 0.14, 0, 1], ['blue', 0, 0, 2]),
];
// Balls lie in the bin the way oranges do: nine, then four in the hollows, then nine.
const [bx, bz] = [BIN.x, BIN.z].map(([a, b]) => (a + b) / 2), GAP = 0.226;
const layer = (n, y, k) => Array.from({ length: n * n }, (_, i) => [
  (i + k) % 4 ? 'ball' : 'starball', [bx + ((i % n) - (n - 1) / 2) * GAP, y, bz + (((i / n) | 0) - (n - 1) / 2) * GAP], i + k]);
const balls = [3, 2, 3].flatMap((n, i) => layer(n, 0.112 + i * 0.157, i));
const pins = [0, 1, 2].flatMap((row) => Array.from({ length: row + 1 }, (_, i) => ['skittle', 2.35 + (i - row / 2) * 0.2, -1.95 - row * 0.17]));
const TEA = [0.75, 1.75], TOP = 0.4702;

export default {
  name: 'Toy store',
  NAMES: { door: ['Shop door', 'Door'], pipe: ['All the water', 'Water'] },
  GRID: { x: -5, z: -3.6, dx: 0.06, nx: 190, nz: 120 },
  ROOM: { x0: -5, x1: 4.8, z0: -3.6, z1: 3.6, h: 3.4 },
  DOOR: { x: 4.8, z0: 1.2, z1: 2.4, y0: 0, y1: 2.2, end: 6.35, swing: 1.66 },
  WINDOW: { x0: -2.6, x1: 2.6, y0: 0.72, y1: 2.7, z: -3.6 },
  DRAIN: { x: 2.35, z: 1.1, r: 0.2 },
  PROBE: [0.9, 1.5, 1.2],
  TRAIN,
  BASINS: [POND],
  FIXTURES: [
    { id: 'pond', spots: [[px, 0.8, pz, 0.3]], say: ['Start the fountain', 'Stop the fountain'],
      streams: [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([a, b]) => ({
        from: [px + a * 0.12, L.spout, pz + b * 0.12], dir: [a, 0.55, b], speed: b ? 0.95 : 1.35, spread: 0.03,
        flow: 0.009, rate: 700, size: 0.009,
      })) },
    { id: 'leak', spots: [[LEAK.x + 0.1, LEAK.valve, LEAK.z, 0.2]], say: ['Open the valve', 'Close the valve'],
      streams: [{ from: [LEAK.x + 0.05, LEAK.burst, LEAK.z + 0.05], dir: [0.3, 0.02, 1], speed: 5.2, spread: 0.2, flow: 0.15, rate: 3000, size: 0.0095, mist: 0.3 }] },
  ],
  STEPS: [TABLE],
  SOLIDS: [
    { name: 'stage', box: STAGE }, { name: 'counter', box: COUNTER },
    ...SHELVES.flatMap((s) => [
      { name: 'plinth', box: [...plan(s, s.ends[0], s.ends.at(-1) + T), PLINTH] },
      ...s.ends.map((e) => ({ name: 'side', box: [...plan(s, e, e + T), BOARDS[2]] })),
    ]),
  ],
  HUNG: [
    ...SHELVES.flatMap((s) => BOARDS.map((y) => slabs(s, y - THICK, y))),
    [...AWNING.x, AWNING.y[0], AWNING.y[0] + 0.06, ...AWNING.z],
  ],
  CUPBOARDS: [
    // the bin is made of wire: water runs through it, balls do not
    ...[BIN.x[0], BIN.x[1] - 0.02].map((x) => [x, x + 0.02, 0, BIN.top, ...BIN.z]),
    ...[BIN.z[0], BIN.z[1] - 0.02].map((z) => [...BIN.x, 0, BIN.top, z, z + 0.02]),
    [px - L.r, px + L.r, POND.floor, L.top, pz - L.r, pz + L.r],
  ],
  FLOOD: { behind: 2.1, rate: 5, door: 1.95, pipe: 2.1, max: 2.35 },
  LIGHT: { exposure: 1.35, under: 1.8, ambient: 1 },
  START: { pos: [3.35, 0.88, 2.35], yaw: 0.98, pitch: -0.14 },
  LAYOUT: [
    ...cars, ...castle,
    // round the castle
    ...on(G, ['firetruck', 0.32, -0.42, 0.1], ['racecar', -0.42, -0.35, 1.2], ['pizzatruck', 1.0, -0.36, 2.6], ['tinrobot', 0.98, -0.78, -1.9], ['dino', -0.42, -0.86, 0.5],
      ['cubered', -0.1, -0.2, 0.4], ['cubeyellow', 0.62, -0.18, 1.2], ['cubewood', 0.74, -0.42, 0.2], ['cubeblue', -0.68, -0.55, 0.9], ['cubegreen', 0.05, -0.08, 2]),
    // the shop window
    ...on(S, ['bigteddy', 0, -3.17], ['dollhouse', -1.13, -3.25], ['penguin', -0.63, -3.08, 0.15], ['rockinghorse', 1.2, -3.2, 0.06], ['rocket', -1.72, -3.2, 0.3], ['tinrobot', -2.05, -3.15, -OUT + 0.2],
      ['jackbox', -2.42, -3.2, 0.1], ['toydrum', 1.98, -3.2, 0.5], ['spintop', 2.38, -3.2]),
    // boats on the pond
    ['yacht', [px - 0.6, POND.fill + 0.135, pz - 0.2], 0.5], ['tugboat', [px + 0.5, POND.fill + 0.055, pz + 0.2], 2.5],
    ['duck', [px - 0.42, POND.fill + 0.11, pz + 0.3], 1.4],
    // the far wall: boats, robots, bears, games, cars
    ...far(PLINTH, BACK, ['duck', -4.08], ['duck', -3.55, 0.2]), ...far(B1, 0, ['tugboat', -4.02], ['tugboat', -3.58, 0.1]), ...far(B2, 0, ['tugboat', -4.0, 0.15], ['tugboat', -3.56, BACK]), ...far(B3, BACK, ['beachball', -3.95], ['duck', -3.44, 0.1]),
    ...far(PLINTH, BACK, ['robotbox', -2.88], ['robotbox', -2.62], ['robotbox', -2.36]), ...far(B1, OUT, ['tinrobot', -2.85], ['tinrobot', -2.58, 0.2], ['tinrobot', -2.31]),
    ...far(B2, BACK, ['robotbox', -2.88], ['robotbox', -2.6], ['robotbox', -2.32]),
    // the cardboard robot only fits on top; the rockets stand with their fins crosswise to make room
    ...far(B3, BACK, ['boxbot', -2.86]), ...far(B3, BACK / 4, ['rocket', -2.49], ['rocket', -2.285], ['rocket', -2.08]),
    ...far(PLINTH, BACK, ['plushbear', -1.66], ['plushbear', -1.36], ['plushbear', -1.06]), ...far(B1, BACK, ['penguin', -1.66], ['penguin', -1.35], ['penguin', -1.04]), ...far(B2, BACK, ['plushbear', -1.62, 0.1], ['plushbear', -1.2, -0.1]), ...far(B3, BACK, ['penguin', -1.65], ['plushbear', -1.32], ['penguin', -1.0]),
    ...far(PLINTH, BACK, ['trainbox', -0.42], ['puzzle', 0.08]), ...far(B1, BACK, ['boardgame', -0.44], ['boardgame', 0.0], ['boardgame', 0.0, 0, FAR + 0.1]), ...far(B2, BACK, ['puzzle', -0.48], ['puzzle', -0.08], ['robotbox', 0.24]), ...far(B3, BACK, ['trainbox', -0.42], ['boardgame', 0.1]),
    ...far(PLINTH, 0, ['racecar', 0.75], ['brickbox', 1.27, Math.PI]), ...far(B1, 0, ['trainbox', 0.76, Math.PI], ['racecar', 1.26, 3]), ...far(B2, 0, ['firetruck', 0.76], ['robotbox', 1.12, Math.PI], ['robotbox', 1.4, Math.PI]), ...far(B3, 0, ['racecar', 0.7, 0.1], ['brickbox', 1.26, Math.PI]),
    // the left wall: bricks, music, dinosaurs
    ...left(PLINTH, OUT, ['brickbox', -2.3], ['brickbox', -1.8]), ...left(B1, OUT, ['brickbox', -2.32], ['rings', -1.8]), ...left(B2, OUT, ['brickbox', -2.3], ['brickbox', -1.8]), ...left(B3, OUT, ['brickbox', -2.2], ['brickbox', -1.75]),
    ...left(PLINTH, 0, ['trainbox', -0.88, OUT]), ...left(B2, OUT, ['xylophone', -1.1], ['spintop', -0.6]), ...left(B3, OUT, ['jackbox', -1.0], ['toydrum', -0.42]), ['ukulele', [-4.8, B1 + 0.0265, -0.55], [-OUT, OUT, 0]],
    ...left(PLINTH, OUT, ['dino', 0.05, 0], ['robotbox', 0.6, OUT]), ...left(B1, OUT, ['maus', 0.35, 0.05]), ...left(B2, OUT, ['dino', 0.3, 0.1]), ...left(B3, OUT, ['biplane', 0.0, 0.1], ['dino', 0.6]),
    // the counter, and behind it
    ...on(C, ['till', 3.62, -1.5, OUT], ['jackbox', 3.55, -0.55, -OUT], ['robotbox', 3.6, -2.2, -OUT], ['plushbear', 3.58, -1.92, -OUT]),
    ...on(0, ['brickbox', 4.4, -3.3, 0.1], ['storage', 3.65, -3.25, 0.03], ['shopbasket', 4.45, 0.2, OUT], ['shopbasket', 3.62, 0.05, OUT + 0.1]), ...on(0.222, ['trainbox', 4.38, -3.3, -0.08]),
    ...balls,
    // things to try on the floor
    ...on(0, ...pins, ['ball', 2.5, -0.6], ['trike', -3.3, -1.35, 0.7], ['swimring', -4.3, 2.55], ['beachball', -1.0, 2.5], ['beachball', -3.75, -3.1]), ...on(0.179, ['swimring', -4.28, 2.53, 0.4]),
    ...on(0, ['kidtable', ...TEA], ['kidchair', TEA[0], TEA[1] - 0.47], ['kidchair', TEA[0] - 0.08, TEA[1] + 0.52, BACK + 0.2]), ['plushbear', [TEA[0], 0.27 + 0.136, TEA[1] - 0.455], 0],
    ...on(TOP, ['teapot', TEA[0] - 0.02, TEA[1] + 0.02, 1.2], ['cup', TEA[0] + 0.14, TEA[1] - 0.14, 0.6], ['plate', TEA[0] + 0.25, TEA[1] + 0.08], ['book', TEA[0] - 0.25, TEA[1] - 0.1, 0.2]),
    // the anchor, against the wall by the shop door
    anchorAt([4, 3.6], Math.PI),
  ],
  TOSS: ['starball', 'tinrobot', 'beachball', 'dino', 'brickred', 'racecar', 'penguin', 'rocket', 'skittle', 'firetruck', 'boardgame',
    'swimring', 'liner', 'brickblue', 'dumptruck', 'schoolbus', 'dumpstertruck', 'yacht', 'tugboat', 'biplane', 'teddy', 'toydrum', 'brickyellow', 'maus', 'brickgreen', 'rockinghorse'],
};
