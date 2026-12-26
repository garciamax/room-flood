// Runs inside the page, after inpage.js. A plan of the room: straight down from far away, with everything
// above `cut` left out, the axes and the sizes in metres. For talking about which way a room should change.
(() => {
  const UP = 100, W = 1600, H = 1000, RED = '#ff5a4d', BLUE = '#5aa9ff', GREEN = '#7be08a';
  const TAU = Math.PI * 2;

  window.tool.plan = ({ room: R, end, splits, cut }) => {
    const f = window.flood, cam = f.camera;
    const mx = (R.x0 + end) / 2, mz = (R.z0 + R.z1) / 2;
    const tall = Math.max(R.z1 - R.z0 + 2.9, ((end - R.x0 + 2.4) * H) / W);
    const was = { fov: cam.fov, near: cam.near, far: cam.far };
    cam.fov = (2 * Math.atan(tall / 2 / UP) * 360) / TAU;
    cam.near = UP - cut; cam.far = UP + 20; cam.updateProjectionMatrix();
    window.tool.look(mx, UP, mz, 0, -TAU / 4); window.tool.go(0.03);
    const shot = window.tool.picture();
    Object.assign(cam, was); cam.updateProjectionMatrix();

    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H;
    const k = H / tall, px = (x) => W / 2 + (x - mx) * k, pz = (z) => H / 2 + (z - mz) * k;
    const line = (x0, y0, x1, y1, color, wide = 2, dash = []) => {
      g.strokeStyle = color; g.lineWidth = wide; g.setLineDash(dash);
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]);
    };
    const tip = (x, y, a, color, s = 13) => {
      g.fillStyle = color; g.beginPath(); g.moveTo(x, y);
      for (const d of [2.7, -2.7]) g.lineTo(x + s * Math.cos(a + d), y + s * Math.sin(a + d));
      g.fill();
    };
    const text = (s, x, y, color, size = 20, turn = 0) => {
      g.save(); g.translate(x, y); g.rotate(turn); g.font = `600 ${size}px sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(s).width + 12;
      g.fillStyle = 'rgba(12,14,18,.86)'; g.fillRect(-w / 2, -size * 0.68, w, size * 1.36);
      g.fillStyle = color; g.fillText(s, 0, 1); g.restore();
    };
    // A size with an arrow at both ends. x and z take turns: along = 0 runs along x.
    const size = (along, a, b, at, color, name) => {
      const P = along ? pz : px, p = P(a), q = P(b), turn = along ? TAU / 4 : 0;
      const [x0, y0, x1, y1] = along ? [at, p, at, q] : [p, at, q, at];
      line(x0, y0, x1, y1, color, 3); tip(x0, y0, turn + TAU / 2, color); tip(x1, y1, turn, color);
      text(`${name} ${(b - a).toFixed(2)} m`, (x0 + x1) / 2, (y0 + y1) / 2, color, 20, along ? -TAU / 4 : 0);
    };

    return new Promise((done) => {
      const i = new Image(); i.onload = () => {
        g.fillStyle = '#14161a'; g.fillRect(0, 0, W, H); g.drawImage(i, 0, 0, W, H);
        const L = px(R.x0), Q = px(R.x1), A = pz(R.z0), B = pz(R.z1);
        // a line at every metre, and its number outside the wall
        for (let x = Math.ceil(R.x0); x <= R.x1; x++) {
          line(px(x), A, px(x), B, 'rgba(255,255,255,.22)', 1); text(`${x}`, px(x), A - 40, RED, 16);
        }
        for (let z = Math.ceil(R.z0); z <= R.z1; z++) {
          line(L, pz(z), Q, pz(z), 'rgba(255,255,255,.22)', 1); text(`${z}`, L - 40, pz(z), BLUE, 16);
        }
        g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(L, A, Q - L, B - A);
        // the axes through the middle of the room, pointing to plus
        line(L, pz(0), Q - 8, pz(0), RED, 4); tip(Q, pz(0), 0, RED, 20);
        line(px(0), A, px(0), B - 8, BLUE, 4); tip(px(0), B, TAU / 4, BLUE, 20);
        text('−X', L + 26, pz(0), RED, 24); text('+X', Q - 44, pz(0), RED, 24);
        text('−Z', px(0), A + 24, BLUE, 24); text('+Z', px(0), B - 42, BLUE, 24);
        g.fillStyle = GREEN; g.beginPath(); g.arc(px(0), pz(0), 8, 0, TAU); g.fill();
        text(`Y points at you, height ${R.h.toFixed(2)} m`, px(0) + 165, pz(0) + 30, GREEN, 18);
        // sizes: the parts near the room, the whole outside them
        const parts = (along, a, b, at, color) => {
          let from = a; for (const [to, name] of [...splits[along], [b, splits.last[along]]]) {
            size(along, from, to, at, color, name); from = to;
          }
        };
        if (splits[0].length) parts(0, R.x0, R.x1, B + 44, RED);
        if (splits[1].length) parts(1, R.z0, R.z1, L - 84, BLUE);
        size(0, R.x0, R.x1, B + 90, RED, 'X'); size(1, R.z0, R.z1, L - 130, BLUE, 'Z');
        done({ ...shot, url: c.toDataURL('image/png') });
      }; i.src = shot.url;
    });
  };
})();
