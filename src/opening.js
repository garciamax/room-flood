// Where daylight comes in, as GLSL: a window with three panes in the back wall, or a street
// grate in the ceiling with bars running along z. Both give the same two functions.
import { WINDOW as w, SUN } from './config.js';

const g = (n) => Number(n).toFixed(4);
const pitch = (w.x1 - w.x0) / (w.bars ?? 3);

// Fraction of the sun visible from p through the opening. Needs SUN_L.
export const SUN_THROUGH = w.bars ? /* glsl */`
  float s = (${g(w.y)} - p.y) / SUN_L.y, k = 0.006 + abs(s) * 0.006;
  vec2 q = p.xz + SUN_L.xz * s, o = p.xz + SUN_L.xz * (${g(w.top)} - p.y) / SUN_L.y, lo = min(q, o), hi = max(q, o);
  float a = smoothstep(${g(w.x0)} - k, ${g(w.x0)} + k, lo.x) * smoothstep(${g(w.x1)} + k, ${g(w.x1)} - k, hi.x);
  a *= smoothstep(${g(w.z0)} - k, ${g(w.z0)} + k, lo.y) * smoothstep(${g(w.z1)} + k, ${g(w.z1)} - k, hi.y);
  float m = abs(fract((o.x - ${g(w.x0)}) / ${g(pitch)} + .5) - .5) * ${g(pitch)};
  return a * smoothstep(${g(w.bar / 2)} - k, ${g(w.bar / 2)} + k, m);` : /* glsl */`
  float s = (${g(w.z)} - p.z) / SUN_L.z, k = 0.006 + abs(s) * 0.006;
  vec2 q = p.xy + SUN_L.xy * s, o = p.xy + SUN_L.xy * (s + 0.24);
  float a = smoothstep(${g(w.x0 + 0.05)} - k, ${g(w.x0 + 0.05)} + k, min(q.x, o.x)) * smoothstep(${g(w.x1 - 0.05)} + k, ${g(w.x1 - 0.05)} - k, max(q.x, o.x));
  a *= smoothstep(${g(w.y0 + 0.05)} - k, ${g(w.y0 + 0.05)} + k, q.y) * smoothstep(${g(w.y1 - 0.05)} + k, ${g(w.y1 - 0.05)} - k, o.y);
  float w = (${g(w.x1)} - ${g(w.x0)}) / 3.0;
  float m = min(abs(q.x - ${g(w.x0)} - w), abs(q.x - ${g(w.x0)} - 2.0 * w));
  return a * smoothstep(0.028 - k * .5, 0.028 + k, m);`;

// Dust in the air catching that light. The sunbeam is a skewed box, so the length of view
// ray inside each pane has a closed form and needs no sampling.
// ax: the two axes of the opening, n: the axis through it; panes are rectangles in ax.
const shaft = (ax, n, plane, side, lo, hi, count, step) => /* glsl */`
  vec3 d = b - a; float len = length(d);
  vec2 q0 = a.${ax} + SUN_L.${ax} * ((${g(plane)} - a.${n}) / SUN_L.${n}), q1 = d.${ax} - SUN_L.${ax} * (d.${n} / SUN_L.${n});
  q1 += vec2(lessThan(abs(q1), vec2(1e-5))) * 1e-5;
  float acc = 0., tz = d.${n} ${side} 0. ? min(1., (${g(plane)} - a.${n}) / d.${n}) : 1.;
  for (int i = 0; i < ${count}; i++) {
    vec2 lo = vec2(${lo[0]} + ${g(step)} * float(i), ${lo[1]}), hi = vec2(${hi[0]} + ${g(step)} * float(i), ${hi[1]});
    vec2 u = (lo - q0) / q1, v = (hi - q0) / q1, m = min(u, v), M = max(u, v);
    acc += max(0., min(min(M.x, M.y), tz) - max(max(m.x, m.y), 0.));
  }
  return acc * len * uSunColor * ${w.dust ?? '.0017'};`;
const ox = w.bars ? (SUN[0] / SUN[1]) * (w.top - w.y) : 0, oz = w.bars ? (SUN[2] / SUN[1]) * (w.top - w.y) : 0;   // the bars sit at street level, above a short shaft
export const AIR_SHAFT = w.bars
  ? shaft('xz', 'y', w.y, '>', [g(w.x0 + w.bar / 2 - ox), g(Math.max(w.z0, w.z0 - oz))], [g(w.x0 + pitch - w.bar / 2 - ox), g(Math.min(w.z1, w.z1 - oz))], w.bars, pitch)
  : shaft('xy', 'z', w.z, '<', [g(w.x0 + 0.035), g(w.y0 + 0.05)], [g(w.x0 + pitch - 0.035), g(w.y1 - 0.15)], 3, pitch);
