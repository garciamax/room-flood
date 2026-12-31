// Runs experiments with the tap a player can place (tools/try-tap-sim.mjs), and takes pictures of it.
import path from 'node:path';
import { ROOT, OUT, run } from './util.mjs';
import { openRoom, savePicture } from './game.mjs';
import { step } from './metrics.mjs';

export const SCENES = {
  'wall 1': { scene: 'wall', open: 1 }, 'wall 0.5': { scene: 'wall', open: 0.5 }, 'wall 0.2': { scene: 'wall', open: 0.2 },
  eight: { scene: 'eight' }, under: { scene: 'under' }, crate: { scene: 'crate' },
};
export const SAY = {
  'wall 1': 'on a wall, 1.1 m up, all the way open', 'wall 0.5': 'the same, half open', 'wall 0.2': 'the same, a fifth open',
  eight: 'eight on two walls', under: 'half a metre under water', crate: 'on a crate that floats',
};

// scene: a name from SCENES. The others: set, liquid, seconds, seed. The numbers come as table() in try.mjs wants them.
export async function tapSim({ scene, ...job }) {
  const args = [path.join(ROOT, 'tools/try-tap-sim.mjs'), JSON.stringify({ ...SCENES[scene], ...job })];
  const { code, text } = await run(process.execPath, args, { timeout: 120000 });
  try { const { numbers, ...rest } = JSON.parse(text.trim().split('\n').at(-1)); return { summary: { numbers }, ...rest }; } catch {
    throw new Error(`the experiment "${scene}" stopped (code ${code}): ${text.trim().slice(0, 500)}`);
  }
}

// A difference smaller than this is nothing a person would see, however sure it is.
const LEAST = [
  [/asked/, 0.05], [/came/, 0.2], [/lands/, 0.5], [/landing/, 0.3], [/unbroken/, 1], [/hole/, 1], [/strands/, 0.05],
  [/stream across/, 0.1], [/uneven/, 1], [/gap/, 0.05], [/area/, 0.1], [/depth/, 0.05], [/air/, 10], [/rings/, 3],
  [/fastest/, 0.02], [/drifts|at most, m/, 0.03], [/tilt/, 0.5],
];
export const least = (k) => LEAST.find(([name]) => name.test(k))?.[1] ?? 0;

// --- pictures, from the sandbox of the lab.
const PAGE = `(() => {
  const f = window.flood, T = window.tool, P = (window.taps = {}), Z = 3;
  const look = (e, a) => { const [x, y, z] = a.map((v, i) => v - e[i]); T.look(...e, Math.atan2(-x, -z), Math.asin(y / Math.hypot(x, y, z))); };
  const put = (e, a, open) => {
    look(e, a); f.camera.updateMatrixWorld(); f.pick(5); const { spigots } = f.game, n = spigots.list.length; f.game.press();
    if (spigots.list.length === n) throw new Error('no tap can be put at ' + a + ': ' + (spigots.aim?.why ?? 'nothing there'));
    spigots.set(spigots.list.at(-1), open);
  };
  const fill = (h) => { const { sim } = f, NX = sim.h.length / (sim.u.length - sim.h.length);
    for (let c = 0; c < sim.h.length; c++) if (c % NX < sim.iDoor) sim.h[c] = Math.max(sim.h[c], h - sim.b[c]); };
  const start = (k) => { T.fresh(); f.game.fill(k); T.go(0.3); };
  const wall = (k, open) => { start(k); put([0.4, 1.4, 1.5], [0.4, 1.1, Z], open); f.pick(0); };
  const shoot = (t, e, a) => { look(e, a); T.go(t); return T.picture(); };
  const CLOSE = [[0.02, 1.0, 2.5], [0.4, 0.9, 2.9]];
  P.shot = (name, k) => ({
    open() { wall(k, 1); return shoot(1.5, ...CLOSE); },
    half() { wall(k, 0.5); return shoot(1.5, ...CLOSE); },
    fifth() { wall(k, 0.2); return shoot(1.5, ...CLOSE); },
    floor() { wall(k, 1); return shoot(4, [-0.4, 1.2, 1.7], [0.4, 0.5, 2.9]); },
    eight() { start(k); for (let i = 0; i < 8; i++) put([-1 + i * 0.4, 1.4, 1.5], [-1 + i * 0.4, 1.1, Z], 1);
      f.pick(0); return shoot(2, [0.4, 1.3, 1], [0.4, 0.6, 3]); },
    under() { start(k); fill(0.8); put([0.4, 0.5, 1.6], [0.4, 0.5, Z], 1); f.pick(0); return shoot(2, [0.05, 0.6, 2.4], [0.4, 0.48, 2.9]); },
    crate() { start(k); fill(0.6); T.go(3); const { x, y, z } = f.phys.bodies[0].pos; put([x, y + 1, z + 0.8], [x, y, z], 1);
      f.pick(0); const b = f.phys.bodies[0].pos; return shoot(2, [b.x + 0.5, 1.2, b.z + 0.8], [b.x, 0.7, b.z]); },
  })[name]();
})()`;
export const SHOTS = ['open', 'half', 'fifth', 'floor', 'eight', 'under', 'crate'];

// One row of pictures for each side: [[text, file], ...]. A page takes its settings from the address.
export async function tapPictures(dist, [name, set], liquid, k, i) {
  const page = await openRoom(dist, 'lab', { tap: { tap: set }, width: 720, height: 450 }), row = [];
  try {
    await page.evaluate(PAGE);
    for (const shot of SHOTS) {
      const p = await step('picture', () => page.evaluate(`taps.shot('${shot}', ${k})`), shot, { side: name });
      const file = `try-tap/${i}-${shot}.png`; savePicture(path.join(OUT, file), p.url);
      row.push([`${liquid === 'water' ? '' : `${liquid}, `}${shot}: ${name}`, file]);
    }
    if (page.errors.length) throw new Error(`errors in the browser: ${page.errors[0]}`);
  } finally { await page.close(); }
  return row;
}
