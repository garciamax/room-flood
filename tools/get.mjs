// npm run get search model <query...>     npm run get search texture <query...>
// npm run get model hand_truck [more]     npm run get texture container_side [more]
// npm run get gltf pizza_planet_car ~/Downloads/pizza_planet_car
// Fetches CC0 assets from Poly Haven at 1024 pixels and stores them the way the game reads them:
// WebP, each with a half-size .s.webp twin for phones. Needs cwebp (brew install webp).
// gltf: a model you already have, unzipped, from somewhere that only downloads to a login (Sketchfab).
// Its licence file is kept beside it as LICENSE.txt: credit the author where the game is shared.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, run } from './lib/util.mjs';
import { step } from './lib/metrics.mjs';

const [kind, ...names] = process.argv.slice(2);
const usage = 'npm run get search <model|texture> <query...>, npm run get <model|texture> <name...>, or npm run get gltf <name> <folder>';
if (kind === 'search' ? !['model', 'texture'].includes(names[0]) || names.length < 2 : kind === 'gltf' ? names.length !== 2 : !['model', 'texture'].includes(kind) || !names.length) {
  console.error(usage); process.exit(2);
}
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'room-flood-get-'));
process.on('exit', () => fs.rmSync(temp, { recursive: true, force: true }));
const get = async (url) => {
  const r = await fetch(url, { headers: { 'User-Agent': 'asset-fetch/1.0' } });
  if (!r.ok) throw new Error(`${url}: ${r.status}`); return Buffer.from(await r.arrayBuffer());
};
if (kind === 'search') {
  const [what, ...words] = names, terms = words.map((w) => w.toLowerCase());
  const list = JSON.parse(await step('search', () => get(`https://api.polyhaven.com/assets?t=${what}s`), what));
  const hits = Object.entries(list).filter(([id, a]) => {
    const hay = `${id} ${a.name ?? ''} ${(a.categories ?? []).join(' ')} ${(a.tags ?? []).join(' ')}`.toLowerCase();
    return terms.every((t) => hay.includes(t));
  }).sort((a, b) => (b[1].download_count ?? 0) - (a[1].download_count ?? 0));
  if (!hits.length) { console.log(`No Poly Haven ${what}s matched: ${words.join(' ')}`); process.exit(0); }
  for (const [id, a] of hits.slice(0, 30)) console.log(`${id.padEnd(32)} ${(a.name ?? '').padEnd(28)} ${(a.categories ?? []).join(', ')}`);
  if (hits.length > 30) console.log(`... and ${hits.length - 30} more`);
  process.exit(0);
}
// One picture as WebP in both sizes. Normals keep more detail than colours need.
async function webp(bytes, to) {
  const from = path.join(temp, `${Math.random()}`.slice(2)); fs.writeFileSync(from, bytes);
  const q = /nor/.test(path.basename(to)) ? '86' : '80';
  for (const [size, out] of [['1024', `${to}.webp`], ['512', `${to}.s.webp`]]) {
    const { code, text } = await run('cwebp', ['-quiet', '-q', q, '-m', '6', '-resize', size, '0', from, '-o', out]);
    if (code) throw new Error(`cwebp: ${text}`);
  }
}
async function texture(name, files) {
  const dir = path.join(ROOT, 'public/assets/textures', name); fs.mkdirSync(dir, { recursive: true });
  const maps = { diff: files.Diffuse, nor: files.nor_gl, arm: files.arm };
  await Promise.all(Object.entries(maps).map(async ([k, m]) => webp(await get(m['1k'].jpg.url), path.join(dir, k))));
}
async function model(name, files) {
  const { url, include } = files.gltf['1k'].gltf, gltf = JSON.parse(await get(url));
  const dir = path.join(ROOT, 'public/assets/models', name); fs.mkdirSync(path.join(dir, 'textures'), { recursive: true });
  await Promise.all(Object.entries(include).map(async ([file, { url: from }]) => {
    if (/\.(jpg|png)$/.test(file)) await webp(await get(from), path.join(dir, file.replace(/\.\w+$/, '')));
    else fs.writeFileSync(path.join(dir, path.basename(file)), await get(from));
  }));
  for (const i of gltf.images ?? []) { i.uri = i.uri.replace(/\.\w+$/, '.webp'); i.mimeType = 'image/webp'; }
  fs.writeFileSync(path.join(dir, 'model.gltf'), JSON.stringify(gltf));
  return gltf.nodes.map((n) => n.name);
}
// A glTF folder from elsewhere: the .bin stays, every picture becomes WebP in textures/, both sizes.
async function gltf(name, from) {
  const file = fs.readdirSync(from).find((f) => f.endsWith('.gltf'));
  if (!file) throw new Error(`${from} holds no .gltf file`);
  const doc = JSON.parse(fs.readFileSync(path.join(from, file), 'utf8'));
  const dir = path.join(ROOT, 'public/assets/models', name); fs.mkdirSync(path.join(dir, 'textures'), { recursive: true });
  for (const b of doc.buffers ?? []) fs.writeFileSync(path.join(dir, path.basename(b.uri)), fs.readFileSync(path.join(from, b.uri)));
  await Promise.all((doc.images ?? []).map(async (im) => {
    const base = path.basename(im.uri).replace(/\.\w+$/, '');
    await webp(fs.readFileSync(path.join(from, im.uri)), path.join(dir, 'textures', base));
    im.uri = `textures/${base}.webp`; im.mimeType = 'image/webp';
  }));
  // Old files say specular and glossiness, which the game no longer reads: diffuse becomes the base colour,
  // and 1 - glossiness the roughness, of plain metal-and-rough materials. Nothing left uses the extension.
  const SG = 'KHR_materials_pbrSpecularGlossiness';
  for (const m of doc.materials ?? []) {
    const sg = m.extensions?.[SG]; if (!sg) continue;
    const { diffuseTexture, diffuseFactor, glossinessFactor = 1 } = sg;
    m.pbrMetallicRoughness = { metallicFactor: 0, roughnessFactor: 1 - glossinessFactor, ...m.pbrMetallicRoughness };
    if (diffuseFactor) m.pbrMetallicRoughness.baseColorFactor = diffuseFactor;
    if (diffuseTexture) m.pbrMetallicRoughness.baseColorTexture = diffuseTexture;
    delete m.extensions[SG]; if (!Object.keys(m.extensions).length) delete m.extensions;
  }
  if (!(doc.materials ?? []).some((m) => m.extensions?.[SG])) for (const k of ['extensionsUsed', 'extensionsRequired']) {
    if (doc[k]) doc[k] = doc[k].filter((e) => e !== SG); if (!doc[k]?.length) delete doc[k];
  }
  const licence = fs.readdirSync(from).find((f) => /^licen[cs]e\.txt$/i.test(f));
  if (licence) fs.copyFileSync(path.join(from, licence), path.join(dir, 'LICENSE.txt'));
  fs.writeFileSync(path.join(dir, 'model.gltf'), JSON.stringify(doc));
  const dims = gltfBounds(doc);
  return { parts: doc.nodes.map((n) => n.name), dims };
}
// World-space bounding box of a glTF scene after applying all node matrices and TRS transforms.
function gltfBounds(doc) {
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const mul = (a, b) => {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  };
  const trs = (n) => {
    if (n.matrix) return n.matrix;
    const [tx, ty, tz] = n.translation ?? [0, 0, 0], [sx, sy, sz] = n.scale ?? [1, 1, 1], [x, y, z, w] = n.rotation ?? [0, 0, 0, 1];
    const x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
    return [(1 - yy - zz) * sx, (xy + wz) * sx, (xz - wy) * sx, 0, (xy - wz) * sy, (1 - xx - zz) * sy, (yz + wx) * sy, 0, (xz + wy) * sz, (yz - wx) * sz, (1 - xx - yy) * sz, 0, tx, ty, tz, 1];
  };
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  const visit = (idx, parent) => {
    const n = doc.nodes?.[idx]; if (!n) return;
    const m = mul(parent, trs(n));
    if (n.mesh !== undefined) for (const prim of doc.meshes?.[n.mesh]?.primitives ?? []) {
      const acc = doc.accessors?.[prim.attributes?.POSITION]; if (!acc?.min || !acc?.max) continue;
      for (let k = 0; k < 8; k++) {
        const px = k & 1 ? acc.max[0] : acc.min[0], py = k & 2 ? acc.max[1] : acc.min[1], pz = k & 4 ? acc.max[2] : acc.min[2];
        const wx = m[0] * px + m[4] * py + m[8] * pz + m[12], wy = m[1] * px + m[5] * py + m[9] * pz + m[13], wz = m[2] * px + m[6] * py + m[10] * pz + m[14];
        lo[0] = Math.min(lo[0], wx); hi[0] = Math.max(hi[0], wx);
        lo[1] = Math.min(lo[1], wy); hi[1] = Math.max(hi[1], wy);
        lo[2] = Math.min(lo[2], wz); hi[2] = Math.max(hi[2], wz);
      }
    }
    for (const c of n.children ?? []) visit(c, m);
  };
  const roots = doc.scenes?.[doc.scene ?? 0]?.nodes ?? (doc.nodes?.length ? [0] : []);
  for (const r of roots) visit(r, I);
  if (!Number.isFinite(lo[0])) return '';
  const s = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], axis = ['X', 'Y', 'Z'][s.indexOf(Math.max(...s))];
  return `${s.map((v) => v.toFixed(2)).join('x')} m (longest along ${axis})`;
}
let bad = false;
const store = async (name, home, make) => {
  if (fs.existsSync(home)) { console.log(`${name} is here already`); return; }
  try {
    const res = await step('get', make, name, { kind }), parts = Array.isArray(res) ? res : res?.parts, dims = res?.dims;
    const kb = fs.readdirSync(home, { recursive: true }).reduce((s, f) => s + fs.statSync(path.join(home, f)).size, 0) / 1000;
    console.log(`PASS  ${kind} ${name}, ${Math.round(kb)} kB${dims ? `, size: ${dims}` : ''}${parts ? `, pieces: ${parts.join(', ')}` : ''}`);
  } catch (e) { bad = true; fs.rmSync(home, { recursive: true, force: true }); console.log(`FAIL  ${name}: ${e.message}`); }
};
const homes = path.join(ROOT, 'public/assets', `${kind}s`);
if (kind === 'gltf') await store(names[0], path.join(ROOT, 'public/assets/models', names[0]), () => gltf(...names));
else await Promise.all(names.map((name) => store(name, path.join(homes, name), async () => {
  const files = JSON.parse(await get(`https://api.polyhaven.com/files/${name}`));
  return (kind === 'model' ? model : texture)(name, files);
})));
process.exit(bad ? 1 : 0);
