// An adult folding kick scooter on its two-legged stand, 0.88 m long and 0.95 m high. The front is to +x.
import * as THREE from 'three';
import { assemble, lathe } from '../shapes.js';
import { across, block, rod, swept } from '../lean.js';
import { parts } from '../toys.js';

const R = 0.1, XF = 0.34, XR = -0.34, TOP = 0.93, MID = [0, 0.474, 0];
export default {
  mass: 4.8, rel: 1.6, low: 0.3, make,
  parts: parts(MID, [-0.3, 0.3, 0.085, 0.12, -0.07, 0.07], [0.12, 0.3, 0.12, 0.945, -0.03, 0.03],
    [0.11, 0.17, 0.905, 0.945, -0.235, 0.235], [XF - R, XF + R, 0, 0.2, -0.03, 0.03], [XR - R, XR + R, 0, 0.2, -0.03, 0.03],
    [-0.22, -0.06, 0, 0.1, 0.07, 0.1], [-0.22, -0.06, 0, 0.1, -0.1, -0.07]),
};

// A wheel of polyurethane, 200 mm, with a hub of aluminium. Its lowest point is y = 0.
function wheel(amber, metal, x) {
  const e = 0.014, k = R * 0.6;
  amber.push(lathe([[k, -e], [R * 0.9, -e], [R, -e * 0.6], [R, e * 0.6], [R * 0.9, e], [k, e], [k, -e]], 28)
    .rotateX(Math.PI / 2).translate(x, R, 0));
  metal.push(across(k, 0.02, x, R, 0, 24), across(R * 0.2, 0.036, x, R, 0, 12));
}

function make(K) {
  const alu = [], soft = [], amber = [];
  // the deck with its grip tape, and the rear fork and brake fender
  alu.push(block(-0.3, 0.26, 0.1, 0.118, -0.07, 0.07, 0.012));
  soft.push(block(-0.29, 0.25, 0.117, 0.12, -0.065, 0.065, 0.004));
  for (const s of [-1, 1]) {
    alu.push(block(-0.3, -0.25, 0.085, 0.2, s * 0.03 - 0.006, s * 0.03 + 0.006, 0.003));
    soft.push(rod(0.017, [0.15, TOP, s * 0.11], [0.15, TOP, s * 0.22], 16));             // the foam grips
    alu.push(across(0.013, 0.012, 0.15, TOP, s * 0.226, 12), rod(0.007, [-0.1, 0.09, 0], [-0.18, 0.012, s * 0.08], 10));
    alu.push(block(-0.195, -0.165, 0, 0.012, s * 0.08 - 0.015, s * 0.08 + 0.015, 0.003)); // the stand's feet
  }
  alu.push(block(-0.31, -0.24, 0.195, 0.21, -0.036, 0.036, 0.004), block(-0.13, -0.07, 0.07, 0.1, -0.02, 0.02, 0.004));
  alu.push(across(0.007, 0.08, XR, R, 0, 10));
  const arc = Array.from({ length: 13 }, (_, i) => { const t = 1.1 + (i / 12) * 1.5; return [XR + Math.cos(t) * 0.118, R + Math.sin(t) * 0.118, 0, 0.004]; });
  alu.push(swept(arc, 36, 10, 8));
  // the folding joint, the fork, the stem and the T bar
  alu.push(block(0.2, 0.3, 0.1, 0.17, -0.036, 0.036, 0.008), across(0.006, 0.08, 0.25, 0.135, 0, 10));
  alu.push(block(0.21, 0.3, 0.17, 0.21, -0.04, 0.04, 0.006));
  for (const s of [-1, 1]) alu.push(swept([[0.27, 0.21, s * 0.03, 0.009], [0.3, 0.14, s * 0.032, 0.009], [XF, R, s * 0.03, 0.008]], 16, 10));
  alu.push(across(0.007, 0.08, XF, R, 0, 10), rod(0.02, [0.26, 0.2, 0], [0.15, 0.92, 0], 20));
  alu.push(block(0.125, 0.175, 0.9, 0.945, -0.03, 0.03, 0.006), across(0.011, 0.44, 0.15, TOP, 0, 14));
  wheel(amber, alu, XF); wheel(amber, alu, XR);
  return assemble(
    [K.std({ color: 0xb7bbbe, roughness: 0.35, metalness: 0.7 }, { porous: 0 }), ...alu],
    [K.std({ color: 0x1c1c1c, roughness: 0.9 }, { porous: 0.1 }), ...soft],
    [K.std({ color: 0xc19a5c, roughness: 0.35 }, { porous: 0 }), ...amber],
  );
}
