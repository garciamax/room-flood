// A box of building bricks, 30 cm wide.
import { badge, carton, title } from '../carton.js';

const SIZE = [0.3, 0.22, 0.14], COLORS = ['#c9281b', '#f3b50c', '#1c5fa8', '#2f8f3e'];
export default {
  mass: 1.4, rel: 0.152, make: (K) => carton(K, SIZE, front, { paper: '#f3b50c', ink: '#c9281b', text: 'BIG BRICKS' }),
};

function front(g, w, h) {
  g.fillStyle = '#8fd0ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#6db454'; g.fillRect(0, h - 60, w, 60);
  const one = (x, y, c, n = 2) => {                 // a brick seen from the front, n studs wide
    g.fillStyle = c; g.fillRect(x, y, n * 26, 34); for (let i = 0; i < n; i++) g.fillRect(x + 5 + i * 26, y - 8, 16, 9);
    g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x, y, n * 26, 5); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, y + 30, n * 26, 4); g.fillRect(x + n * 26 - 2, y, 2, 34);
  };
  for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { if (j < 3 && (i === 2 || i === 3)) continue; one(100 + i * 52 + (j % 2 ? 0 : 0), h - 82 - j * 34, COLORS[(i * 3 + j * 5 + ((i * j) % 3)) % 4]); }
  for (const x of [100, 360]) for (let j = 0; j < 2; j++) one(x, h - 252 - j * 34, COLORS[(j + (x > 200 ? 1 : 2)) % 4]);
  g.fillStyle = '#c9281b'; g.fillRect(0, 0, w, 66); title(g, 'BIG BRICKS', w * 0.44, 35, 54, '#ffe04a', '#7c150d'); badge(g, '80', w - 54, 66, 44, '#f8f3e4', '#c9281b');
}
