// Stockfish: three split cod, dried hard in the wind and hung up by their tails on one cord.
import * as THREE from 'three';
import { merge } from '../shapes.js';
import { ringed, swept } from '../lean.js';
import { noise } from '../rock.js';
import { shade } from '../meat.js';

const TOP = 0.29;
export default { mass: 1.4, rel: 0.5, make, loop: [0, TOP, 0], parts: [[0, -0.06, 0, 0.065, 0.22, 0.05]] };
const SKIN = new THREE.Color('#8f6c3c'), PALE = new THREE.Color('#cfa868'), DARK = new THREE.Color('#4d3418');

function make(K) {
  const g = new THREE.Group(), fish = [], cord = [];
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.4, r = 0.036, long = 0.44 + (i % 2) * 0.05;
    const body = swept([
      [0, 0, 0, 0.001], [0, -0.004, 0, 0.02], [0.002, -0.05, 0, 0.011], [0.004, -0.14, 0, 0.024], [0.004, -0.25, 0, 0.045],
      [0, -0.34, 0, 0.052], [-0.004, -long + 0.06, 0, 0.038], [-0.006, -long + 0.01, 0, 0.018], [-0.006, -long, 0, 0.001],
    ], 64, 20, 0.34), p = body.attributes.position;
    for (let k = 0; k < p.count; k++) {             // shrunk and wrinkled
      const x = p.getX(k), y = p.getY(k), z = p.getZ(k), w = noise(x * 50, y * 26 + i * 9, z * 50) - 0.5;
      const tail = y > -0.05 ? 1 + (0.05 + y) * 12 : 1;
      p.setXYZ(k, x * (1 + w * 0.25) * tail, y, (z * (1 + w * 0.5)) / tail + Math.sin(y * 9 + i) * 0.006);
    }
    body.computeVertexNormals();
    fish.push(shade(body, (c, x, y, z) => {
      const n = noise(x * 40, y * 30 + i * 5, z * 40);
      c.copy(SKIN).lerp(PALE, THREE.MathUtils.smoothstep(Math.abs(x) * 20 + n, 0.3, 1.2) * 0.8).lerp(DARK, THREE.MathUtils.smoothstep(n, 0.55, 0.85) * 0.7);
    }).rotateZ(0.05).rotateY(a + 1.2).translate(Math.cos(a) * r, 0.195, Math.sin(a) * r));
    cord.push(swept([[Math.cos(a) * r, 0.16, Math.sin(a) * r, 0.0028], [Math.cos(a) * r * 1.2, 0.2, Math.sin(a) * r * 1.2, 0.0028], [0, 0.26, 0, 0.0028]], 14, 6));
    cord.push(ringed(0.014, 0.003).rotateX(Math.PI / 2).translate(Math.cos(a) * r, 0.158, Math.sin(a) * r));
  }
  cord.push(swept([[0, 0.255, 0, 0.004], [0.012, 0.272, 0, 0.003], [0, TOP + 0.002, 0, 0.003], [-0.012, 0.272, 0, 0.003], [0, 0.255, 0, 0.004]], 22, 7));
  merge(fish, K.std({ vertexColors: true, roughness: 0.75 }, { porous: 0.3 }), g);
  merge(cord, K.std({ color: 0xbfa678, roughness: 0.95 }, { porous: 0.5 }), g); return g;
}
