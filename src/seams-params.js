// The gaps around the shut door: their measures and settings. Needs neither page nor graphics card.
// seams.js lets the liquid through; the sandbox (?room=lab&leak) has a switch for each gap and a slider for each number.
import { DOOR, FLOOD } from './config.js';

export const GAPS = ['under', 'sides', 'over'];

export const SEAMS = { under: 8, sides: 3, over: 3, deep: 40, drops: 1, size: 0.0055, mist: 0.08 };

//   log     the slider goes by powers
export const SEAM_PARAMS = [
  { key: 'under', group: 'Gaps', name: 'Under the door', unit: 'mm', min: 0.5, max: 40, log: true, hint: 'How high the gap above the floor is' },
  { key: 'sides', group: 'Gaps', name: 'At the sides', unit: 'mm', min: 0.5, max: 20, log: true, hint: 'How wide the gap is on either side' },
  { key: 'over', group: 'Gaps', name: 'Over the door', unit: 'mm', min: 0.5, max: 20, log: true, hint: 'How high the gap above the door is. Only what stands higher than the door comes through' },
  { key: 'deep', group: 'Gaps', name: 'Door thickness', unit: 'mm', min: 5, max: 200, hint: 'How far it has to go through the gap. It slows what is thick, not water' },
  { key: 'drops', group: 'Spray', name: 'Drops', unit: '×', min: 0.2, max: 2, hint: 'How many drops the spray has. The flow stays the same' },
  { key: 'size', group: 'Spray', name: 'Drop size', unit: 'm', min: 0.002, max: 0.02, hint: 'How big its drops are' },
  { key: 'mist', group: 'Spray', name: 'Mist', unit: '', min: 0, max: 0.6, hint: 'Fine spray around the jets, for every drop, where they are fast' },
];
const BY = new Map(SEAM_PARAMS.map((p) => [p.key, p]));

// How high the liquid stands behind the door, for the slider. Low enough, and the room leaks out through the gaps.
export const BEHIND = { min: DOOR.y0 + 0.02, max: Math.max(FLOOD.behind, DOOR.y1 + 0.8) };

// What is wrong with a value, in words, or null.
export function wrongSeam(key, value) {
  const p = key === 'behind' ? BEHIND : BY.get(key);
  if (!p) return `there is no setting "${key}". Settings: behind, ${SEAM_PARAMS.map((q) => q.key).join(', ')}`;
  const ok = Number.isFinite(value) && value >= p.min && value <= p.max;
  return ok ? null : `${key} goes from ${p.min} to ${p.max}, not ${JSON.stringify(value)}`;
}

// Changes the gaps of the running game. A preset is which of them are open, and what differs from the numbers above:
//   { "open": ["under", "sides"], "set": { "under": 15, "behind": 1.2 } }
export class SeamTweaks {
  constructor(seams) { this.seams = seams; this.was = { ...SEAMS, behind: FLOOD.behind }; }

  original(key) { return this.was[key]; }
  read(key) { return key === 'behind' ? FLOOD.behind : SEAMS[key]; }

  set(key, value) {
    const bad = wrongSeam(key, value); if (bad) throw new Error(bad);
    if (key === 'behind') this.seams.stand(value); else SEAMS[key] = value;
  }

  reset() { for (const [k, v] of Object.entries(this.was)) this.set(k, v); }

  // A bad preset changes nothing.
  apply(preset) {
    const { open = [], set = {} } = preset ?? {};
    if (!Array.isArray(open) || open.some((g) => !GAPS.includes(g))) throw new Error(`"open" is a list of ${GAPS.join(', ')}`);
    if (!set || typeof set !== 'object' || Array.isArray(set)) throw new Error('"set" has the settings that change');
    for (const [k, v] of Object.entries(set)) { const bad = wrongSeam(k, v); if (bad) throw new Error(bad); }
    this.reset(); for (const [k, v] of Object.entries(set)) this.set(k, v);
    for (const g of GAPS) this.seams.open[g] = open.includes(g);
  }

  preset() {
    const { was, seams } = this, set = {};
    for (const k of Object.keys(was)) if (this.read(k) !== was[k]) set[k] = this.read(k);
    return { open: GAPS.filter((g) => seams.open[g]), set };
  }
}
