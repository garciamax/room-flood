// A butcher's cleaver, 33 cm long, lying on its side. The edge looks to +z.
import * as THREE from 'three';
import { assemble } from '../shapes.js';
import { block, upright } from '../lean.js';
import { cut } from '../toys.js';

export default { mass: 0.95, rel: 4.6, make, parts: [[0.066, 0, 0.002, 0.098, 0.005, 0.05], [-0.098, 0, -0.026, 0.066, 0.011, 0.015]] };

function make(K) {
  const steel = K.std({ color: 0xc3c8ca, roughness: 0.24, metalness: 1 }, { porous: 0 }), wood = K.std({ color: 0x5a3219, roughness: 0.55 }, { porous: 0.3 });
  const brass = K.std({ color: 0xc9a254, roughness: 0.3, metalness: 1 }, { porous: 0 });
  const outline = [[-0.025, 0.01], [-0.016, -0.05], [0.165, -0.05], [0.168, 0.05], [-0.01, 0.054], [-0.025, 0.044]], hole = new THREE.Path().absarc(0.143, 0.03, 0.008, 0, 7, true);
  const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))); s.holes.push(hole);
  const blade = new THREE.ExtrudeGeometry(s, { depth: 0.0035, bevelEnabled: false }).translate(0, 0, -0.00175), p = blade.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.045) p.setZ(i, p.getZ(i) * 0.12);   // ground thin along the edge
  blade.computeVertexNormals(); blade.rotateX(Math.PI / 2);
  const tang = cut([[-0.165, 0.014], [-0.02, 0.014], [-0.02, 0.042], [-0.165, 0.042]], -0.0018, 0.0018, 0.0005).rotateX(Math.PI / 2);
  const scales = [-1, 1].map((k) => block(-0.168, -0.026, Math.min(k * 0.0018, k * 0.0115), Math.max(k * 0.0018, k * 0.0115), 0.013, 0.043, 0.0042));
  const pins = [-0.145, -0.097, -0.048].map((x) => upright(0.004, 0.0242, x, 0, 0.028));
  const g = assemble([steel, blade, tang], [wood, ...scales], [brass, ...pins]);
  for (const m of g.children) m.geometry.rotateX(Math.PI);   // so that the edge, drawn at -y, looks to +z
  return g;
}
