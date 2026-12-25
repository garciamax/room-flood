// The lab: a plain room to try props in before a real room uses them. It is not in the menu.
//   ?room=lab&prop=kettle        one prop on the measuring floor
//   ?room=lab&prop=kettle,duck   several side by side, the first eight of them
// build.js puts them in a row once their sizes are known.
const asked = new URLSearchParams(globalThis.location?.search ?? '').get('prop') || 'duck';
const names = asked.split(',');

export default {
  name: 'Lab',
  ROOM: { x0: -4, x1: 4, z0: -3, z1: 3, h: 3 },
  DOOR: { x: 4, z0: 1.6, z1: 2.6, y0: 0, y1: 2.1, end: 5.55, swing: 1.72 },
  WINDOW: { x0: -2, x1: 2, y0: 0.9, y1: 2.6, z: -3 },
  PIPE: { x: -3.88, z: 0.35, burst: 1.95, valve: 1.15 },
  DRAIN: { x: 2.6, z: -1.6, r: 0.2 },
  STEPS: [],
  SOLIDS: [],
  FLOOD: { behind: 2, rate: 2.4, door: 1.95, pipe: 2.3, max: 2.55 },
  LIGHT: { exposure: 0.85, under: 1.6, ambient: 1 },
  START: { pos: [0, 0.88, -2], yaw: Math.PI, pitch: -0.35 },
  LAYOUT: names.slice(0, 8).map((n) => [n, [0, 1, 0], 0]),
  TOSS: names,
};
