import * as THREE from 'three';
import { DOOR, ROOM, WINDOW } from '../../config.js';
import { makeKit } from '../../kit.js';
import { terry } from '../../shapes.js';
import { addCupboards, addGlass, addMirror, addSpots, addTowels } from './joinery.js';
import { addDoorWall } from './doorwall.js';
import { FRONT, PANE } from './layout.js';
import { gather } from './parts.js';
import { blackMarble, blueTiles, floorTiles, ribbedTiles, waveTiles, whiteMarble, whiteTiles } from './textures.js';
import { addShower, addSink, addToilet } from './water.js';

export async function build(scene, renderer) {
  const K = await makeKit(scene, renderer), { std, surf, prop } = K, { paint, doorPaint, conc } = K.mats, an = renderer.capabilities.getMaxAnisotropy();
  const tone = (...c) => new THREE.Color(...c), wet = (porous, shell = false) => ({ porous, shell });
  const [plaster, oak, oakDark, towelBlue, towelWhite] = await Promise.all([
    surf('painted_plaster_wall', { color: tone(1.55, 1.54, 1.68), normalScale: new THREE.Vector2(0.2, 0.2) }, wet(0.5)),
    surf('plywood', { color: tone(1.02, 0.72, 0.46), roughness: 0.75 }, wet(0.3)), surf('plywood', { color: tone(0.72, 0.5, 0.33), roughness: 0.8 }, wet(0.3)),
    terry(K, 0x7fb4ea), terry(K, 0xe9ecf4),
  ]);
  const black = blackMarble(an), metal = (color, roughness) => std({ color, roughness, metalness: 1 }, wet(0));
  const M = {
    plaster, oak, oakDark, towelBlue, towelWhite, dark: K.mats.dark,
    floor: std(floorTiles(an), wet(0.08)), blue: std(blueTiles(an), wet(0.03)), ribbed: std(ribbedTiles(an), wet(0.05)),
    wave: std(waveTiles(an), wet(0.08)), white: std({ color: 0xeeeef4, roughness: 0.3 }, wet(0)), foot: std(whiteTiles(an), wet(0.05)),
    marble: std(black, wet(0)), marbleOut: std(black, wet(0, true)), marbleWhite: std(whiteMarble(an), wet(0.05)),
    stone: std({ color: 0x1b2338, roughness: 0.25 }, wet(0.05)), navy: std({ color: 0x14295c, roughness: 0.38 }, wet(0.08)), black: std({ color: 0x0c0f18, roughness: 0.35 }, wet(0)),
    china: std({ color: 0xf6f6fa, roughness: 0.08 }, wet(0)), chinaOut: std({ color: 0xf6f6fa, roughness: 0.08 }, wet(0, true)), seat: std({ color: 0xf0f0f5, roughness: 0.2 }, wet(0)),
    brass: metal(0xdba650, 0.24), chrome: metal(0xc9ced6, 0.12), steel: metal(0x8f9bb0, 0.28), paper: std({ color: 0xf7f5f0, roughness: 0.95, side: THREE.DoubleSide }, wet(0.6)),
    glow: std({ color: 0xffffff, emissive: 0xe6efff, emissiveIntensity: 6 }, wet(0)),
  };
  M.pale = std({ color: 0xe9e8f0, roughness: 0.42 }, wet(0.1));
  M.frost = std({ color: 0xf4f8ff, emissive: 0xe4eeff, emissiveIntensity: 2.4, roughness: 0.5 }, wet(0));
  // the frame round it, with some of its light on it
  M.sash = std({ color: 0xf0f1f6, emissive: 0xdfe8fb, emissiveIntensity: 0.3, roughness: 0.4 }, wet(0.05));
  paint.color.set(0x1a2030); doorPaint.color.set(0x1b3468);

  // --- the shell
  const G = gather(scene), { slab } = G, { x0, x1, z0, z1, h } = ROOM, T = 0.24, w = WINDOW, d = DOOR, px = x1 + 0.12;
  slab(M.floor, x0 - T, d.end + T, -T, 0, z0 - T, z1 + T); slab(plaster, x0 - T, x1 + T, h, h + T, z0 - T, z1 + T);
  slab(plaster, x0 - T, x0, 0, h, z0 - T, z1 + T); slab(plaster, x0, x1 + T, 0, h, z1, z1 + T);
  slab(plaster, x0, w.x0, 0, h, z0 - T, z0); slab(plaster, w.x1, x1 + T, 0, h, z0 - T, z0); slab(plaster, w.x0, w.x1, 0, w.y0, z0 - T, z0); slab(plaster, w.x0, w.x1, w.y1, h, z0 - T, z0);
  slab(plaster, x1, px, 0, h, z0, d.z0); slab(plaster, x1, px, d.y1, h, d.z0, d.z1);
  const q = PANE; slab(plaster, x1, px, 0, h, d.z1, q.z0); slab(plaster, x1, px, 0, h, q.z1, z1);
  slab(plaster, x1, px, 0, q.y0, q.z0, q.z1); slab(plaster, x1, px, q.y1, h, q.z0, q.z1);
  slab(conc, px, d.end + T, 0, h, d.z0 - T, d.z0); slab(conc, px, d.end + T, 0, h, d.z1, d.z1 + T); slab(conc, d.end, d.end + T, 0, h, d.z0, d.z1); slab(conc, px, d.end, d.y1, d.y1 + T, d.z0, d.z1);

  // --- tiles: waves over a plain foot on the wall of the sink, blue with a pale strip in the shower
  const t = 0.012, foot = 0.25, mid = [0.55, 1.2];
  slab(M.wave, FRONT, x1, foot, h, z1 - t, z1); slab(M.foot, FRONT, x1, 0, foot, z1 - t - 0.004, z1);
  slab(M.blue, x0, FRONT - 0.02, 0, h, z1 - t, z1);
  slab(M.blue, x0, x0 + t, 0, h, -0.05, mid[0]); slab(M.ribbed, x0, x0 + t + 0.004, 0, h, ...mid); slab(M.blue, x0, x0 + t, 0, h, mid[1], z1);
  slab(M.foot, FRONT, x1, 0, foot, z0, z0 + t);

  addGlass(scene, K, G, M); addCupboards(G, M); addTowels(G, M); addDoorWall(scene, K, G, M);
  const glass = addMirror(scene, G, M), turns = { ...addSink(scene, G, M), ...addShower(scene, G, M), ...addToilet(scene, G, M) };
  addSpots(G, M, [[-1.08, 0.45], [-1.08, 1.3], [0.4, -0.6], [0.4, 1], [1.9, -0.6], [1.9, 1], [3.3, -0.6], [3.3, 1]]);
  G.done();

  K.addWindow(); const door = K.addDoor(), grate = K.addDrain(), { sun, sky } = K.addDaylight();
  const bulb = K.addBulb(0xd8e2ff, 7, 1.5, h - 0.4, 0.1);
  K.addBulb(0x2b8cff, 9, -1.05, h - 0.35, 0.9, 3.2);    // the shower glows blue
  await Promise.all([K.outside, K.load()]);
  return { sun, sky, bulb, door, grate, prop, glass, turn: (id, open) => turns[id](open) };
}
