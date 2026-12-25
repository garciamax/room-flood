// npm run get model hand_truck [more]     npm run get texture container_side [more]
// Fetches CC0 assets from Poly Haven at 1024 pixels and stores them the way the game reads them:
// WebP, each with a half-size .s.webp twin for phones. Needs cwebp (brew install webp).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, run } from './lib/util.mjs';

const [kind, ...names] = process.argv.slice(2);
if (!['model', 'texture'].includes(kind) || !names.length) {
  console.error('npm run get model <name...>, or npm run get texture <name...>. Names: polyhaven.com'); process.exit(2);
}
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'room-flood-get-'));
process.on('exit', () => fs.rmSync(temp, { recursive: true, force: true }));
const get = async (url) => {
  const r = await fetch(url, { headers: { 'User-Agent': 'asset-fetch/1.0' } });
  if (!r.ok) throw new Error(`${url}: ${r.status}`); return Buffer.from(await r.arrayBuffer());
};
// One picture as WebP in both sizes. Normals keep more detail than colours need.
async function webp(url, to) {
  const from = path.join(temp, `${Math.random()}`.slice(2)); fs.writeFileSync(from, await get(url));
  const q = /nor/.test(path.basename(to)) ? '86' : '80';
  for (const [size, out] of [['1024', `${to}.webp`], ['512', `${to}.s.webp`]]) {
    const { code, text } = await run('cwebp', ['-quiet', '-q', q, '-m', '6', '-resize', size, '0', from, '-o', out]);
    if (code) throw new Error(`cwebp: ${text}`);
  }
}
async function texture(name, files) {
  const dir = path.join(ROOT, 'public/assets/textures', name); fs.mkdirSync(dir, { recursive: true });
  const maps = { diff: files.Diffuse, nor: files.nor_gl, arm: files.arm };
  await Promise.all(Object.entries(maps).map(([k, m]) => webp(m['1k'].jpg.url, path.join(dir, k))));
}
async function model(name, files) {
  const { url, include } = files.gltf['1k'].gltf, gltf = JSON.parse(await get(url));
  const dir = path.join(ROOT, 'public/assets/models', name); fs.mkdirSync(path.join(dir, 'textures'), { recursive: true });
  await Promise.all(Object.entries(include).map(async ([file, { url: from }]) => {
    if (/\.(jpg|png)$/.test(file)) await webp(from, path.join(dir, file.replace(/\.\w+$/, '')));
    else fs.writeFileSync(path.join(dir, path.basename(file)), await get(from));
  }));
  for (const i of gltf.images ?? []) { i.uri = i.uri.replace(/\.\w+$/, '.webp'); i.mimeType = 'image/webp'; }
  fs.writeFileSync(path.join(dir, 'model.gltf'), JSON.stringify(gltf));
  return gltf.nodes.map((n) => n.name);
}
let bad = false;
await Promise.all(names.map(async (name) => {
  const home = path.join(ROOT, 'public/assets', `${kind}s`, name);
  if (fs.existsSync(home)) { console.log(`${name} is here already`); return; }
  try {
    const files = JSON.parse(await get(`https://api.polyhaven.com/files/${name}`));
    const parts = await (kind === 'model' ? model : texture)(name, files);
    const kb = fs.readdirSync(home, { recursive: true }).reduce((s, f) => s + fs.statSync(path.join(home, f)).size, 0) / 1000;
    console.log(`PASS  ${kind} ${name}, ${Math.round(kb)} kB${parts ? `, pieces: ${parts.join(', ')}` : ''}`);
  } catch (e) { bad = true; fs.rmSync(home, { recursive: true, force: true }); console.log(`FAIL  ${name}: ${e.message}`); }
}));
process.exit(bad ? 1 : 0);
