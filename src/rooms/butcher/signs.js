// What hangs on the walls: how to cut up an ox and a pig, and today's prices.
import * as THREE from 'three';
import { merge } from '../../shapes.js';
import { picture, sticker, write } from '../../toys.js';
import { ROOM } from '../../config.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const paper = (g, W, H) => {
  g.fillStyle = '#eadfc3'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(110,70,25,${0.01 + (i % 7) * 0.003})`; g.beginPath(); g.arc((i * 173) % W, (i * 271) % H, 8 + (i % 9) * 7, 0, 7); g.fill(); }
};
// An outline through points, rounded, looking left.
const round = (g, pts) => {
  const n = pts.length, mid = (i) => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2];
  g.beginPath(); g.moveTo(...mid(n - 1)); for (let i = 0; i < n; i++) g.quadraticCurveTo(...pts[i], ...mid(i)); g.closePath();
};
const OX = [[70, 190], [86, 158], [118, 138], [120, 112], [140, 126], [176, 128], [220, 116], [290, 112], [420, 126], [560, 116], [640, 122], [676, 150], [684, 210], [690, 330], [700, 350], [686, 356], [670, 230], [662, 260], [650, 330], [640, 400], [642, 470], [606, 474], [606, 400], [590, 340], [560, 318], [470, 340], [360, 344], [290, 330], [284, 400], [284, 472], [250, 474], [250, 400], [240, 330], [206, 296], [176, 246], [150, 226], [110, 234], [78, 222]];
const PIG = [[56, 268], [58, 244], [92, 226], [118, 190], [112, 150], [140, 160], [176, 158], [240, 136], [380, 122], [520, 132], [620, 158], [664, 200], [690, 186], [700, 206], [682, 220], [668, 222], [664, 300], [650, 350], [648, 430], [604, 434], [602, 376], [560, 348], [430, 370], [300, 362], [286, 384], [284, 434], [240, 436], [238, 370], [196, 340], [150, 308], [90, 296]];
const POSTERS = {
  ox: { title: 'BEEF', shape: OX, horn: [[132, 122], [112, 112], [96, 96], [104, 76]], cuts: [[[214, 90], [196, 300]], [[300, 90], [296, 360]], [[410, 90], [410, 360]], [[520, 90], [522, 360]], [[600, 90], [570, 350]], [[200, 240], [580, 250]]],
    names: [['Neck', 178, 180], ['Chuck', 252, 176], ['Rib', 354, 180], ['Loin', 464, 180], ['Rump', 556, 180], ['Round', 634, 240], ['Shank', 252, 300], ['Plate', 354, 296], ['Flank', 466, 292]] },
  pig: { title: 'PORK', shape: PIG, cuts: [[[180, 130], [190, 350]], [[290, 110], [294, 380]], [[510, 110], [530, 380]], [[290, 220], [530, 220]], [[190, 250], [290, 250]]],
    names: [['Head', 128, 236], ['Collar', 238, 194], ['Hand', 240, 306], ['Loin', 402, 174], ['Belly', 408, 292], ['Ham', 592, 254]] },
};
const animal = ({ title, shape, horn, cuts, names }) => (g, W, H) => {
  paper(g, W, H); write(g, title, W / 2, 56, 76, '#7d1c17', SERIF);
  if (horn) { g.strokeStyle = '#43110d'; g.lineCap = 'round'; g.lineWidth = 13; g.beginPath(); g.moveTo(...horn[0]); g.bezierCurveTo(...horn.slice(1).flat()); g.stroke(); }
  round(g, shape); g.fillStyle = '#b4493c'; g.fill();
  g.save(); g.clip(); g.strokeStyle = '#eadfc3'; g.lineWidth = 5; g.setLineDash([14, 9]); for (const [p, q] of cuts) { g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); } g.restore();
  g.setLineDash([]); round(g, shape); g.strokeStyle = '#43110d'; g.lineWidth = 6; g.stroke(); for (const [t, x, y] of names) write(g, t, x, y, 25, '#fbf3dd', SERIF);
};
const LIST = [['Sausage', '11.20'], ['Smoked ham', '26.50'], ['Salami', '18.40'], ['T-bone', '24.90'], ['Mince', '9.50'], ['Soup bones', 'free']];
const board = (g, W, H) => {
  g.fillStyle = '#1c211f'; g.fillRect(0, 0, W, H); const font = '"Chalkboard SE", "Comic Sans MS", cursive';
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.008 + (i % 5) * 0.004})`; g.beginPath(); g.ellipse((i * 137) % W, (i * 211) % H, 90, 24, i, 0, 7); g.fill(); }
  write(g, 'TODAY', W / 2, 72, 80, '#f3e7c0', font); g.fillStyle = '#c8503f'; g.fillRect(70, 124, W - 140, 5);
  LIST.forEach(([a, b], i) => { const y = 190 + i * 74; g.font = `bold 41px ${font}`; g.textBaseline = 'middle'; g.fillStyle = i % 2 ? '#f1ede0' : '#f0cf83'; g.textAlign = 'left'; g.fillText(a, 38, y); g.textAlign = 'right'; g.fillText(b, W - 38, y); });
  write(g, 'Fresh fish: soon', W / 2, H - 60, 40, '#8fc0d6', font);
};

export function addSigns(scene, K, { wood, beam }) {
  const frames = [], f = 0.03;
  const hang = (draw, [W, H], w, x, y, z, turn) => {
    const h = (w * H) / W, k = K.LITE ? 0.5 : 1, m = sticker(K, w, h, picture(W * k, H * k, (g) => { g.scale(k, k); draw(g, W, H); }));
    const at = new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z); m.applyMatrix4(at.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.012))); scene.add(m);
    for (const [a, b, c, d] of [[-w / 2 - f, w / 2 + f, h / 2, h / 2 + f], [-w / 2 - f, w / 2 + f, -h / 2 - f, -h / 2], [-w / 2 - f, -w / 2, -h / 2, h / 2], [w / 2, w / 2 + f, -h / 2, h / 2]]) frames.push(beam(a, b, c, d, 0, 0.026).applyMatrix4(at));
  };
  hang(animal(POSTERS.ox), [760, 510], 1.02, ROOM.x0, 1.62, 0.35, Math.PI / 2); hang(animal(POSTERS.pig), [760, 480], 0.96, ROOM.x0, 1.6, -0.95, Math.PI / 2);
  hang(board, [512, 700], 0.5, -1.79, 1.56, ROOM.z0, 0);
  merge(frames, wood, scene);
}
