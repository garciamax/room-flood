// What is printed on things in this room: the wallpaper, the play mat, drawings on the wall, the height chart.
import * as THREE from 'three';
import { random } from '../../shapes.js';
import { picture, write } from '../../toys.js';

const disc = (g, x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
export const star = (g, x, y, r, f, turn = 0) => {
  g.fillStyle = f; g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = turn + (i * Math.PI) / 5, k = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.sin(a) * k, y - Math.cos(a) * k);
  }
  g.closePath(); g.fill();
};

// Clouds and small stars, 2 m wide before it repeats.
export function wallpaper(N) {
  const rnd = random(11), t = picture(N, N, (g) => {
    g.scale(N / 1024, N / 1024); g.fillStyle = '#a9cfe4'; g.fillRect(0, 0, 1024, 1024);
    const cloud = (x, y, k) => {
      for (const [a, b, r] of [[-46, 6, 26], [-16, -10, 36], [22, -4, 32], [52, 8, 22]]) disc(g, x + a * k, y + b * k, r * k, '#f7fbfd');
      g.fillRect(x - 58 * k, y + 8 * k, 118 * k, 23 * k); disc(g, x - 56 * k, y + 14 * k, 17 * k, '#f7fbfd'); disc(g, x + 58 * k, y + 14 * k, 17 * k, '#f7fbfd');
    };
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = 128 + i * 256 + (j % 2 ? 64 : -64), y = 128 + j * 256;
      if ((i + j) % 2) cloud(x, y + rnd(-14, 14), rnd(0.62, 0.86)); else star(g, x, y, rnd(14, 22), '#fbe9a9', rnd(0, 1));
      star(g, x + 118, y + rnd(50, 90), rnd(7, 11), '#e6f2f8', rnd(0, 1));
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// A town seen from above: a ring road with two streets across, houses, a pond, a park.
export const town = (N, wide, deep) => picture(N, Math.round((N * deep) / wide), (g, w, h) => {
  const u = w / 1000, H = h / u, rnd = random(5); g.scale(u, u);
  g.fillStyle = '#74b35c'; g.fillRect(0, 0, 1000, H);
  const roads = () => {
    g.beginPath(); g.roundRect(75, 75, 850, H - 150, 90); g.moveTo(360, 75); g.lineTo(360, H - 75);
    g.moveTo(360, H / 2); g.lineTo(925, H / 2); g.moveTo(660, H / 2); g.lineTo(660, H - 75);
  };
  g.lineJoin = 'round';
  for (const [width, color, dash] of [[84, '#d9d4c4', []], [70, '#5b6166', []], [3.5, '#f5f0dc', [20, 16]]]) { g.lineWidth = width; g.strokeStyle = color; g.setLineDash(dash); roads(); g.stroke(); }
  g.setLineDash([]); g.fillStyle = '#f5f0dc';
  for (const [x, y] of [[360, 160], [560, H / 2], [660, H - 170]]) for (let i = -2; i <= 2; i++) x === 560 ? g.fillRect(x - 16, y + i * 13 - 4, 32, 8) : g.fillRect(x + i * 13 - 4, y - 16, 8, 32);
  const house = (x, y, a, b, roof) => {
    g.fillStyle = 'rgba(20,40,20,.28)'; g.fillRect(x + 7, y + 7, a, b); g.fillStyle = roof; g.fillRect(x, y, a, b);
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 3; g.strokeRect(x, y, a, b); g.beginPath(); g.moveTo(x, y + b / 2); g.lineTo(x + a, y + b / 2); g.stroke();
  };
  house(420, 135, 90, 62, '#c9503c'); house(545, 135, 75, 62, '#3f7fb5'); house(780, 135, 90, 70, '#e0a030'); house(725, H / 2 + 62, 74, 60, '#c9503c'); house(140, H - 235, 74, 90, '#8a5aa8');
  g.fillStyle = '#5fb0d8'; g.beginPath(); g.ellipse(505, H / 2 + 105, 72, 44, 0.2, 0, 7); g.fill(); g.strokeStyle = '#d9c98f'; g.lineWidth = 6; g.stroke();
  for (let i = 0; i < 46; i++) {
    const x = rnd(20, 980), y = rnd(20, H - 20), d = g.getImageData(x * u, y * u, 1, 1).data;
    if (d[1] > 165 && d[0] < 130 && d[2] < 110) { disc(g, x + 3, y + 4, 13, 'rgba(20,40,20,.25)'); disc(g, x, y, 13, '#3f8a42'); disc(g, x - 3, y - 4, 7, '#57a354'); }
  }
  const im = g.getImageData(0, 0, w, h);          // the pile
  for (let i = 0; i < im.data.length; i += 4) { const k = 0.86 + rnd(0, 0.2); for (let q = 0; q < 3; q++) im.data[i + q] *= k; }
  g.putImageData(im, 0, 0);
});

// Three drawings by the one who sleeps here.
const crayon = (g, color, width, points) => {
  g.strokeStyle = color; g.lineWidth = width; g.lineCap = g.lineJoin = 'round'; g.beginPath();
  points.forEach(([x, y]) => g.lineTo(x, y)); g.stroke();
};
const scribble = (g, color, x0, x1, y0, y1, step = 9) => {
  const p = []; for (let x = x0, i = 0; x < x1; x += step, i++) p.push([x, i % 2 ? y0 : y1]); crayon(g, color, 7, p);
};
export const drawings = [
  (g) => {                                         // a house
    scribble(g, '#5fa648', 10, 390, 250, 290); crayon(g, '#c9503c', 8, [[110, 250], [110, 140], [240, 140], [240, 250], [110, 250]]); scribble(g, '#e58a3a', 118, 236, 92, 134);
    crayon(g, '#7a4a26', 8, [[95, 142], [175, 62], [255, 142]]); crayon(g, '#3f7fb5', 7, [[130, 170], [160, 170], [160, 198], [130, 198], [130, 170]]); crayon(g, '#7a4a26', 7, [[190, 250], [190, 190], [218, 190], [218, 250]]);
    disc(g, 335, 62, 28, '#f3b50c'); for (let i = 0; i < 9; i++) crayon(g, '#f3b50c', 6, [[335 + Math.cos(i * 0.7) * 38, 62 + Math.sin(i * 0.7) * 38], [335 + Math.cos(i * 0.7) * 56, 62 + Math.sin(i * 0.7) * 56]]);
  },
  (g) => {                                         // a fish
    scribble(g, '#8cc4e2', 8, 392, 20, 280, 15); const p = []; for (let i = 0; i <= 30; i++) { const a = (i / 30) * 6.283; p.push([185 + Math.cos(a) * 100, 150 + Math.sin(a) * 62]); }
    g.fillStyle = '#f0913a'; g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.fill(); crayon(g, '#c9503c', 8, p); crayon(g, '#c9503c', 9, [[283, 150], [350, 95], [338, 150], [350, 208], [283, 150]]);
    disc(g, 135, 132, 12, '#fff'); disc(g, 133, 132, 6, '#222'); for (const x of [190, 220, 250]) crayon(g, '#c9503c', 5, [[x, 118], [x + 12, 150], [x, 182]]);
  },
  (g) => {                                         // the family and the bear
    scribble(g, '#5fa648', 10, 390, 262, 290);
    for (const [x, k, c] of [[80, 1.2, '#3f7fb5'], [175, 1.1, '#b8478f'], [255, 0.7, '#e58a3a']]) { const y = 262, t = y - 150 * k; crayon(g, c, 9, [[x - 18 * k, y], [x, y - 60 * k], [x + 18 * k, y], [x, y - 60 * k], [x, t + 40 * k]]); crayon(g, c, 7, [[x - 34 * k, y - 78 * k], [x, y - 95 * k], [x + 34 * k, y - 78 * k]]); disc(g, x, t + 20 * k, 23 * k, '#f0c9a0'); disc(g, x - 8 * k, t + 16 * k, 3, '#222'); disc(g, x + 8 * k, t + 16 * k, 3, '#222'); crayon(g, '#c9281b', 4, [[x - 9 * k, t + 27 * k], [x, t + 32 * k], [x + 9 * k, t + 27 * k]]); }
    disc(g, 335, 222, 30, '#a9743f'); disc(g, 335, 172, 23, '#a9743f'); disc(g, 317, 152, 9, '#a9743f'); disc(g, 353, 152, 9, '#a9743f'); disc(g, 328, 168, 3, '#222'); disc(g, 342, 168, 3, '#222'); disc(g, 335, 179, 5, '#222');
  },
].map((draw) => () => picture(400, 300, (g) => { g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, 400, 300); draw(g); }));

// How tall are you? From 60 to 150 cm.
export const chart = () => picture(128, 900, (g, w, h) => {
  g.fillStyle = '#fbf1d4'; g.fillRect(0, 0, w, h); g.fillStyle = '#4f9d69'; g.fillRect(0, 0, 12, h);
  for (let c = 60; c <= 150; c += 2) {
    const y = h - (c - 60) * 10, ten = c % 10 === 0; g.fillStyle = '#35454c'; g.fillRect(12, y - 1.5, ten ? 44 : 20, 3); if (ten && c > 60 && c < 150) write(g, String(c), 88, y, 30, '#c9503c');
  }
  star(g, 90, 235, 15, '#f3b50c'); star(g, 90, 535, 15, '#3f7fb5'); star(g, 90, 735, 15, '#c9503c');
});
