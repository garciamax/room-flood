// A jigsaw puzzle in its box: a castle over a lake, with the pieces drawn in.
import { badge, carton, title } from '../carton.js';

const SIZE = [0.36, 0.26, 0.055];
export default {
  mass: 0.65, rel: 0.127, make: (K) => carton(K, SIZE, front, { paper: '#23558c', ink: '#f7f2e2', text: 'CASTLE 500' }),
};

function front(g, w, h) {
  const sky = g.createLinearGradient(0, 0, 0, h * 0.7); sky.addColorStop(0, '#5aa7dc'); sky.addColorStop(1, '#fbe3b0'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  const hill = (c, y, a, k) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * k + a) * 22 + Math.sin(x * k * 2.3) * 9); g.lineTo(w, h); g.fill(); };
  hill('#7fa9a0', 205, 1, 0.012); hill('#4f8a4c', 250, 3, 0.01);
  const tower = (x, y, a, b) => { g.fillStyle = '#d9cbb0'; g.fillRect(x, y, a, b); g.fillStyle = '#b7a685'; g.fillRect(x + a * 0.62, y, a * 0.38, b); g.fillStyle = '#a63a2c'; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + a / 2, y - a * 1.3); g.lineTo(x + a + 6, y); g.fill(); g.fillStyle = '#3a4652'; g.fillRect(x + a * 0.36, y + 14, a * 0.24, 16); };
  tower(190, 150, 36, 110); tower(290, 130, 42, 130); g.fillStyle = '#e4d7be'; g.fillRect(205, 190, 110, 75); tower(238, 118, 34, 90); g.fillStyle = '#3a2c20'; g.beginPath(); g.arc(258, 240, 14, Math.PI, 0); g.lineTo(272, 266); g.lineTo(244, 266); g.fill();
  g.fillStyle = '#3f86b4'; g.fillRect(0, 285, w, h - 285); g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 26; i++) g.fillRect((i * 97) % w, 292 + ((i * 31) % 70), 40 + (i % 4) * 14, 2);
  g.strokeStyle = 'rgba(30,30,30,.4)'; g.lineWidth = 1.6; const s = 42.7;
  for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
    const u = ((x / s + y / s) | 0) % 2 ? 1 : -1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * 0.38, y); g.arc(x + s / 2, y - u * 5, 7, Math.PI * 0.8, Math.PI * 0.2, u < 0); g.lineTo(x + s, y); g.stroke();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + s * 0.38); g.arc(x + u * 5, y + s / 2, 7, -Math.PI * 0.7, Math.PI * 0.7, u < 0); g.lineTo(x, y + s); g.stroke();
  }
  g.fillStyle = '#23558c'; g.fillRect(0, 0, w, 58); title(g, 'LAKE CASTLE', w * 0.42, 31, 40, '#ffd84a', '#17324f'); badge(g, '500', w - 56, 58, 42, '#c9281b', '#fff');
}
