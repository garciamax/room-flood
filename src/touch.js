// Thumb controls: the left thumb walks, the right thumb looks, a tap acts on what you
// tapped, and the round button uses the current tool (slide on it to aim).
const $ = (s) => document.querySelector(s);
const R = 52, TAP_MS = 260, TAP_PX = 10, LOOK = 0.0048;

export function touchControls(key, { turn, tap, use }) {
  const pad = $('#touch'), stick = $('#stick'), knob = $('#stick i'), live = new Map();
  const steer = (x, y) => { key.stickX = x; key.stickY = y; key.ShiftLeft = Math.hypot(x, y) > 1.35; const l = Math.max(1, Math.hypot(x, y)); knob.style.transform = `translate(${(x / l) * R}px, ${(-y / l) * R}px)`; };
  const HOLD = { up: 'Space', dive: 'KeyC' };

  const down = (e) => {
    e.preventDefault(); const b = e.target.closest('button')?.id, p = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, far: 0, b };
    p.role = b === 'use' ? 'use' : HOLD[b] ? 'hold' : e.clientX < innerWidth * 0.45 && ![...live.values()].some((q) => q.role === 'walk') ? 'walk' : 'look';
    live.set(e.pointerId, p); pad.setPointerCapture(e.pointerId);
    if (p.role === 'use') use(true); else if (p.role === 'hold') key[HOLD[b]] = true;
    else if (p.role === 'walk') { stick.style.left = `${p.x}px`; stick.style.top = `${p.y}px`; stick.classList.add('on'); steer(0, 0); }
    if (b) $('#' + b).classList.add('down');
  };
  const move = (e) => {
    const p = live.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; p.far = Math.max(p.far, Math.hypot(p.x - p.x0, p.y - p.y0));
    if (p.role === 'walk') { const x = (p.x - p.x0) / R, y = (p.y0 - p.y) / R, l = Math.hypot(x, y); if (l < 0.14) steer(0, 0); else steer(x, y); }
    else if (p.role !== 'hold') turn(-dx * LOOK, -dy * LOOK);
  };
  const up = (e) => {
    const p = live.get(e.pointerId); if (!p) return; live.delete(e.pointerId);
    if (p.b) $('#' + p.b).classList.remove('down');
    if (p.role === 'use') use(false); else if (p.role === 'hold') key[HOLD[p.b]] = false;
    else { if (p.role === 'walk') { stick.classList.remove('on'); stick.style.left = stick.style.top = ''; steer(0, 0); } if (e.type === 'pointerup' && p.far < TAP_PX && e.timeStamp - p.t < TAP_MS) tap(p.x, p.y); }
  };
  pad.addEventListener('pointerdown', down); pad.addEventListener('pointermove', move); pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
  for (const t of ['touchstart', 'touchend']) pad.addEventListener(t, (e) => e.cancelable && e.preventDefault(), { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault());      // pinch zoom on iOS
}
