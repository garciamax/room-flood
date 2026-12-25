// The tin robot in its box, 21 cm wide.
import { badge, carton, rays, title } from '../carton.js';

const SIZE = [0.21, 0.31, 0.13];
export default {
  mass: 0.8, rel: 0.095, make: (K) => carton(K, SIZE, front, { paper: '#173f55', ink: '#ffd23e', text: 'ROBOT' }),
};

function front(g, w, h) {
  rays(g, w, h, '#1d4f69', '#246380'); const c = w / 2, r = (f, x, y, a, b, k = 10) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, a, b, k); g.fill(); };
  g.fillStyle = '#c56a3a'; g.beginPath(); g.ellipse(c, h * 0.93, 330, 120, 0, 0, 7); g.fill(); g.fillStyle = '#f1d9a0'; g.beginPath(); g.arc(410, 210, 44, 0, 7); g.fill();
  for (let i = 0; i < 40; i++) { g.fillStyle = '#fff'; g.fillRect((i * 131) % w, 150 + ((i * 77) % 330), 3, 3); }
  for (const s of [-1, 1]) { r('#b9bfc1', c + s * 48 - 24, 520, 48, 110); r('#c9281b', c + s * 54 - 46, 616, 92, 42, 14); r('#2c8f94', c + s * 142 - 20, 370, 40, 90, 18); r('#c9281b', c + s * 150 - 18, 440, 36, 84, 16); }
  r('#2c8f94', c - 116, 350, 232, 186, 20); r('#ece4cd', c - 88, 376, 176, 132, 8); r('#2c8f94', c - 82, 210, 164, 124, 20); r('#b9bfc1', c - 40, 330, 80, 24, 4); r('#1b1f22', c - 46, 298, 92, 22, 4);
  for (const s of [-1, 1]) { badge(g, '', c + s * 38, 256, 30, '#1b1f22', '#000'); badge(g, '', c + s * 38, 256, 22, '#ffd23e', '#000'); badge(g, '', c + s * 42, 420, 32, '#1b1f22', '#000'); g.fillStyle = '#ffd23e'; g.fillRect(c + s * 42 - 2, 396, 5, 26); }
  ['#c9281b', '#ffd23e', '#2c8f94', '#c9281b'].forEach((f, i) => badge(g, '', c - 57 + i * 38, 482, 12, f, '#000')); g.fillStyle = '#b9bfc1'; g.fillRect(c - 4, 172, 8, 42); badge(g, '', c, 168, 14, '#c9281b', '#000');
  title(g, 'ROBOT', c, 78, 116, '#ffd23e', '#c9281b'); r('#c9281b', 0, h - 72, w, 72, 0); title(g, 'WIND ME UP!', c, h - 34, 48, '#fff', '#8e1b12');
}
