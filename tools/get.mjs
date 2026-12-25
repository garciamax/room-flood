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

const [kind, ...names] = process.argv.slice(2);
const usage = 'npm run get model <name...>, or npm run get texture <name...> (names: polyhaven.com), or npm run get gltf <name> <folder>';
if (kind === 'gltf' ? names.length !== 2 : !['model', 'texture'].includes(kind) || !names.length) {
  console.error(usage); process.exit(2);
}
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'room-flood-get-'));
process.on('exit', () => fs.rmSync(temp, { recursive: true, force: true }));
const get = async (url) => {
  const r = await fetch(url, { headers: { 'User-Agent': 'asset-fetch/1.0' } });
  if (!r.ok) throw new Error(`${url}: ${r.status}`); return Buffer.from(await r.arrayBuffer());
};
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
  return doc.nodes.map((n) => n.name);
}
let bad = false;
const store = async (name, home, make) => {
  if (fs.existsSync(home)) { console.log(`${name} is here already`); return; }
  try {
    const parts = await make();
    const kb = fs.readdirSync(home, { recursive: true }).reduce((s, f) => s + fs.statSync(path.join(home, f)).size, 0) / 1000;
    console.log(`PASS  ${kind} ${name}, ${Math.round(kb)} kB${parts ? `, pieces: ${parts.join(', ')}` : ''}`);
  } catch (e) { bad = true; fs.rmSync(home, { recursive: true, force: true }); console.log(`FAIL  ${name}: ${e.message}`); }
};
const homes = path.join(ROOT, 'public/assets', `${kind}s`);
if (kind === 'gltf') await store(names[0], path.join(ROOT, 'public/assets/models', names[0]), () => gltf(...names));
else await Promise.all(names.map((name) => store(name, path.join(homes, name), async () => {
  const files = JSON.parse(await get(`https://api.polyhaven.com/files/${name}`));
  return (kind === 'model' ? model : texture)(name, files);
})));
process.exit(bad ? 1 : 0);
