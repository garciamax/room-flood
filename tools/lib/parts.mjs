// The simulation of a room in parts that do not need each other, so that they can run side by side.
//   flood    at rest, where one can walk, taps, flood, drain, reset: one long story, and most of the time
//   use      pipe, throwing, bucket, standing up from swimming, shoving
//   leak     the gaps around the shut door
//   moving   train, bell, ship's wheel, hooks, hammocks and barred door, only in rooms that have one
import path from 'node:path';
import { ROOT, LAYOUTS } from './util.mjs';
import { reuse } from './reuse.mjs';

export const PARTS = ['flood', 'use', 'leak', 'moving'];
export const partsOf = (r) => PARTS.filter((p) => p !== 'moving' || ['TRAIN', 'BELL', 'HELM', 'HOOKS', 'SLINGS', 'CELL'].some((k) => LAYOUTS[r][k]));

export const simPart = (r, part, s = {}) => reuse(s, { kind: 'sim', args: [part], tools: ['tools/sim.mjs'], room: r },
  (watch) => simulate(watch, r, part), { good: (d) => !d.fails.length });
async function simulate(watch, r, part) {
  const { code, text } = await watch.node([path.join(ROOT, 'tools/sim.mjs'), r, part]);
  try { return JSON.parse(text.trim().split('\n').at(-1)); } catch {
    const why = `the simulation stopped in "${part}" (code ${code}): ${text.trim().slice(0, 500)}`;
    return { job: `sim ${r}`, passed: 0, notes: {}, fails: [why] };
  }
}

// One result for the room, however many parts it came in.
export const joinParts = (r, list) => ({
  job: `sim ${r}`, passed: list.reduce((n, d) => n + d.passed, 0),
  fails: [...new Set(list.flatMap((d) => d.fails))], notes: Object.assign({}, ...list.map((d) => d.notes)),
});
