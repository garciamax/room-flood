// Opens a room with the editor: ?room=kitchen&edit. What was changed before goes into the layout first, because the
// water, the collisions and the picture are all built from it. Only then may anything load that reads config.js.
import { layoutOf } from '../layouts.js';
import { applyTo, load, save } from './draft.js';

const ready = () => new Promise((done) => {
  const look = () => (window.flood ? done() : setTimeout(look, 50)); look();
});

export async function openEditor(room, main) {
  const draft = load(room), { from, lost } = applyTo(layoutOf(room), draft); save(room, draft);
  await main(); await ready();
  const { startEditor } = await import('./editor.js');
  window.edit = await startEditor({ room, draft, from, lost });
}
