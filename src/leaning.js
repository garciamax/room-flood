// The anchor, leaning against a wall: a row for LAYOUT. It stands on one side of its pointed crown.
// at: the spot [x, z] on the wall behind the point of the crown. yaw: which way the wall faces, 0 is to +z.
// floor: what it stands on. to: 1 leans over to the right, seen from the room, and -1 to the left.
// It takes up 0.38 m along the wall on the one side of that spot, 0.81 on the other, and 0.36 of the floor.
const HALF = 0.649, THICK = 0.023;                // half its height, half the thickness of the iron
const TILT = 0.394, LEAN = 0.2;                   // the slope of the crown, and how far it leans to the wall
const OUT = 1.207 * Math.sin(LEAN) + 0.024;       // from the wall to the foot
const mm = (v) => Math.round(v * 1000) / 1000;

export const anchorAt = ([x, z], yaw = 0, floor = 0, to = 1) => {
  const up = HALF * Math.cos(TILT), side = to * HALF * Math.sin(TILT), away = OUT - up * Math.sin(LEAN);
  const y = floor + up * Math.cos(LEAN) + THICK * Math.sin(LEAN) + 0.004;
  const s = Math.sin(yaw), c = Math.cos(yaw);
  return ['anchor', [mm(x + side * c + away * s), mm(y), mm(z - side * s + away * c)], [-LEAN, yaw, -to * TILT]];
};
