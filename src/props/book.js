// A picture book with hard covers, lying flat.
import { painted } from '../shapes.js';
import { block, picture, sticker, write } from '../toys.js';

const W = 0.21, D = 0.26, H = 0.018;
export default { mass: 0.45, rel: 0.75, make };

function make(K) {
  const x = W / 2, z = D / 2;
  const g = painted(K, [
    ['#1f5f9e', block(-x, x, 0, 0.003, -z, z, 0.0012), block(-x, x, H - 0.003, H, -z, z, 0.0012), block(-x, -x + 0.004, 0, H, -z, z, 0.0015)],
    ['#f3ecda', block(-x + 0.002, x - 0.005, 0.002, H - 0.002, -z + 0.005, z - 0.005, 0.001)],
  ], { roughness: 0.45 }, { porous: 0.4 });
  const front = sticker(K, W - 0.008, D - 0.004, picture(420, 520, (c, w, h) => {
    const disc = (a, b, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(a, b, r, 0, 7); c.fill(); };
    c.fillStyle = '#7cc3e8'; c.fillRect(0, 0, w, h); disc(330, 175, 44, '#ffd84a');
    for (const [a, b] of [[90, 170], [200, 140]]) for (const k of [-26, 0, 26]) disc(a + k, b - (k ? 0 : 12), 22, '#fff');
    c.fillStyle = '#1f6fa8'; c.beginPath(); c.moveTo(0, h); for (let i = 0; i <= w; i += 6) c.lineTo(i, 360 + Math.sin(i * 0.06) * 12); c.lineTo(w, h); c.fill();
    c.fillStyle = '#c9281b'; c.beginPath(); c.moveTo(110, 318); c.lineTo(310, 318); c.lineTo(275, 378); c.lineTo(145, 378); c.fill();
    c.fillStyle = '#fff6e0'; c.beginPath(); c.moveTo(212, 305); c.lineTo(212, 190); c.lineTo(295, 305); c.fill(); c.fillRect(202, 185, 6, 135);
    write(c, 'THE LITTLE', w / 2, 48, 44, '#17335a'); write(c, 'BOAT', w / 2, 100, 60, '#c9281b');
  }));
  front.rotation.x = -Math.PI / 2; front.position.set(0.001, H + 0.0004, 0); g.add(front); return g;
}
