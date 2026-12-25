// A train set in its box, 50 cm wide.
import { carton, title } from '../carton.js';

const SIZE = [0.5, 0.24, 0.09];
export default {
  mass: 1.6, rel: 0.148, make: (K) => carton(K, SIZE, front, { paper: '#1c5a34', ink: '#ffe08a', text: 'EXPRESS TRAIN SET' }),
};

function front(g, w, h) {
  const r = (f, x, y, a, b, k = 0) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, a, b, k); g.fill(); }, disc = (f, x, y, q) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); };
  r('#f4e3b5', 0, 0, w, h); r('#e9c983', 0, h * 0.6, w, h); r('#6f9d52', 0, h * 0.72, w, h);
  for (let i = 0; i < 9; i++) disc('rgba(255,255,255,.85)', 380 - i * 34, 92 - Math.sin(i * 0.6) * 12 - i * 2, 13 + i * 2.6);
  r('#5b3a22', 0, 203, w, 7); for (let x = 4; x < w; x += 22) r('#7a4a26', x, 208, 12, 9);
  // the engine, then two coaches
  r('#1f6b3a', 330, 124, 118, 46, 18); r('#c9281b', 290, 98, 52, 80, 5); r('#1b1d1f', 284, 90, 64, 10, 4); r('#bfe0ee', 303, 108, 26, 26, 3); r('#1b1d1f', 410, 98, 16, 28); r('#d9a93c', 405, 92, 26, 9, 3); disc('#d9a93c', 376, 124, 11); r('#1b1d1f', 440, 128, 12, 38, 4); r('#c9281b', 290, 168, 168, 12, 3);
  for (const x of [318, 362]) { disc('#1b1d1f', x, 184, 20); disc('#c9281b', x, 184, 14); disc('#d9a93c', x, 184, 4); } for (const x of [404, 436]) { disc('#1b1d1f', x, 192, 12); disc('#8d959a', x, 192, 6); }
  for (const [x, c] of [[152, '#1c5fa8'], [14, '#b5281d']]) { r(c, x, 112, 130, 66, 6); r('#f1dca8', x - 3, 104, 136, 12, 6); for (let i = 0; i < 4; i++) r('#bfe0ee', x + 10 + i * 30, 124, 21, 22, 2); r('#f1dca8', x, 154, 130, 4); for (const u of [26, 104]) { disc('#1b1d1f', x + u, 190, 13); disc('#8d959a', x + u, 190, 6); } }
  title(g, 'EXPRESS', w * 0.36, 44, 60, '#c9281b', '#fff6dc'); r('#1c5a34', 0, h - 24, w, 24);
}
