// Runs inside the lab, after inpage.js, and measures the one prop in it. asset.mjs judges the results.
(() => {
  const f = window.flood, { THREE } = f.room, T = window.tool, A = (window.asset = {});
  const AT = [0, 0], V = (...a) => new THREE.Vector3(...a);
  const body = () => f.phys.bodies[0], shown = (b) => { const l = []; b.mesh.traverse((o) => { if (o.isMesh && o.parent.name !== 'shapes') l.push(o); }); return l; };
  const round = (v, n = 3) => Number(v.toFixed(n));

  // The triangles you see, in the body's own frame: nine numbers each.
  const triangles = (b) => {
    b.mesh.updateMatrixWorld(true); const back = b.mesh.matrixWorld.clone().invert(), out = [];
    for (const o of shown(b)) {
      const m = back.clone().multiply(o.matrixWorld), p = o.geometry.attributes.position, ix = o.geometry.index, v = V();
      for (let i = 0, n = ix ? ix.count : p.count; i < n; i++) { v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(m); out.push(v.x, v.y, v.z); }
    }
    return out;
  };
  // Points spread evenly over them, the same every time.
  const scatter = (t, count) => {
    const a = V(), b = V(), c = V(), sums = []; let sum = 0, seed = 1;
    const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647, get = (i) => { a.fromArray(t, i); b.fromArray(t, i + 3); c.fromArray(t, i + 6); };
    for (let i = 0; i < t.length; i += 9) { get(i); sum += b.sub(a).cross(c.sub(a)).length(); sums.push(sum); }
    const out = [];
    for (let k = 0, i = 0; k < count; k++) {
      const s = ((k + 0.5) / count) * sum; while (sums[i] < s) i++; get(i * 9);
      let u = chance(), v = chance(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
      out.push(a.clone().addScaledVector(b.sub(a), u).addScaledVector(c.sub(a), v));
    }
    return out;
  };

  // What it collides as: for each shape, how far outside it a point is, and points on its surface.
  const solids = (b) => {
    const out = [];
    for (let i = 0; i < b.rb.numColliders(); i++) {
      const c = b.rb.collider(i); if (!c.collisionGroups()) continue;
      const s = c.shape, t = c.translationWrtParent(), mid = V(t.x, t.y, t.z), e = s.halfExtents, r = s.radius, h = s.halfHeight, k = s.borderRadius ?? 0;
      const q = e && V(e.x + k, e.y + k, e.z + k), d = V();
      const away = (p) => {
        d.copy(p).sub(mid); if (e) return d.set(Math.max(0, Math.abs(d.x) - q.x), Math.max(0, Math.abs(d.y) - q.y), Math.max(0, Math.abs(d.z) - q.z)).length();
        if (h) return Math.hypot(Math.max(0, Math.hypot(d.x, d.z) - r), Math.max(0, Math.abs(d.y) - h)); return Math.max(0, d.length() - r);
      };
      const g = (e ? new THREE.BoxGeometry(q.x * 2, q.y * 2, q.z * 2) : h ? new THREE.CylinderGeometry(r, r, h * 2, 24) : new THREE.IcosahedronGeometry(r, 3)).translate(mid.x, mid.y, mid.z);
      const n = g.index ? g.toNonIndexed() : g, volume = e ? 8 * q.x * q.y * q.z : h ? Math.PI * r * r * h * 2 : (4 / 3) * Math.PI * r ** 3;
      out.push({ away, volume, skin: scatter(n.attributes.position.array, 300) });
    }
    return out;
  };

  // How the picture and the collision shape differ: how far things you see stick out of the shape, and how
  // far the shape reaches beyond anything you see. The worst twentieth, in metres.
  A.fit = () => {
    const b = body(), S = solids(b), seen = scatter(triangles(b), 1500), worst = (l) => l.sort((p, q) => p - q)[Math.floor(l.length * 0.95)];
    const out = worst(seen.map((p) => Math.min(...S.map((s) => s.away(p)))));
    const skin = S.flatMap((s) => s.skin.filter((p) => S.every((o) => o === s || o.away(p) > 0)));
    const empty = worst(skin.map((p) => { let m = 9; for (const q of seen) m = Math.min(m, p.distanceToSquared(q)); return Math.sqrt(m); }));
    return { out: round(out), empty: round(empty), volume: S.reduce((a, s) => a + s.volume, 0), displaced: b.vol };
  };

  // What it costs, and whether its geometry is sound.
  A.cost = () => {
    const b = body(), list = shown(b), mats = new Set(list.map((o) => o.material)), maps = new Set(), bad = []; let tris = 0;
    for (const o of list) {
      const { position: p, normal: n } = o.geometry.attributes; tris += (o.geometry.index?.count ?? p.count) / 3;
      if (!p.array.every(Number.isFinite)) bad.push(`${o.material.name || 'a mesh'} has invalid positions`);
      if (!n || !n.array.every(Number.isFinite)) bad.push(`${o.material.name || 'a mesh'} has no valid normals`);
    }
    for (const m of mats) for (const v of Object.values(m)) if (v?.isTexture && v.image) maps.add(v.source);
    let bytes = 0, large = 0; for (const { data: i } of maps) { bytes += i.width * i.height * 4 * 4 / 3; large = Math.max(large, i.width, i.height); }
    return { triangles: Math.round(tris), meshes: list.length, 'texture MB': round(bytes / 1e6, 1), large, bad, half: b.half.toArray().map((v) => round(v, 4)) };
  };

  // Looks at it from 14 sides for places where you see the back of a face. The game does not draw those, so they are
  // holes: a part built inside out, or an open end. A second skin right behind closes one. Returns the largest share
  // of what you see from one side, and a picture of that side with the holes in red.
  A.holes = () => {
    const b = body(), r = f.renderer, N = 256, R = b.half.length() * 1.02, near = Math.max(0.004, R * 0.03);
    const t = new THREE.WebGLRenderTarget(N, N, { depthBuffer: true, type: THREE.FloatType }), all = new Float32Array(N * N * 4), drawn = all.slice();
    // Red: is this the back? Green: how far away. Blue: how it faces us, for the picture.
    const paint = (side, both) => new THREE.ShaderMaterial({
      side: both ? THREE.DoubleSide : side, vertexShader: 'varying vec3 n; void main(){ n = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 n; void main(){ gl_FragColor = vec4(${['gl_FrontFacing ? 0. : 1.', 'gl_FrontFacing ? 1. : 0.', '0.'][side]}, gl_FragCoord.z * ${(R * 4).toFixed(6)}, abs(normalize(n).z), 1.); }`,
    });
    b.mesh.updateMatrixWorld(true); const back = b.mesh.matrixWorld.clone().invert();
    const [open, real] = [true, false].map((both) => {
      const s = new THREE.Scene(), mats = [0, 1, 2].map((side) => paint(side, both));
      for (const o of shown(b)) { const m = new THREE.Mesh(o.geometry, mats[o.material.side]); m.matrixAutoUpdate = false; m.matrix.copy(back).multiply(o.matrixWorld); m.frustumCulled = false; s.add(m); }
      return s;
    });
    const cam = new THREE.OrthographicCamera(-R, R, R, -R, 0, R * 4), clear = r.getClearColor(new THREE.Color()), alpha = r.getClearAlpha(); let worst = { share: -1 };
    const draw = (s, px) => { r.setRenderTarget(t); r.setClearColor(0, 0); r.clear(); r.render(s, cam); r.readRenderTargetPixels(t, 0, 0, N, N, px); };
    for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
      if (![1, 3].includes(Math.abs(x) + Math.abs(y) + Math.abs(z))) continue;
      cam.up.set(0, x || z ? 1 : 0, x || z ? 0 : 1); cam.position.set(x, y, z).normalize().multiplyScalar(R * 2); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); draw(open, all); draw(real, drawn);
      const px = new Uint8ClampedArray(N * N * 4); let red = 0, sum = 0;
      for (let i = 0; i < all.length; i += 4) {
        if (!all[i + 3]) { px[i + 3] = 255; continue; }
        const hole = all[i] > 0.5 && !(drawn[i + 3] && drawn[i + 1] - all[i + 1] < near), c = 60 + 170 * all[i + 2]; sum++; if (hole) red++;
        const o = (N - 1 - ((i / 4 / N) | 0)) * N * 4 + (i % (N * 4)); px[o] = hole ? 255 : c; px[o + 1] = px[o + 2] = hole ? 0 : c;
      }
      for (let i = 3; i < px.length; i += 4) px[i] = 255;
      const share = sum ? red / sum : 1; if (share > worst.share) worst = { share, from: [x, y, z], px };
    }
    r.setRenderTarget(null); r.setClearColor(clear, alpha); t.dispose();
    const c = document.createElement('canvas'); c.width = c.height = N; c.getContext('2d').putImageData(new ImageData(worst.px, N, N), 0, 0);
    return { share: round(worst.share * 100, 2), from: worst.from, url: c.toDataURL('image/png') };
  };

  // --- moving it about
  const put = (y, turn = [0, 0, 0]) => {
    const b = body(), q = b.quat.clone().setFromEuler(new THREE.Euler(...turn, 'YXZ')), z = { x: 0, y: 0, z: 0 };
    b.rb.setTranslation({ x: AT[0], y, z: AT[1] }, true); b.rb.setRotation(q, true); b.rb.setLinvel(z, true); b.rb.setAngvel(z, true); f.phys.sync(b); return b;
  };
  const speed = (b) => { const v = b.rb.linvel(), a = b.rb.angvel(); return Math.hypot(v.x, v.y, v.z) + Math.hypot(a.x, a.y, a.z) * b.rad; };
  const lowest = (b) => { const t = triangles(b), p = V(); let y = 9; for (let i = 0; i < t.length; i += 3) y = Math.min(y, p.fromArray(t, i).applyMatrix4(b.mesh.matrixWorld).y); return y; };
  const calm = () => { f.camera.fov = 72; f.camera.updateProjectionMatrix(); T.fresh(); f.S.pipe = false; f.game.now.valve = 0; f.S.playing = false; };
  // Runs until it has kept still for half a second. Returns how long that took, or null.
  const settle = (limit, still) => { const b = body(); let t = 0, quiet = 0; while (t < limit && quiet < 0.5) { T.go(1 / 45); t += 1 / 45; quiet = speed(b) < still ? quiet + 1 / 45 : 0; } return quiet < 0.5 ? null : round(t - quiet, 1); };

  // Set down on the floor from half a centimetre up.
  A.stand = () => {
    calm(); T.look(0, 1.6, -2.5, Math.PI, 0); const b = put(body().half.y + 0.005), up = V(0, 1, 0); const t = settle(5, 0.03);
    return { still: t, gap: round(lowest(b)), tilt: Math.round(up.applyQuaternion(b.quat).angleTo(V(0, 1, 0)) * 57.3), moved: round(Math.hypot(b.pos.x - AT[0], b.pos.z - AT[1]), 2) };
  };
  // Dropped from 25 cm into deep, calm water, tilted, so that a tall thing does not balance on its end first. How often it splashes down again after 2 s, and then a second of
  // watching: how much of it is under water, how much it bobs, and how far its middle stays below the surface at best. What runs on rails only gets wet.
  A.float = () => {
    const { rail } = body(), deep = rail ? b0() : 1.3; calm(); T.look(0, 2.2, -2.5, Math.PI, -0.5); T.fill(deep, 1); T.go(1); const b = rail ? put(b0()) : put(deep + 0.25 + b0(), [0.5, 0, 0.2]);
    T.go(2); let again = 0; const list = f.phys.splashes; list.push = (s) => { again++; return Array.prototype.push.call(list, s); }; T.go(4); delete list.push;
    let low = 9, high = -9, wet = 0; const n = 45; for (let i = 0; i < n; i++) { T.go(1 / 45); low = Math.min(low, b.pos.y); high = Math.max(high, b.pos.y); wet += b.wet / n; }
    return { wet: round(wet, 2), again, bob: round(high - low), gap: round(lowest(b)), under: round(f.sim.level - high), url: soaked(b) };
  };
  // The picture of it in the water, from where it has drifted to.
  const soaked = (b) => {
    const sunk = !b.rail && b.pos.y < f.sim.level - b0() * 1.5; AT[0] = b.pos.x; AT[1] = b.pos.z;
    frame(b.pos.y, sunk ? -0.35 : -0.12, 1.5); f.pipe.render(1); const { url } = T.picture(); AT[0] = AT[1] = 0; return url;
  };
  const b0 = () => body().half.y;
  // Taken in hand and lifted, the way a player does it.
  A.carry = () => {
    calm(); const b = put(b0() + 0.005), p = b.samples.reduce((a, s) => (Math.hypot(s.x, s.y, s.z) < Math.hypot(a.x, a.y, a.z) ? s : a)), eye = Math.max(0.6, b.pos.y + 0.7), away = b.half.z + 0.9;
    const pitch = (y) => Math.atan2(y - eye, away); T.go(0.3); T.look(b.pos.x + p.x, eye, b.pos.z - away, Math.PI, pitch(b.pos.y + p.y));
    f.S.playing = true; f.S.tool = 0; f.camera.updateMatrixWorld(true); f.game.press(); const got = f.player.held === b; if (!got) return { got }; const from = b.pos.y;
    T.look(b.pos.x, eye, b.pos.z - away, Math.PI, 0.25); T.go(2); const up = round(b.pos.y - from, 2); f.game.drop(); return { got, up };
  };
  // Thrown hard at the walls, the floor and the ceiling, dry and then into water.
  A.throws = () => {
    const names = [[0, 0], [1.6, 0], [3.1, -0.3], [-1.6, 0.4], [2.3, 0.9], [0.8, -1]];
    for (const deep of [0, 1.2]) for (const [k, [yaw, pitch]] of names.entries()) {
      calm(); if (deep) T.fill(deep, 0.4); T.look(yaw === 0 ? 0 : 1.5 * Math.sin(yaw), 1.7, 1.5 * Math.cos(yaw), yaw, pitch); f.S.playing = true; f.pick(3); f.S.lmb = true; T.go(0.05); f.S.lmb = false;
      const b = f.phys.bodies.find((c) => c.spawned); if (!b) return `throw ${k + 1} did not happen`; let top = 0;
      for (let i = 0; i < 45; i++) { T.go(1 / 45); top = Math.max(top, Math.hypot(...Object.values(b.rb.linvel()))); const w = T.wrong(); if (w) return `throw ${k + 1}${deep ? ' into water' : ''}: ${w}`; }
      if (top > 14) return `throw ${k + 1}${deep ? ' into water' : ''}: it flew off at ${top.toFixed(0)} m/s`;
    }
    return null;
  };

  // --- pictures. The view is as narrow as a photographer's, so small and large things look alike.
  const frame = (y, pitch, wide = 1.25) => {
    const b = body(), c = f.camera, r = b.half.length(), d = Math.min(2.7, Math.max(0.5, r * 4.5));
    T.look(AT[0], y - Math.sin(pitch) * d, AT[1] - Math.cos(pitch) * d, Math.PI, pitch); c.fov = (2 * Math.atan((r * wide) / d)) * 57.3; c.updateProjectionMatrix();
  };
  A.pictures = () => {
    const out = {}, h = b0(), shot = (name, y, turn, pitch) => { put(y, turn); frame(y, pitch); f.pipe.render(1); out[name] = T.picture(); };
    calm(); T.go(0.2);
    shot('front', h, [0, 2.6, 0], -0.3); shot('back', h, [0, 2.6 + Math.PI, 0], -0.3); shot('below', body().half.z + 0.001, [-Math.PI / 2, 2.6, 0], -0.2);
    f.room.shapes(body()); shot('shape', h, [0, 2.6, 0], -0.3); f.room.hide(body());
    return out;
  };
})();
