// The toy track: sleepers and two rails along the loop in TRAIN. top: how high the rails are above what the
// track lies on, base: how high that is.
import * as THREE from 'three';
import { painted } from './shapes.js';
import { rails } from './rails.js';

const GAUGE = 0.0275, SLEEPER = 0.046;

export function addTrack(scene, K, T, top, base = 0) {
  const path = rails(T), wood = [], steel = [];
  const along = (s, long, y0, y1, across, off, list, tilt = 0) => {
    const p = path.on(s), g = new THREE.BoxGeometry(long, y1 - y0, across).translate(0, (y0 + y1) / 2, off);
    list.push(g.rotateY(p.turn + tilt).translate(p.x, 0, p.z));
  };
  const n = Math.round(path.length / SLEEPER), bits = K.LITE ? n : n * 2;
  for (let i = 0; i < n; i++) along((i / n) * path.length, 0.018, 0, 0.007, 0.088, 0, wood);
  for (let i = 0; i < bits; i++) {
    const long = path.length / bits;
    for (const s of [-1, 1]) {
      const wide = long * (1 + Math.max(0, (s * GAUGE) / T.r)) + 0.0008;   // the outer rail of a bend is longer
      along((i + 0.5) * long, wide, 0.006, top, 0.005, s * GAUGE, steel);
    }
  }
  const g = painted(K, [['#7a4a26', wood], ['#8d959a', steel]], { roughness: 0.45 }, { porous: 0.1 });
  g.position.y = base; g.children[0].castShadow = false; scene.add(g);
}
