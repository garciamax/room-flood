// The tap a player can put anywhere: its measures and its settings. Needs neither page nor graphics card.
// The sandbox (?room=lab&tap) and `npm run try-tap` both work from this list.
//
// Its own frame, in metres at scale 1: the middle of the collar lies on the surface, +Z comes out of the surface,
// +Y goes up to the handle, and the water leaves downwards.
export const OUTLET = [0, -0.030, 0.097];         // the middle of the mouth
export const OUT_DIR = [0, -1, 0.06];             // the way it pours
export const BORE = 0.0085;                       // radius of the mouth
export const AXIS = 0.026;                        // on a pipe: from the middle of the pipe to the collar

// turns: a quarter over, so that one sees by the handle whether it is open.
export const SPIGOT = {
  flow: 0.03, speed: 1.8, spread: 0.02, rate: 1200, size: 0.011, mist: 0.04,
  gamma: 1.6, turns: 1.25, ease: 6, viscDrag: 8, scale: 1.4, pipe: 0.6, maxTaps: 8, budget: 3600,
};

//   log     the slider goes by powers
//   whole   only whole numbers
export const SPIGOT_PARAMS = [
  { key: 'flow', group: 'Water', name: 'Flow', unit: 'm³/s', min: 0.002, max: 0.12, log: true, hint: 'What one tap gives when it is all the way open. The hose gives 0.07' },
  { key: 'speed', group: 'Water', name: 'Speed', unit: 'm/s', min: 0.4, max: 8, hint: 'How fast it leaves the mouth, all the way open' },
  { key: 'viscDrag', group: 'Water', name: 'Slowed by thickness', unit: '', min: 0, max: 20, hint: 'How much less comes out of what is thick. Flow is divided by 1 + this × thickness' },
  { key: 'spread', group: 'Stream', name: 'Spread', unit: 'm/s', min: 0, max: 0.4, hint: 'How far the stream fans out' },
  { key: 'rate', group: 'Stream', name: 'Drops', unit: '1/s', min: 150, max: 3000, log: true, hint: 'How many drops one open tap makes. The flow stays the same' },
  { key: 'size', group: 'Stream', name: 'Drop size', unit: 'm', min: 0.004, max: 0.022, hint: 'How big its drops are' },
  { key: 'mist', group: 'Stream', name: 'Mist', unit: '', min: 0, max: 0.5, hint: 'Fine spray around the stream, for every drop' },
  { key: 'gamma', group: 'Handle', name: 'Feel of the handle', unit: '', min: 0.5, max: 3, hint: 'Flow is opening to this power. Above 1 the first bit of a turn gives little' },
  { key: 'turns', group: 'Handle', name: 'Turns', unit: '', min: 0.25, max: 3, hint: 'How often the handle goes round from shut to open' },
  { key: 'ease', group: 'Handle', name: 'Quickness', unit: '1/s', min: 1, max: 15, hint: 'How fast it opens and shuts' },
  { key: 'scale', group: 'Tap', name: 'Size of the tap', unit: '×', min: 0.7, max: 2, hint: '1 is a tap for a 3/4 inch pipe' },
  { key: 'pipe', group: 'Tap', name: 'Pipe', unit: 'm', min: 0.2, max: 1.5, hint: 'How long the pipe is that carries the tap on a floor, a ceiling or on top of a thing. Shorter where there is no room' },
  { key: 'maxTaps', group: 'Limits', name: 'Most taps', unit: '', min: 1, max: 24, whole: true, hint: 'One more, and the oldest goes. Phones get half' },
  { key: 'budget', group: 'Limits', name: 'Drops of all taps', unit: '1/s', min: 1000, max: 6000, hint: 'Above this there are fewer and bigger drops, with the same flow' },
];
const BY = new Map(SPIGOT_PARAMS.map((p) => [p.key, p]));

// What is wrong with a value, in words, or null.
export function wrongSpigot(key, value) {
  const p = BY.get(key);
  if (!p) return `there is no setting "${key}". Settings: ${SPIGOT_PARAMS.map((q) => q.key).join(', ')}`;
  if (!Number.isFinite(value) || value < p.min || value > p.max) {
    return `${key} goes from ${p.min} to ${p.max}, not ${JSON.stringify(value)}`;
  }
  return p.whole && !Number.isInteger(value) ? `${key} is a whole number, not ${value}` : null;
}

// Changes the tap of the running game. A preset is what differs from the numbers above, and nothing else:
//   { "tap": { "flow": 0.05, "speed": 2.4 } }
// changed: called after every change.
export class SpigotTweaks {
  constructor(changed = () => {}) { this.changed = changed; this.was = { ...SPIGOT }; }

  original(key) { return this.was[key]; }

  set(key, value) {
    const bad = wrongSpigot(key, value); if (bad) throw new Error(bad);
    SPIGOT[key] = value; this.changed();
  }

  reset() { Object.assign(SPIGOT, this.was); this.changed(); }

  // The tap as the preset says, and the rest of it as above. A bad preset changes nothing.
  apply(preset) {
    const set = preset?.tap;
    if (!set || typeof set !== 'object' || Array.isArray(set)) throw new Error('a preset needs "tap", with the settings that change');
    for (const [k, v] of Object.entries(set)) { const bad = wrongSpigot(k, v); if (bad) throw new Error(bad); }
    Object.assign(SPIGOT, this.was, set); this.changed();
  }

  preset() {
    const { was } = this, differs = Object.entries(SPIGOT).filter(([k, v]) => v !== was[k]);
    return { tap: Object.fromEntries(differs) };
  }
}
