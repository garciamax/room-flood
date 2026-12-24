// The chosen room, unpacked. start.js puts ?room= in the address before anything here
// loads, so the rest of the code can treat the layout as constant.
import { LAYOUTS } from './layouts.js';

const asked = new URLSearchParams(location.search).get('room');
export const ROOM_ID = Object.hasOwn(LAYOUTS, asked ?? '') ? asked : 'living';
export const { name: ROOM_NAME, ROOM, DOOR, WINDOW, PIPE, DRAIN, STEPS, RAMPS = [], WELL = null, SOLIDS, FLOOD, LIGHT, START, LAYOUT, TOSS } = LAYOUTS[ROOM_ID];
export const DX = 0.05;
export const NX = 192, NZ = 120;                 // 9.6 m x 6 m
export const DOMAIN = { x: -4, z: -3, w: NX * DX, d: NZ * DX };
export const SUN = [0.22, 0.6, -1];               // towards the sun
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const inWell = (x, z) => !!WELL && x > WELL.x0 && x < WELL.x1 && z > WELL.z0 && z < WELL.z1;
export const ceilingAt = (x, z) => (inWell(x, z) ? WELL.h : ROOM.h);
export const menuURL = () => { const u = new URL(location.href); u.searchParams.delete('room'); return u.href; };
