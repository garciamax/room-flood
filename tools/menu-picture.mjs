// npm run menu-picture -- <room> [x,y,z,yaw,pitch] [seconds with the door open, 5]
// Makes the 640x400 picture for the menu. Without a view it is taken from where the player starts.
import fs from 'node:fs';
import path from 'node:path';
import { build } from './lib/build.mjs';
import { openRoom } from './lib/game.mjs';
import { step } from './lib/metrics.mjs';
import { ROOT, pickRooms } from './lib/util.mjs';

const [room, view, seconds = 5] = process.argv.slice(2); if (!room) { console.error('npm run menu-picture -- <room> [x,y,z,yaw,pitch] [seconds]'); process.exit(2); } pickRooms([room]);
if (view && (view.split(',').length !== 5 || view.split(',').some((n) => !Number.isFinite(Number(n))))) { console.error('The view must be x,y,z,yaw,pitch'); process.exit(2); }
const dist = await build(); if (!dist) process.exit(1); const page = await openRoom(dist, room, { width: 1280, height: 800 });
const url = await step('picture', () => page.evaluate(`(async () => { tool.fresh(); ${view ? `tool.look(${view});` : ''} flood.S.door = true; tool.go(${Number(seconds)}); const i = new Image(); i.src = tool.picture().url; await i.decode(); const c = document.createElement('canvas'); c.width = 640; c.height = 400; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, 640, 400); return c.toDataURL('image/webp', 0.8); })()`), room);
await page.close(); const file = path.join(ROOT, 'public/assets/rooms', `${room}.webp`); fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')); console.log(`${path.relative(ROOT, file)}, ${Math.round(fs.statSync(file).size / 1024)} KB`); process.exit(0);
