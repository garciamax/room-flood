// Phones, tablets and slow graphics chips get a lighter picture; touch screens also get
// thumb controls. The water itself is the same.
// Add ?lite=1 or ?lite=0 to the address to force either picture.
import { identify } from './gpu.js';

const q = new URLSearchParams(location.search).get('lite'), KEY = 'flood-slow';
export const TOUCH = matchMedia('(hover: none) and (pointer: coarse)').matches;

// Ask for the fast chip, as the game does, and see which one the browser really hands out.
const probe = () => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' }); if (!gl) return '';
    const name = String(gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext(); return name;
  } catch { return ''; }
};
const raw = TOUCH ? '' : probe();
export const GPU = identify(raw);

// A chip that turned out too slow is remembered by name until the tab closes, so switching
// the browser to a faster one brings the full picture back.
const read = () => { try { return sessionStorage.getItem(KEY); } catch { return null; } };
export const SLOW = !!raw && read() === raw;
export const LITE = q === null ? TOUCH || GPU.weak || SLOW : q !== '0';
export const CAN_LIGHTEN = !LITE && q === null && !!raw;
export const lighten = () => { try { sessionStorage.setItem(KEY, raw); } catch { return; } if (read() === raw) location.reload(); };
