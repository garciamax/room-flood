// The menu. A room only loads once it is picked; the choice lives in the address, so a
// link or a refresh goes straight to that room and Back returns here.
import { LAYOUTS, layoutOf } from './layouts.js';
import { TOUCH, GPU, SLOW } from './device.js';
import { advice } from './gpu.js';

const $ = (s) => document.querySelector(s), search = new URLSearchParams(location.search), asked = search.get('room');
document.body.classList.toggle('touch', TOUCH);

const tip = GPU.weak || SLOW ? advice(GPU, navigator.userAgent) : null;
if (tip) { const c = document.createElement('code'); c.textContent = tip[1] ?? ''; $('#tip').append(tip[0], c, tip[2] ?? ''); $('#tip').hidden = false; }

// With &edit in the address things can be moved: src/edit.
const main = () => import('./main.js');
const open = (id) => (search.has('edit') && id !== 'lab' ? import('./edit/open.js').then((m) => m.openEditor(id, main)) : main());

const load = (id) => {
  document.title = `${layoutOf(id).name} – Room flood`;
  $('#rooms').hidden = true; $('#back').hidden = false; $('#status').textContent = `Loading the ${layoutOf(id).name.toLowerCase()}…`;
  open(id).catch((e) => { console.error(e); $('#status').textContent = 'The room could not be loaded. Check your connection and reload the page.'; });
};

for (const [id, { name }] of Object.entries(LAYOUTS)) {
  const b = document.createElement('button'); b.innerHTML = `<img src="${import.meta.env.BASE_URL}assets/rooms/${id}.webp" alt="" width="640" height="400"><span>${name}</span>`;
  b.onclick = () => { const u = new URL(location.href); u.searchParams.set('room', id); history.pushState(null, '', u); load(id); };
  $('#rooms').append(b);
}
$('#back').onclick = () => { const u = new URL(location.href); u.searchParams.delete('room'); location.href = u.href; };
addEventListener('popstate', () => location.reload());
if (layoutOf(asked)) load(asked); else { $('#rooms').hidden = false; $('#status').textContent = 'Pick a room to flood.'; }
