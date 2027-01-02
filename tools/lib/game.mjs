// Opens one room of a built copy, ready to be driven by the helpers in inpage.js. props: for the lab, what to put in it.
// tap: true, or a preset: the sandbox for the tap. leak: the same for the gaps around the door.
// edit: with the editor of src/edit open.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, layoutOf } from './util.mjs';
import { serve, openPage } from './chrome.mjs';
import { step } from './metrics.mjs';

const INJECT = fs.readFileSync(path.join(ROOT, 'tools/lib/inpage.js'), 'utf8');

export const openRoom = (dist, room, how) => step('load', () => load(dist, room, how), room);
async function load(dist, room, { lite = 0, layouts, props = [], tap = false, leak = false, edit = false, ...size } = {}) {
  const L = layouts ? layouts[room] : layoutOf(room), extra = (props.length ? `&prop=${props.join()}` : '') + (tap ? `&tap${tap === true ? '' : `=${encodeURIComponent(JSON.stringify(tap))}`}` : '') + (leak ? `&leak${leak === true ? '' : `=${encodeURIComponent(JSON.stringify(leak))}`}` : '') + (edit ? '&edit' : ''), server = await serve(dist);
  let page; try { page = await openPage(`${server.url}?room=${room}&lite=${lite}${extra}`, { inject: INJECT, ...size }); } catch (e) { server.close(); throw e; }
  const close = async () => { await page.close(); server.close(); };
  const opened = () => page.until(`!!window.flood && !document.querySelector('#play').hidden`).catch(() => false);
  if (!await opened()) { const text = await page.evaluate(`document.querySelector('#status')?.textContent`).catch(() => ''); await close(); throw new Error(`the room did not load${text ? ` (it says "${text}")` : ''}${page.errors.length ? `: ${page.errors.join(' | ')}` : ''}${server.stats.missing.length ? `, missing files: ${server.stats.missing.join(', ')}` : ''}`); }
  const rules = { room: L.ROOM, end: L.DOOR.end, top: Math.max(L.ROOM.h, L.WELL?.h ?? 0, L.WINDOW.top ?? 0), max: L.FLOOD.max, pipe: L.FLOOD.pipe, door: [L.DOOR.z0, L.DOOR.z1], well: L.WELL ?? null, taps: (L.FIXTURES ?? []).map((f) => f.id) };
  const know = () => page.evaluate(`Object.assign(tool, ${JSON.stringify({ rules, start: L.START })})`); await know();
  // The same room, loaded again: the only way back to exactly the same start.
  const again = () => step('reload', async () => { await page.evaluate('window.flood = null'); await page.reload(); if (!await opened()) throw new Error('the room did not load a second time'); await know(); }, room);
  return { ...page, stats: server.stats, again, close };
}

export const savePicture = (file, url) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')); };
