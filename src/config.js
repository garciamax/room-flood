// The chosen room, unpacked. start.js puts ?room= in the address before anything here
// loads, so the rest of the code can treat the layout as constant.
import { LAYOUTS } from './layouts.js';

const asked = new URLSearchParams(location.search).get('room');
export const ROOM_ID = Object.hasOwn(LAYOUTS, asked ?? '') ? asked : 'living';
// SUN points towards the sun. NAMES: what the switches call the door and the pipe, in full and for phones.
export const { name: ROOM_NAME, ROOM, DOOR, WINDOW, PIPE, DRAIN, STEPS, RAMPS = [], BANKS = [], HUNG = [], WELL = null, VAULT = null, SOLIDS, FLOOD, LIGHT, START, LAYOUT, TOSS, SUN = [0.22, 0.6, -1], NAMES = { door: ['Flood door', 'Door'], pipe: ['Burst pipe', 'Pipe'] } } = LAYOUTS[ROOM_ID];
export const DX = 0.05;
export const NX = 192, NZ = 120;                 // 9.6 m x 6 m
export const DOMAIN = { x: -4, z: -3, w: NX * DX, d: NZ * DX };
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const inWell = (x, z) => !!WELL && x > WELL.x0 && x < WELL.x1 && z > WELL.z0 && z < WELL.z1;
export const vaultAt = (z) => VAULT.spring + (ROOM.h - VAULT.spring) * Math.sqrt(Math.max(0, 1 - (z / ROOM.z1) ** 2));
const inGrate = (x, z) => !!WINDOW.bars && x > WINDOW.x0 && x < WINDOW.x1 && z > WINDOW.z0 && z < WINDOW.z1;
export const ceilingAt = (x, z) => (inWell(x, z) ? WELL.h : inGrate(x, z) ? WINDOW.top : VAULT ? vaultAt(z) : ROOM.h);
export const menuURL = () => { const u = new URL(location.href); u.searchParams.delete('room'); return u.href; };
