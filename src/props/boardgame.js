// A board game in its box: High Water, in which the river keeps rising.
import { badge, carton, rays, title } from '../carton.js';

const SIZE = [0.4, 0.27, 0.07];
export default {
  mass: 1.05, rel: 0.139, make: (K) => carton(K, SIZE, front, { paper: '#b5281d', ink: '#ffe9a8', text: 'HIGH WATER' }),
};

function front(g, w, h) {
  rays(g, w, h, '#f5b52a', '#f8c955', w / 2, h * 0.62);
  g.fillStyle = '#7d5a34'; g.beginPath(); g.ellipse(w * 0.5, h * 0.72, 108, 34, 0, 0, 7); g.fill(); g.fillStyle = '#5c9a43'; g.beginPath(); g.ellipse(w * 0.5, h * 0.69, 104, 28, 0, 0, 7); g.fill();
  g.fillStyle = '#efe3c8'; g.fillRect(212, 178, 88, 64); g.fillStyle = '#a63a2c'; g.beginPath(); g.moveTo(198, 180); g.lineTo(256, 132); g.lineTo(314, 180); g.fill(); g.fillStyle = '#3a4652'; g.fillRect(226, 194, 20, 20); g.fillRect(266, 194, 20, 48);
  const wave = (c, y, a) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 6) g.lineTo(x, y - Math.abs(Math.sin(x * 0.018 + a)) * 26); g.lineTo(w, h); g.fill(); };
  wave('#8cc8e8', 262, 0.4); wave('#3f8fc6', 288, 1.3); wave('#1d5c96', 318, 0.1);
  g.fillStyle = '#c9281b'; g.beginPath(); g.moveTo(70, 252); g.lineTo(158, 252); g.lineTo(140, 280); g.lineTo(88, 280); g.fill(); g.fillStyle = '#fff6e0'; g.beginPath(); g.moveTo(112, 246); g.lineTo(112, 186); g.lineTo(152, 246); g.fill();
  title(g, 'HIGH WATER', w / 2, 62, 70, '#ffffff', '#b5281d'); badge(g, '8+', w - 52, h - 48, 32, '#f8f3e4', '#b5281d');
}
