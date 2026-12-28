// Started before a simulation (node --import), this writes down every file it loads or reads, for reuse.mjs.
import fs from 'node:fs';
import * as module from 'node:module';
import { fileURLToPath } from 'node:url';

const seen = new Set(), file = process.env.LOADS;
const note = (f) => { if (f.startsWith('/') && !f.includes('/node_modules/')) seen.add(f); };
module.registerHooks?.({
  load(url, context, next) {
    if (url.startsWith('file:')) note(fileURLToPath(url));
    return next(url, context);
  },
});
for (const name of ['readFileSync', 'readdirSync', 'readFile', 'readdir', 'openSync', 'createReadStream']) {
  const was = fs[name];
  fs[name] = (f, ...rest) => { if (f instanceof URL) note(fileURLToPath(f)); else if (typeof f === 'string') note(fs.realpathSync(f)); return was(f, ...rest); };
}
const write = fs.writeFileSync;
// Without hooks nothing is known, so nothing is written and nothing will be reused.
if (file && module.registerHooks) process.on('exit', () => write(file, JSON.stringify([...seen])));
