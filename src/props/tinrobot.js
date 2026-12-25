// A tin robot, 27 cm tall, with a key in its back. It looks along +x.
import * as THREE from 'three';
import { painted } from '../shapes.js';
import { across, along, bead, block, rod, upright } from '../lean.js';
import { parts } from '../toys.js';

const MID = [0.001, 0.1355, 0];
export default {
  mass: 0.55, rel: 0.42, low: 0.5, make,
  parts: parts(MID,
    [-0.045, 0.055, 0, 0.026, -0.052, 0.052], [-0.024, 0.024, 0.026, 0.092, -0.046, 0.046],
    [-0.036, 0.036, 0.088, 0.182, -0.056, 0.056], [-0.03, 0.032, 0.182, 0.244, -0.038, 0.038],
    [-0.016, 0.05, 0.075, 0.172, 0.058, 0.084], [-0.016, 0.05, 0.075, 0.172, -0.084, -0.058]),
};

function make(K) {
  const teal = [], red = [], steel = [], dark = [], glow = [], cream = [];
  teal.push(block(-0.036, 0.036, 0.088, 0.18, -0.056, 0.056, 0.008), block(-0.03, 0.03, 0.188, 0.242, -0.038, 0.038, 0.008));
  steel.push(upright(0.018, 0.012, 0, 0.184, 0, 24), upright(0.022, 0.008, 0, 0.086, 0, 24));
  for (const s of [-1, 1]) {
    red.push(block(-0.045, 0.055, 0, 0.026, s * 0.03 - 0.022, s * 0.03 + 0.022, 0.007));
    for (let i = 0; i < 5; i++) steel.push(upright(i % 2 ? 0.0145 : 0.017, 0.013, 0, 0.032 + i * 0.0125, s * 0.029, 20));
    // an arm: a shoulder, a forearm that reaches forward, a claw
    steel.push(across(0.014, 0.012, 0, 0.158, s * 0.061)); teal.push(rod(0.0105, [0, 0.158, s * 0.072], [0.004, 0.112, s * 0.074], 16));
    red.push(bead(0.0125, 0.004, 0.11, s * 0.074), rod(0.0095, [0.004, 0.11, s * 0.074], [0.034, 0.094, s * 0.071], 16));
    steel.push(new THREE.TorusGeometry(0.011, 0.0042, 10, 22, 4.6).rotateZ(0.85).translate(0.043, 0.088, s * 0.071));
    glow.push(along(0.0105, 0.006, 0.031, 0.22, s * 0.017, 20)); dark.push(along(0.0135, 0.004, 0.0305, 0.22, s * 0.017, 24), along(0.0042, 0.003, 0.0345, 0.22, s * 0.017, 12));
    steel.push(across(0.012, 0.007, 0, 0.215, s * 0.04, 20)); red.push(across(0.0075, 0.007, 0, 0.215, s * 0.045, 16));
  }
  // a grille for a mouth, and dials on the chest
  dark.push(block(0.028, 0.0315, 0.196, 0.207, -0.02, 0.02, 0.001));
  for (let i = -3; i <= 3; i++) steel.push(block(0.029, 0.0325, 0.196, 0.207, i * 0.0055 - 0.0008, i * 0.0055 + 0.0008, 0.0004));
  cream.push(block(0.034, 0.038, 0.102, 0.168, -0.042, 0.042, 0.0015));
  [-0.022, 0.022].forEach((z, i) => {
    dark.push(along(0.0145, 0.003, 0.0385, 0.146, z, 28)); steel.push(new THREE.TorusGeometry(0.0145, 0.0018, 8, 28).rotateY(Math.PI / 2).translate(0.0395, 0.146, z));
    glow.push(rod(0.0009, [0.0405, 0.142, z], [0.0405, 0.155, z + (i ? 0.005 : -0.005)], 6));
  });
  [red, glow, teal, red].forEach((c, i) => c.push(along(0.0055, 0.005, 0.0395, 0.115, (i - 1.5) * 0.018, 16)));
  // the aerial, and the key
  steel.push(upright(0.0022, 0.022, 0, 0.253, 0, 10)); red.push(bead(0.006, 0, 0.265, 0));
  steel.push(along(0.0035, 0.02, -0.044, 0.135, 0, 12));
  for (const s of [-1, 1]) steel.push(new THREE.TorusGeometry(0.0085, 0.003, 8, 20).rotateY(Math.PI / 2).translate(-0.051, 0.135, s * 0.0095));
  return painted(K, [
    ['#2c8f94', teal], ['#c9281b', red], ['#b9bfc1', steel], ['#1b1f22', dark], ['#ffd23e', glow], ['#ece4cd', cream],
  ], { roughness: 0.24, metalness: 0.25 });
}
