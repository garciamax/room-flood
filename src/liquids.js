// What the room can be filled with, one at a time. Only settings: every number that makes one liquid different from
// another is here. filling.js says which one it is, water-sim.js moves them, shared.js and pipeline.js draw them.
// After changing a number: npm run liquids <id>, and look at .check/liquids.png.
//
// Look
//   swatch   colour in the menu and in the bucket, as in CSS
//   absorb   how fast it swallows red, green and blue light, per metre. 23 leaves a tenth after 10 cm
//   cloud    how fast it hides what is behind it, per metre: 0 is clear, 400 is milk
//   body     the colour of that cloudiness, red green blue from 0 to 1, in linear light
//   froth    colour of its foam
//   calm     0 ripples like water, 1 has no fine ripples at all
// Movement
//   visc     how thick it is: kinematic viscosity in m2/s. Water has 4e-6 here
//   hold     how steep it can stand without flowing, in m2/s2: 0.01 leaves mud 5 cm deep
//   dens     how heavy it is; water is 1
//   grip     how much it slows things and people in it; 0 is like water
//   loose    0 for a liquid. Above 0 it is a heap of grains: nothing floats in it, what falls on it lies on top, and
//            only the bucket pours it. The number is how deep a person sinks in, in metres
//   fizz     how much foam it makes, and fade: how much of that goes in a second. Water has 1 and 1.1
//   lather   how much of its surface is foam even when it lies still, 0 to 1.4. It draws
//            heaped and dull in the colour of froth, so earth and snow have it too
//   splash   how much it sprays, 1 is like water
//   jet      what it does to the stream: speed, spread, size of the drops and mist, each times this
// Only for what turns into foam after it was poured; see swelling.js
//   rise     times: how many times as much it becomes. speed: how much of it turns each second. settle: how much of
//            the gas leaves each second, until only rest of it is there, 0 to 1
//   stripe   colour as in CSS, how well it covers, and how many litres are poured from one stripe to the next
// What it leaves
//   stain    colour as in CSS and how well it covers, 0 to 1. Water washes it off
const WATER_JET = { speed: 1, spread: 1, size: 1, mist: 1 };

export const LIQUIDS = [
  {
    id: 'water', name: 'Water', swatch: '#5f9fb0',
    // Only for a room flooded with something else: every other room has its own water.
    absorb: [0.42, 0.13, 0.11], cloud: 0.05, body: [0.05, 0.115, 0.105], froth: [1, 1, 1], calm: 0,
    visc: 4e-6, hold: 0, dens: 1, grip: 0, loose: 0, fizz: 1, fade: 1.1, lather: 0, splash: 1, jet: WATER_JET, stain: null,
  },
  {
    id: 'slime', name: 'Slime', swatch: '#5fd01c',
    absorb: [26, 2.5, 48], cloud: 16, body: [0.14, 0.72, 0.03], froth: [0.7, 1, 0.45], calm: 1,
    visc: 0.03, hold: 0.004, dens: 1.05, grip: 5, loose: 0, fizz: 0, fade: 3, lather: 0, splash: 0.05,
    jet: { speed: 0.62, spread: 0.25, size: 2, mist: 0 }, stain: { color: '#6fc72b', cover: 0.45 },
  },
  {
    id: 'beer', name: 'Beer', swatch: '#e0981c',
    absorb: [1.2, 6, 34], cloud: 1.6, body: [0.85, 0.42, 0.05], froth: [1.06, 0.98, 0.8], calm: 0,
    visc: 6e-6, hold: 0, dens: 1.01, grip: 0, loose: 0, fizz: 1.8, fade: 0.09, lather: 0, splash: 1,
    jet: WATER_JET, stain: { color: '#b98a45', cover: 0.12 },
  },
  {
    id: 'mud', name: 'Mud', swatch: '#6b4a2c',
    absorb: [8, 14, 22], cloud: 500, body: [0.17, 0.095, 0.045], froth: [0.5, 0.38, 0.26], calm: 0.7,
    visc: 0.0015, hold: 0.008, dens: 1.5, grip: 3, loose: 0, fizz: 0.15, fade: 2.5, lather: 0, splash: 0.4,
    jet: { speed: 0.8, spread: 0.8, size: 1.5, mist: 0.1 }, stain: { color: '#5c4128', cover: 0.92 },
  },
  {
    id: 'paint', name: 'Blue paint', swatch: '#1746c8',
    absorb: [9, 6, 1.5], cloud: 900, body: [0.008, 0.06, 0.5], froth: [0.3, 0.5, 1], calm: 0.35,
    visc: 8e-5, hold: 0, dens: 1.2, grip: 0.4, loose: 0, fizz: 0.4, fade: 2, lather: 0, splash: 0.7,
    jet: { speed: 0.95, spread: 0.8, size: 1.2, mist: 0.4 }, stain: { color: '#1c4bd0', cover: 0.97 },
  },
  {
    id: 'cola', name: 'Cola', swatch: '#3a1a0c',
    absorb: [45, 110, 210], cloud: 0.5, body: [0.16, 0.05, 0.015], froth: [0.95, 0.76, 0.52], calm: 0,
    visc: 6e-6, hold: 0, dens: 1.04, grip: 0, loose: 0, fizz: 3, fade: 0.8, lather: 0, splash: 1,
    jet: WATER_JET, stain: { color: '#5a3520', cover: 0.3 },
  },
  {
    id: 'tea', name: 'Tea', swatch: '#a8480f',
    absorb: [7, 27, 95], cloud: 0.6, body: [0.4, 0.12, 0.02], froth: [1, 0.86, 0.66], calm: 0,
    visc: 4e-6, hold: 0, dens: 1, grip: 0, loose: 0, fizz: 0.6, fade: 1.6, lather: 0, splash: 1,
    jet: WATER_JET, stain: { color: '#96632f', cover: 0.32 },
  },
  {
    id: 'milk', name: 'Milk', swatch: '#f4f0e2',
    absorb: [0.2, 0.5, 1.4], cloud: 380, body: [0.9, 0.87, 0.77], froth: [1.06, 1.03, 0.96], calm: 0,
    visc: 8e-6, hold: 0, dens: 1.03, grip: 0, loose: 0, fizz: 1.1, fade: 0.5, lather: 0, splash: 1,
    jet: WATER_JET, stain: { color: '#ece8da', cover: 0.35 },
  },
  {
    // Runs until it lies flat, however slowly: that is why it has no hold.
    id: 'honey', name: 'Honey', swatch: '#d07c08',
    absorb: [1.6, 8, 75], cloud: 5, body: [0.84, 0.39, 0.015], froth: [1, 0.8, 0.42], calm: 1,
    visc: 0.05, hold: 0, dens: 1.42, grip: 8, loose: 0, fizz: 0, fade: 3, lather: 0, splash: 0.03,
    jet: { speed: 0.55, spread: 0.15, size: 2, mist: 0 }, stain: { color: '#d8921f', cover: 0.4 },
  },
  {
    // Crude oil. Black, brown only where it is a film; lighter than water, so things lie deeper in it.
    id: 'oil', name: 'Oil', swatch: '#17110c',
    absorb: [40, 75, 150], cloud: 200, body: [0.034, 0.018, 0.008], froth: [0.16, 0.09, 0.04], calm: 0.6,
    visc: 6e-5, hold: 0, dens: 0.87, grip: 0.5, loose: 0, fizz: 0.25, fade: 1.8, lather: 0, splash: 0.65,
    jet: { speed: 0.92, spread: 0.7, size: 1.3, mist: 0.2 }, stain: { color: '#1a120b', cover: 0.93 },
  },
  {
    // Bath foam. Nearly all of it is air: it stands in heaps, and only what is lighter still stays on top.
    id: 'foam', name: 'Foam', swatch: '#eef4f8',
    absorb: [0.3, 0.2, 0.15], cloud: 90, body: [0.86, 0.9, 0.93], froth: [1.05, 1.06, 1.08], calm: 1,
    visc: 0.004, hold: 0.4, dens: 0.08, grip: 0.6, loose: 0, fizz: 1, fade: 0.05, lather: 1.2, splash: 0.05,
    jet: { speed: 0.6, spread: 0.6, size: 2.2, mist: 0.1 }, stain: { color: '#eef2f4', cover: 0.15 },
  },
  {
    // Elephant toothpaste: peroxide, soap and something that sets it off. A splash of it becomes a hill of hot foam.
    id: 'toothpaste', name: 'Toothpaste', swatch: '#ff5a36',
    absorb: [0.3, 0.3, 0.3], cloud: 120, body: [0.93, 0.86, 0.83], froth: [1.05, 1.0, 0.97], calm: 1,
    visc: 0.006, hold: 0.6, dens: 0.15, grip: 1.5, loose: 0, fizz: 1, fade: 0.05, lather: 1.2, splash: 0.1,
    rise: { times: 18, speed: 0.6, settle: 0.04, rest: 0.25 }, stripe: { color: '#f0421c', cover: 0.9, every: 22 },
    jet: { speed: 0.7, spread: 0.5, size: 1.8, mist: 0.1 }, stain: { color: '#ef6a48', cover: 0.3 },
  },
  {
    // Loose garden soil. Dull like foam, in brown: it lies where it lands, and people walk on top of it.
    id: 'earth', name: 'Earth', swatch: '#4a3524',
    absorb: [30, 45, 70], cloud: 900, body: [0.07, 0.046, 0.028], froth: [0.125, 0.082, 0.05], calm: 1,
    visc: 0.004, hold: 0.8, dens: 1.4, grip: 12, loose: 0.04, fizz: 0, fade: 0.05, lather: 1.2, splash: 0.15,
    jet: { speed: 0.7, spread: 1.3, size: 1.1, mist: 0.2 }, stain: { color: '#3a2b1e', cover: 0.8 },
  },
  {
    // Settled snow, a third of the weight of water: people sink in to the knee.
    id: 'snow', name: 'Snow', swatch: '#dfeaf6',
    absorb: [0.6, 0.25, 0.12], cloud: 300, body: [0.86, 0.92, 1], froth: [1.04, 1.08, 1.1], calm: 1,
    visc: 0.003, hold: 0.55, dens: 0.3, grip: 1.5, loose: 0.25, fizz: 0, fade: 0.05, lather: 1.2, splash: 0.15,
    jet: { speed: 0.7, spread: 1.5, size: 1, mist: 1.5 }, stain: { color: '#f2f6fa', cover: 0.5 },
  },
];

// The same list for one room: first what the room itself floods with, which then changes places with water.
// That one looks as the room says and moves like water, as it did before anything else could be poured.
export function liquidsOf(own = 'water') {
  const L = [...LIQUIDS], k = L.findIndex((l) => l.id === own); if (k < 1) return L;
  const { id, name, swatch } = L[k]; L[k] = LIQUIDS[0]; L[0] = { ...LIQUIDS[0], id, name, swatch };
  return L;
}

export const liquidAt = (id) => LIQUIDS.findIndex((l) => l.id === id);
