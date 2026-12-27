// Runs inside the page, after inpage.js: lists all that decides how a room looks, in numbers instead of pictures.
// Taken in a fresh, dry room before anything moves, so only a change in the room or in the drawing shows up here.
(() => {
  const T = window.tool, short = (v) => (Number.isFinite(v) ? Number(v.toPrecision(5)) : String(v));
  const seen = new Map();
  const hash = (a) => {
    if (seen.has(a)) return seen.get(a);
    const all = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), whole = all.length >> 2;
    const words = a.byteOffset % 4 ? new Uint32Array(all.slice(0, whole * 4).buffer) : new Uint32Array(a.buffer, a.byteOffset, whole);
    let h = 2166136261; for (let i = 0; i < words.length; i++) h = Math.imul(h ^ words[i], 16777619) ^ (h >>> 15);
    for (let i = whole * 4; i < all.length; i++) h = Math.imul(h ^ all[i], 16777619);
    const out = (h >>> 0).toString(36); seen.set(a, out); return out;
  };
  const small = new OffscreenCanvas(32, 32).getContext('2d', { willReadFrequently: true });
  // Kept with their pixels: what a page draws itself can differ by one step from one load to the next.
  const kept = {};
  const pixels = (i) => {
    if (seen.has(i)) return seen.get(i);
    small.clearRect(0, 0, 32, 32); small.drawImage(i, 0, 0, 32, 32);
    const d = small.getImageData(0, 0, 32, 32).data, out = `px-${hash(d)}`;
    kept[out] = btoa(String.fromCharCode(...d)); seen.set(i, out); return out;
  };
  const texture = (t) => {
    const i = t.image, size = i ? `${i.width}x${i.height}` : 'empty'; let what = 'drawn';
    if (i?.data) what = hash(i.data);
    else if (i && !t.isRenderTargetTexture) try { what = pixels(i); } catch { what = 'unreadable'; }
    return [size, what, t.colorSpace, t.wrapS, t.wrapT, t.magFilter, t.minFilter, ...[...t.repeat, ...t.offset, t.rotation].map(short)].join(' ');
  };
  // Numbers, colours, vectors and textures as text; null for what says nothing about the look.
  const value = (v) => {
    if (typeof v === 'number') return short(v);
    if (typeof v === 'boolean' || typeof v === 'string') return v;
    if (v?.isTexture) return texture(v);
    if (ArrayBuffer.isView(v)) return hash(v);
    if (v?.isColor || v?.isVector2 || v?.isVector3 || v?.isVector4 || v?.isMatrix3 || v?.isMatrix4) return v.toArray().map(short).join(' ');
    if (Array.isArray(v) && v.length < 200) return v.map(value).join(' ');
    return null;
  };
  const NOT = new Set(['uuid', 'id', 'version', 'name', 'type', 'vertexShader', 'fragmentShader']);   // shaders have their own list
  const fields = (o) => {
    const out = {};
    for (const [k, v] of Object.entries(o)) { if (NOT.has(k)) continue; const t = value(v); if (t !== null) out[k] = t; }
    return out;
  };

  T.scene = () => {
    const f = window.flood, { scene, renderer, phys, pipe, gpu } = f, gl = renderer.getContext();
    T.fresh(); T.picture(); scene.updateMatrixWorld(true);
    const named = new Map(phys.bodies.map((b) => [b.mesh, b.name])), things = [], materials = new Set();
    const label = (o) => { for (let p = o; p && p !== scene; p = p.parent) { const n = named.get(p) || p.name; if (n) return n; } return ''; };
    const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    scene.traverse((o) => {
      const at = o.matrixWorld.elements, spot = [at[12], at[13], at[14]].map((v) => Number(v.toFixed(3)));
      if (o.isLight) {
        const t = o.target?.matrixWorld.elements, s = o.shadow, more = {};
        if (t) more.target = [t[12], t[13], t[14]].map(short).join(' ');
        if (s) Object.assign(more, { shadowSize: s.mapSize.toArray().join('x'), shadowBias: s.bias, shadowRadius: s.radius });
        const own = fields(o); for (const k of ['position', 'up', 'matrixAutoUpdate', 'matrixWorldNeedsUpdate']) delete own[k];
        things.push({ kind: o.type, name: label(o), spot, is: { ...own, ...more, visible: shown(o) } }); return;
      }
      if (!o.isMesh && !o.isPoints && !o.isLine) return;
      const g = o.geometry, tris = (g.index?.count ?? g.attributes.position?.count ?? 0) / 3;
      const list = [o.material].flat(); list.forEach((m) => materials.add(m));
      const shape = Object.entries(g.attributes).map(([k, a]) => `${k} ${hash((a.data ?? a).array)}`);
      if (g.index) shape.push(`index ${hash(g.index.array)}`);
      const is = { place: [...at].map((v) => Number(v.toFixed(4))).join(' '), shape: shape.join(', '), range: `${g.drawRange.start} ${g.drawRange.count}`,
        visible: shown(o), castShadow: o.castShadow, receiveShadow: o.receiveShadow, renderOrder: o.renderOrder, layers: o.layers.mask };
      if (o.isInstancedMesh) Object.assign(is, { count: o.count, copies: hash(o.instanceMatrix.array), tints: o.instanceColor ? hash(o.instanceColor.array) : '' });
      things.push({ kind: o.type, name: label(o), spot, tris: Math.round(tris), is, mats: list });
    });
    // The passes that turn the room into a picture, and those that draw the water's own textures.
    for (const [owner, at] of [['pipeline', pipe], ['water', gpu]]) for (const [k, m] of Object.entries(at)) if (m?.isMaterial) { materials.add(m); m.sceneName = `${owner} ${k}`; }
    // A uniform that several materials share is listed once, on its own.
    const uses = new Map(), uniforms = (m) => Object.entries(renderer.properties.get(m).uniforms ?? m.uniforms ?? {}).filter(([k]) => /^u[A-Z]/.test(k));
    for (const m of materials) for (const [k, u] of uniforms(m)) { const q = uses.get(u) ?? { k, n: 0 }; q.n++; uses.set(u, q); }
    const shared = {}; for (const [u, { k, n }] of uses) if (n > 1) { const v = value(u.value); if (v !== null) (shared[k] ??= []).push(v); }
    const describe = (m) => {
      const own = fields(m); delete own.sceneName;
      for (const [k, u] of uniforms(m)) if (uses.get(u).n === 1) { const v = value(u.value); if (v !== null) own[k] = v; }
      return own;
    };
    const known = new Map([...materials].map((m) => [m, describe(m)]));
    for (const t of things) { t.mats?.forEach((m, i) => { for (const [k, v] of Object.entries(known.get(m))) t.is[`material${i || ''} ${k}`] = v; }); delete t.mats; }
    for (const [m, is] of known) if (m.sceneName) things.push({ kind: 'pass', name: m.sceneName, spot: [0, 0, 0], is });
    const shaders = renderer.info.programs.map((p) => ({ name: p.name, text: `${gl.getShaderSource(p.vertexShader)}\n${gl.getShaderSource(p.fragmentShader)}`.replace(/^#define SHADER_NAME.*$/gm, '') }));   // named after whoever came first
    // Passes that a dry room has no use for, such as mist, are not built yet. Their own code counts all the same.
    for (const m of materials) if (m.sceneName && !renderer.properties.get(m).programs?.size) shaders.push({ name: m.sceneName, text: `${m.vertexShader}\n${m.fragmentShader}` });
    const drawing = { exposure: renderer.toneMappingExposure, toneMapping: renderer.toneMapping, shadows: renderer.shadowMap.type, background: value(scene.background), environment: value(scene.environment) };
    return { things, shared: Object.fromEntries(Object.entries(shared).map(([k, v]) => [k, v.map(String).sort().join(' | ')])), shaders, drawing, pixels: kept };
  };
})();
