// The chosen room, unpacked. start.js puts ?room= in the address before anything here
// loads, so the rest of the code can treat the layout as constant.
import { layoutOf } from './layouts.js';
import { liquidsOf } from './liquids.js';

const asked = new URLSearchParams(location.search).get('room');
export const ROOM_ID = layoutOf(asked) ? asked : 'living';
// SUN points towards the sun. NAMES: what the switches call the door and the pipe, in full and for phones.
export const { name: ROOM_NAME, ROOM, DOOR, WINDOW, PIPE = null, DRAIN, STEPS, RAMPS = [], BANKS = [], HUNG = [], CUPBOARDS = [], ROCKS = [], HEAPS = [], BASINS = [], FIXTURES = [], DRIPS = [], ROUGH = 0, PROBE = [0, 1.4, 0.2], GRID = {}, WELL = null, VAULT = null, TRAIN = null, BELL = null, HELM = null, HOOKS = [], SLINGS = [], CELL = null, LIQUID: poured = {}, SOLIDS, FLOOD, LIGHT, START, LAYOUT, TOSS, SUN = [0.22, 0.6, -1], NAMES = { door: ['Flood door', 'Door'], pipe: ['Burst pipe', 'Pipe'] } } = layoutOf(ROOM_ID);
// The simulated area: cells of dx metres, counted from the corner x, z. A bigger room takes bigger cells, not more.
export const { dx: DX = 0.05, nx: NX = 192, nz: NZ = 120 } = GRID;   // 9.6 m x 6 m
export const DOMAIN = { x: GRID.x ?? -4, z: GRID.z ?? -3, w: NX * DX, d: NZ * DX };
export const SPREAD = DOMAIN.w / (192 * 0.05);             // how much longer than usual it is
// What the room floods with. Its colour is LIGHT.sigma and LIGHT.scatter; the rest is here, and says water unless LIQUID does.
//   id      which of src/liquids.js it is
//   tint    what shines through a drop or a falling sheet
//   body    what a drop or a sheet adds of its own, lit by the room
//   white   the colour of foam and spray, times that of water
//   shade   the light of the room on foam that the sun does not reach, times the usual
//   cover   how much foam hides what is under it. grain: how fine its bubbles are
//   fizz    how much more easily it foams. keep: how much longer the foam stands
export const LIQUID = { tint: [0.93, 0.97, 0.98], body: [0, 0, 0], white: [1, 1, 1], shade: [1, 1, 1], cover: 0.78, grain: 1, fizz: 1, keep: 1, ...poured };
export const LIQUIDS = liquidsOf(LIQUID.id);                // the first is what the room floods with
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// The bare floor. A millimetre or two of unevenness gives puddles natural outlines; a mine has real hollows, but none under the drain.
export const floorAt = (x, z) => 0.0015 * (Math.sin(x * 3.1 + z * 1.7) + Math.sin(z * 4.3 - x * 2.2) * 0.7)
  + ROUGH * clamp(Math.hypot(x - DRAIN.x, z - DRAIN.z) * 2 - 0.5, 0, 1) * (Math.sin(x * 2.1 + z * 1.3) + Math.sin(z * 2.9 - x * 1.4) * 0.7 + Math.sin(x * 5.3 - z * 4.1) * 0.35);
export const heapAt = (x, z) => HEAPS.reduce((y, [a, b, r, h]) => Math.max(y, h * (1 - Math.hypot(x - a, z - b) / r)), 0);
export const inRock = (x, z) => ROCKS.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
export const inWell = (x, z) => !!WELL && x > WELL.x0 && x < WELL.x1 && z > WELL.z0 && z < WELL.z1;
export const vaultAt = (z) => VAULT.spring + (ROOM.h - VAULT.spring) * Math.sqrt(Math.max(0, 1 - (z / ROOM.z1) ** 2));
const inGrate = (x, z) => !!WINDOW.bars && x > WINDOW.x0 && x < WINDOW.x1 && z > WINDOW.z0 && z < WINDOW.z1;
export const ceilingAt = (x, z) => (inWell(x, z) ? WELL.h : inGrate(x, z) ? WINDOW.top : VAULT ? vaultAt(z) : ROOM.h);
export const menuURL = () => { const u = new URL(location.href); u.searchParams.delete('room'); return u.href; };
