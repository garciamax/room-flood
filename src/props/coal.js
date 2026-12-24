// A lump of coal.
import * as THREE from 'three';
import { assemble, stretch } from '../shapes.js';
import { lump } from '../rock.js';

export default { mass: 4, rel: 1.35, make };

export const coal = (K) => K.surf('dark_rock_02',
  { color: 0x55575a, roughness: 0.85, normalScale: new THREE.Vector2(1.2, 1.2) }, { porous: 0.25 });

async function make(K) {
  return assemble([await coal(K), stretch(lump(0.16, 77, 0, 0, 0, K.LITE ? 3 : 5), 0.9)]);
}
