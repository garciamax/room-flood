// A tin rocket from an old comic, 44 cm tall, standing on its four fins.
import * as THREE from 'three';
import { lathe, painted } from '../shapes.js';
import { bead, ringed, upright } from '../lean.js';
import { cut, parts } from '../toys.js';

const MID = [0, 0.22, 0], LEG = 0.115;
export default {
  mass: 0.5, rel: 0.26, low: 0.5, make,
  parts: parts(MID, [-0.044, 0.044, 0.07, 0.3, -0.044, 0.044], [-0.024, 0.024, 0.3, 0.44, -0.024, 0.024],
    [-LEG, LEG, 0, 0.13, -0.006, 0.006], [-0.006, 0.006, 0, 0.13, -LEG, LEG]),
};

// How thick it is at a height, from the engine to the needle.
const thick = [[0.028, 0.055], [0.036, 0.07], [0.049, 0.12], [0.055, 0.18], [0.054, 0.23], [0.045, 0.29], [0.031, 0.345], [0.013, 0.392], [0.004, 0.408]];
const skin = new THREE.CatmullRomCurve3(thick.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal').getSpacedPoints(45);
const slice = (from, to, more = 0) => {
  const pts = skin.filter((p) => p.y >= from - 0.005 && p.y <= to + 0.005).map((p) => [p.x + more, p.y]);
  return lathe([[0.0005, pts[0][1]], ...pts, [0.0005, pts.at(-1)[1]]], 32);
};

function make(K) {
  const red = [slice(0.055, 0.1), slice(0.32, 0.41)], cream = [slice(0.1, 0.32)], steel = [], glass = [], blue = [];
  blue.push(slice(0.125, 0.14, 0.0008), slice(0.3, 0.312, 0.0008));
  steel.push(upright(0.0022, 0.034, 0, 0.42, 0, 10), bead(0.0045, 0, 0.4355, 0), upright(0.02, 0.022, 0, 0.047, 0, 28, 0.026));
  // fins, each a blade with a foot
  const fin = [[0.03, 0.075], [0.075, 0.045], [0.102, 0], [0.115, 0], [0.113, 0.05], [0.09, 0.115], [0.045, 0.165]];
  for (let i = 0; i < 4; i++) red.push(cut(fin, -0.005, 0.005, 0.002).rotateY((i * Math.PI) / 2));
  for (const s of [-1, 1]) for (const [y, r] of [[0.255, 0.017], [0.205, 0.012]]) {
    const out = skin.find((p) => p.y >= y).x;
    glass.push(new THREE.SphereGeometry(r, 16, 6, 0, 7, 0, Math.PI / 2).scale(1, 0.35, 1).rotateX((s * Math.PI) / 2).translate(0, y, s * (out - 0.0015)));
    steel.push(ringed(r, 0.003).translate(0, y, s * (out - 0.0005)));
  }
  for (let i = 0; i < 24; i++) {                    // rivets
    const a = (i / 24) * Math.PI * 2, r = skin.find((p) => p.y >= 0.158).x;
    steel.push(bead(0.0019, Math.cos(a) * r, 0.158, Math.sin(a) * r, [1, 1, 1], 6));
  }
  return painted(K, [['#c9281b', red], ['#f1ead8', cream], ['#c3c8ca', steel], ['#1d5d86', glass], ['#1c5fa8', blue]],
    { roughness: 0.22, metalness: 0.2 });
}
