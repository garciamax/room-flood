// Every setting of a liquid that can be changed while the game runs: its range, its unit and what it does.
// The sliders of the lab (panel.js) and `npm run try` both work from this list. It needs neither page nor graphics
// card. A new number in src/liquids.js belongs here too; npm run check says so if it is missing.
//
//   key     where it is in src/liquids.js: jet.speed is speed inside jet, absorb.0 the first of three
//   type    left out for a number; 'light' for red, green and blue in linear light, 'css' for a colour as in CSS
//   log     the slider goes by powers, for what spans a thousandfold
//   only    just for liquids that have it at all: what swells
//   water   plain water has it too. The rest of water is set by each room or fixed in the solver
export const PARAMS = [
  { key: 'visc', group: 'Movement', name: 'Thickness', unit: 'm²/s', min: 1e-6, max: 0.3, log: true, hint: 'Kinematic viscosity. Water has 0.000004, slime 0.03' },
  { key: 'hold', group: 'Movement', name: 'Stiffness', unit: 'm²/s²', min: 0, max: 1, hint: 'How steep it stands without flowing. 0.01 leaves mud 5 cm deep, 0.5 a heap of foam' },
  { key: 'dens', group: 'Movement', name: 'Weight', unit: '× water', min: 0.02, max: 3, hint: 'Things float higher in what is heavier, and sink in foam' },
  { key: 'grip', group: 'Movement', name: 'Drag on things', unit: '', min: 0, max: 20, hint: 'How much it slows things and people. 0 is like water' },
  { key: 'loose', group: 'Movement', name: 'Loose', unit: 'm', min: 0, max: 0.6, hint: '0 is a liquid. Above 0 nothing floats, only the bucket pours it, and a person sinks in this deep' },
  { key: 'fizz', group: 'Foam and spray', name: 'Foam made', unit: '× water', min: 0, max: 6, hint: 'How easily it foams' },
  { key: 'fade', group: 'Foam and spray', name: 'Foam fading', unit: '1/s', min: 0.02, max: 5, log: true, hint: 'How fast the foam goes. Low keeps a head like beer' },
  { key: 'lather', group: 'Foam and spray', name: 'Foam always there', unit: '', min: 0, max: 1.4, hint: 'How heaped and dull it is even when it lies still, in the foam colour. Only foam, earth and snow have it' },
  { key: 'rise.times', group: 'Swelling', name: 'Swells to', unit: '×', min: 1, max: 60, log: true, only: true, hint: 'How many times as much it becomes' },
  { key: 'rise.speed', group: 'Swelling', name: 'Reaction', unit: '1/s', min: 0.05, max: 5, log: true, only: true, hint: 'How much of it turns into foam each second. 0.6: most of it within 4 s' },
  { key: 'rise.settle', group: 'Swelling', name: 'Sinking down', unit: '1/s', min: 0.001, max: 1, log: true, only: true, hint: 'How much of the gas leaves each second. 0.04: most of it within a minute' },
  { key: 'rise.rest', group: 'Swelling', name: 'What stays', unit: '', min: 0, max: 1, only: true, hint: 'How much of the gas never leaves. 1: it does not sink down' },
  { key: 'stripe.color', group: 'Stripes', name: 'Stripe colour', type: 'css', only: true, hint: 'The second colour, between the foam' },
  { key: 'stripe.cover', group: 'Stripes', name: 'Stripe strength', unit: '', min: 0, max: 1, only: true, hint: '0 has no stripes' },
  { key: 'stripe.every', group: 'Stripes', name: 'Stripe every', unit: 'l', min: 0.5, max: 200, log: true, only: true, hint: 'Litres poured from one stripe to the next, before they swell' },
  { key: 'splash', group: 'Foam and spray', name: 'Splashing', unit: '× water', min: 0, max: 2, water: true, hint: 'How much it sprays' },
  { key: 'jet.speed', group: 'Hose and bucket', name: 'Stream speed', unit: '× water', min: 0.2, max: 1.5, water: true, hint: 'How fast it leaves the hose' },
  { key: 'jet.spread', group: 'Hose and bucket', name: 'Stream spread', unit: '× water', min: 0, max: 3, water: true, hint: 'How far the stream fans out' },
  { key: 'jet.size', group: 'Hose and bucket', name: 'Drop size', unit: '× water', min: 0.4, max: 3, water: true, hint: 'How big its drops are' },
  { key: 'jet.mist', group: 'Hose and bucket', name: 'Mist', unit: '× water', min: 0, max: 3, water: true, hint: 'Fine spray around the stream' },
  { key: 'body', group: 'Look', name: 'Colour', type: 'light', max: 1.1, hint: 'The colour of its cloudiness' },
  { key: 'cloud', group: 'Look', name: 'Cloudiness', unit: '1/m', min: 0.05, max: 2000, log: true, hint: 'How fast it hides what is behind it. Milk has 380' },
  { key: 'absorb.0', group: 'Look', name: 'Red swallowed', unit: '1/m', min: 0.05, max: 400, log: true, hint: 'How fast red light is lost in it' },
  { key: 'absorb.1', group: 'Look', name: 'Green swallowed', unit: '1/m', min: 0.05, max: 400, log: true, hint: 'How fast green light is lost in it' },
  { key: 'absorb.2', group: 'Look', name: 'Blue swallowed', unit: '1/m', min: 0.05, max: 400, log: true, hint: 'How fast blue light is lost in it' },
  { key: 'calm', group: 'Look', name: 'Smoothness', unit: '', min: 0, max: 1, hint: '0 ripples like water, 1 has no fine ripples' },
  { key: 'froth', group: 'Look', name: 'Foam colour', type: 'light', max: 1.1, hint: 'The colour of its foam' },
  { key: 'stain.color', group: 'Stain', name: 'Stain colour', type: 'css', hint: 'What it leaves on floor, walls and things' },
  { key: 'stain.cover', group: 'Stain', name: 'Stain strength', unit: '', min: 0, max: 1, hint: 'How well the stain covers' },
];
const BY = new Map(PARAMS.map((p) => [p.key, p]));

const has = (l, p) => (l.id === 'water' ? p.water : !p.only || p.key.split('.')[0] in l);
export const paramsOf = (liquid) => PARAMS.filter((p) => has(liquid, p));
export const read = (liquid, key) => key.split('.').reduce((o, k) => o[k], liquid);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// What is wrong with a value, in words, or null.
export function wrong(liquid, key, value) {
  const p = BY.get(key), all = paramsOf(liquid);
  if (!p) return `there is no setting "${key}". Settings: ${all.map((q) => q.key).join(', ')}`;
  if (!all.includes(p) && liquid.id !== 'water') return `${liquid.id} does not swell, so ${key} does nothing`;
  if (!all.includes(p)) return `${key} does nothing for plain water, which each room and the solver set. It has: ${all.map((q) => q.key).join(', ')}`;
  if (p.type === 'css') return /^#[0-9a-f]{6}$/i.test(value) ? null : `${key} is a colour like #6b4a2c, not ${JSON.stringify(value)}`;
  if (p.type === 'light') {
    const ok = Array.isArray(value) && value.length === 3 && value.every((v) => Number.isFinite(v) && v >= 0 && v <= p.max);
    return ok ? null : `${key} is red, green and blue from 0 to ${p.max}, not ${JSON.stringify(value)}`;
  }
  return Number.isFinite(value) && value >= p.min && value <= p.max ? null : `${key} goes from ${p.min} to ${p.max}, not ${JSON.stringify(value)}`;
}

// Changes the liquids of the running game. A preset is what differs from src/liquids.js, and nothing else:
//   { "liquid": "mud", "set": { "visc": 0.01, "jet.speed": 0.6 } }
// changed: called after every change, to work out again what follows from the settings.
export class Tweaks {
  constructor(liquids, changed = () => {}) {
    this.liquids = liquids; this.changed = changed; this.was = structuredClone(liquids);
  }

  liquid(id) {
    const l = this.liquids.find((q) => q.id === id);
    if (!l) throw new Error(`there is no liquid ${JSON.stringify(id)}. Liquids: ${this.liquids.map((q) => q.id).join(', ')}`);
    return l;
  }

  original(id, key) { return read(this.was.find((q) => q.id === id), key); }

  // Several liquids share one jet, so what is inside something gets a copy before it changes.
  write(l, key, value) {
    const [k, sub] = key.split('.'), v = structuredClone(value);
    if (sub === undefined) l[k] = v; else { l[k] = structuredClone(l[k]); l[k][sub] = v; }
  }

  set(id, key, value) {
    const l = this.liquid(id), bad = wrong(l, key, value); if (bad) throw new Error(bad);
    this.write(l, key, value); this.changed();
  }

  reset(id) {
    const l = this.liquid(id); for (const p of paramsOf(l)) this.write(l, p.key, this.original(id, p.key));
    this.changed();
  }

  // The liquid as the preset says, and the rest of it as in src/liquids.js. A bad preset changes nothing.
  apply(preset) {
    const { liquid: id, set } = preset ?? {}, l = this.liquid(id);
    if (!set || typeof set !== 'object' || Array.isArray(set)) throw new Error('a preset needs "set", with the settings that change');
    for (const [k, v] of Object.entries(set)) { const bad = wrong(l, k, v); if (bad) throw new Error(bad); }
    for (const p of paramsOf(l)) this.write(l, p.key, set[p.key] ?? this.original(id, p.key));
    this.changed();
  }

  preset(id) {
    const l = this.liquid(id), set = {};
    for (const { key } of paramsOf(l)) { const v = read(l, key); if (!same(v, this.original(id, key))) set[key] = structuredClone(v); }
    return { liquid: id, set };
  }
}
