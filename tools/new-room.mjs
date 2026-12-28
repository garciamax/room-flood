// npm run new-room <id> "<Name>"   adds a plain room that already passes the check, to be shaped from there.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, ROOMS, run } from './lib/util.mjs';
import { step } from './lib/metrics.mjs';

const [id, name] = process.argv.slice(2); if (!/^[a-z][a-z0-9]*$/.test(id ?? '') || !name || /['`\\]/.test(name)) { console.error('npm run new-room <id> "<Name>", the id in small letters'); process.exit(2); }
const home = path.join(ROOT, 'src/rooms', id); if (ROOMS.includes(id) || fs.existsSync(home)) { console.error(`${id} exists already`); process.exit(2); }
// Changes the last place where the text is found. Nothing is written before every place is found.
const texts = new Map(), edit = (f, find, put) => {
  const p = path.join(ROOT, f), s = texts.get(p) ?? fs.readFileSync(p, 'utf8'), i = s.lastIndexOf(find); if (i < 0) throw new Error(`${f}: cannot find ${find}`);
  texts.set(p, s.slice(0, i) + put + s.slice(i + find.length));
};
const layout = `export default {
  name: '${name}',
  ROOM: { x0: -4, x1: 4, z0: -3, z1: 3, h: 2.8 },
  DOOR: { x: 4, z0: 0.9, z1: 1.9, y0: 0, y1: 2.1, end: 5.55, swing: 1.72 },
  WINDOW: { x0: -1.2, x1: 1.2, y0: 1, y1: 2.35, z: -3 },
  PIPE: { x: -3.88, z: 0.35, burst: 1.95, valve: 1.15 },
  DRAIN: { x: 0.5, z: 1.2, r: 0.2 },
  STEPS: [],
  SOLIDS: [],
  FLOOD: { behind: 2, rate: 2.4, door: 1.95, pipe: 2.3, max: 2.55 },
  LIGHT: { exposure: 1.5, under: 1.9, ambient: 1 },
  START: { pos: [1.4, 0.88, 2], yaw: 0.3, pitch: -0.14 },
  LAYOUT: [
    ['duck', [-0.4, 0.16, 0.15], -0.7], ['crate', [-1.8, 0.19, -1.6], 0.3],
  ],
  TOSS: ['duck', 'crate'],
};
`;
const builder = `import * as THREE from 'three';
import { ROOM, DOOR, WINDOW } from '../../config.js';
import { makeKit } from '../../kit.js';

export async function build(scene, renderer) {
  const K = await makeKit(scene, renderer), { surf, box, prop } = K, { conc } = K.mats;
  const [floor, wall, ceil] = await Promise.all([
    surf('concrete_floor_02', {}, { porous: 0.5 }),
    surf('painted_plaster_wall', { color: 0xe6e6cf, normalScale: new THREE.Vector2(0.5, 0.5) }, { porous: 0.55 }),
    surf('painted_plaster_wall', { color: 0xffffff, normalScale: new THREE.Vector2(0.25, 0.25) }),
  ]);

  const { x0, x1, z0, z1, h } = ROOM, T = 0.24, w = WINDOW, d = DOOR;
  box(x0 - T, d.end + T, -T, 0, z0 - T, z1 + T, floor, 0.5);
  box(x0 - T, x1 + T, h, h + T, z0 - T, z1 + T, ceil, 0.5);
  box(x0 - T, x0, 0, h, z0 - T, z1 + T, wall, 0.5);
  box(x0, x1 + T, 0, h, z1, z1 + T, wall, 0.5);
  box(x0, w.x0, 0, h, z0 - T, z0, wall, 0.5); box(w.x1, x1 + T, 0, h, z0 - T, z0, wall, 0.5);
  box(w.x0, w.x1, 0, w.y0, z0 - T, z0, wall, 0.5); box(w.x0, w.x1, w.y1, h, z0 - T, z0, wall, 0.5);
  box(x1, x1 + 0.12, 0, h, z0, d.z0, wall, 0.5); box(x1, x1 + 0.12, 0, h, d.z1, z1, wall, 0.5); box(x1, x1 + 0.12, d.y1, h, d.z0, d.z1, wall, 0.5);
  // corridor behind the door
  box(x1 + 0.12, d.end + T, 0, h, d.z0 - T, d.z0, conc); box(x1 + 0.12, d.end + T, 0, h, d.z1, d.z1 + T, conc);
  box(d.end, d.end + T, 0, h, d.z0, d.z1, conc); box(x1 + 0.12, d.end, d.y1, d.y1 + T, d.z0, d.z1, conc);

  K.addWindow(); const door = K.addDoor(), valve = K.addPipe(), grate = K.addDrain(), { sun, sky } = K.addDaylight(), bulb = K.addBulb(0xffd9a8, 14, 0, h - 0.4, 0.4);
  await Promise.all([K.outside, K.load()]);
  return { sun, sky, bulb, door, valve, grate, prop };
}
`;
edit('src/layouts.js', `/layout.js';\n`, `/layout.js';\nimport ${id} from './rooms/${id}/layout.js';\n`);
edit('src/layouts.js', '};\n', `  ${id},\n};\n`);
edit('README.md', ' to the address to go straight to one.', `, or \`?room=${id}\` to the address to go straight to one.`);
for (const [p, s] of texts) fs.writeFileSync(p, s);
fs.mkdirSync(home, { recursive: true }); fs.writeFileSync(path.join(home, 'layout.js'), layout); fs.writeFileSync(path.join(home, 'build.js'), builder);
const { code, text } = await step('menu picture', () => run(process.execPath, [path.join(ROOT, 'tools/menu-picture.mjs'), id]), id); console.log(text.trim()); if (code) process.exit(1);
console.log(`Added src/rooms/${id} with layout.js and build.js, and listed it in src/layouts.js. Shape them, reword the README, then: npm run check`); process.exit(0);
