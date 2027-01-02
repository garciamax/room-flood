// The panel of the editor: what is chosen, what can be added, and the text to pass on.
import './edit.css';

const el = (tag, props = {}, ...inside) => { const e = Object.assign(document.createElement(tag), props); e.append(...inside); return e; };
const button = (label, fn, title = '') => el('button', { type: 'button', textContent: label, onclick: (e) => { fn(); e.currentTarget?.blur(); }, title });
const bar = (...inside) => el('div', { className: 'bar' }, ...inside);
const short = (v) => String(Math.round(v * 1000) / 1000 || 0);

export function addPanel({ room, acts, about, state, LOOSE, HANGABLE }) {
  const title = el('h3'), say = el('p', { className: 'say', role: 'status' }), note = el('p', { className: 'note' }), fields = el('div', { className: 'fields' });
  const undo = button('Undo', acts.undo, 'Ctrl+Z or ⌘Z'), redo = button('Redo', acts.redo, 'With Shift');
  const turn = button('Rings', acts.turn, 'R: arrows to move it, or rings to turn it'), drop = button('Set down', acts.drop, 'C: onto what is below it');
  const back = button('Put back', acts.back, 'Where it was at first'), gone = button('Remove', acts.remove, 'Delete');
  const quarter = button('Turn 90°', () => acts.quarter(), 'T: a quarter to the left, with Shift to the right');
  const right = el('input', { type: 'checkbox' }), snap = el('label', { className: 'snap' }, right, 'Rings snap to 90°');
  right.onchange = () => { acts.right(right.checked); right.blur(); };
  const tools = bar(quarter, turn, drop, back, gone);

  const find = el('input', { type: 'search', placeholder: 'Search', ariaLabel: 'Search things to add' });
  const loose = el('div', { className: 'list' }, ...LOOSE.map((k) => button(k, () => acts.add(k))));
  find.oninput = () => { const q = find.value.trim().toLowerCase(); for (const b of loose.children) b.hidden = !b.textContent.includes(q); };
  const wall = el('div', { className: 'list' }, ...HANGABLE.map(([n, name]) => button(name, () => acts.hang(n))));

  const apply = button('Apply', acts.apply), waits = el('span'), pending = el('div', { className: 'bar waits' }, waits, apply);
  const text = el('textarea', { rows: 5, readOnly: true, spellcheck: false, ariaLabel: 'The changes as text' });
  const copy = button('Copy changes', acts.copy); let sure = 0;
  const clear = button('Start over', () => {       // a second press within three seconds does it
    if (sure) { clearTimeout(sure); sure = 0; clear.textContent = 'Start over'; acts.clear(); return; }
    clear.textContent = 'Really undo all?'; sure = setTimeout(() => { sure = 0; clear.textContent = 'Start over'; }, 3000);
  });
  const box = el('aside', { id: 'edit' },
    el('header', {}, el('h2', { textContent: 'Edit room' }), bar(undo, redo, button('Play', acts.play, 'B comes back here'))),
    el('section', {}, title, note, fields, tools, snap, say),
    el('details', { open: true }, el('summary', { textContent: 'Add a loose thing' }), find, loose),
    el('details', { open: true }, el('summary', { textContent: 'Add to a wall' }), wall),
    el('details', {}, el('summary', { textContent: 'Keys' }), el('p', { className: 'note', textContent:
      'Click to choose, then pull the arrows or the thing itself. Drag beside it to look around. W A S D fly, Q and E down and up. Hold Shift for steps of 5 cm or 15°. T turns by 90°, with Shift the other way. R shows rings for turning. C sets down, Delete removes.' })),
    el('footer', {}, pending, text, bar(copy, clear)));
  document.body.append(box);

  let inputs = [];
  const follow = () => { for (const [i, f] of inputs) if (document.activeElement !== i) i.value = short(f.get()); };
  const paint = () => {
    const a = about(), s = state(); title.textContent = a?.name ?? 'Nothing chosen';
    note.textContent = a ? a.note : 'Click something in the room, or add something.'; note.hidden = !note.textContent;
    inputs = (a?.fields ?? []).map((f) => {
      const i = el('input', { type: 'text', inputMode: 'decimal', ariaLabel: f.name });
      i.onchange = () => f.set(i.value.trim() === '' ? NaN : Number(i.value.replace(',', '.')));
      i.onkeydown = (e) => { if (e.key === 'Enter') i.blur(); }; return [i, f];
    });
    fields.replaceChildren(...inputs.map(([i, f]) => el('label', {}, el('span', { textContent: f.name }), i, el('small', { textContent: f.unit })))); follow();
    drop.hidden = !a?.thing; turn.hidden = quarter.hidden = !a?.turns;
    snap.hidden = !a?.turns || a.mode !== 'rotate'; right.checked = !!a?.right; turn.textContent = a?.mode === 'rotate' ? 'Move' : 'Rings'; back.hidden = !a?.changed; gone.hidden = !a?.removable;
    const bad = a?.warning || (s.kept ? '' : 'This browser keeps nothing: copy the text before you close the page.');
    say.textContent = [bad, s.message].filter(Boolean).join(' '); say.classList.toggle('bad', !!bad);
    undo.disabled = !s.undo; redo.disabled = !s.redo; pending.hidden = !s.waiting;
    waits.textContent = `${s.waiting} ${s.waiting === 1 ? 'change' : 'changes'} on the walls ${s.waiting === 1 ? 'waits' : 'wait'}`;
    text.value = s.changes ? s.text : 'No changes yet.'; copy.disabled = !s.changes; clear.disabled = !s.changes && !s.waiting;
  };
  return { paint, follow, select: () => text.select(), show: (on) => { box.hidden = !on; }, box, room };
}
