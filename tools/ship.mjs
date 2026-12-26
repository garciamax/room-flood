// npm run ship   after commits are ready on main: verifies a clean tree on main, pushes to origin/main,
//                and runs npm run live to confirm every room loads on the published site.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { ROOT } from './lib/util.mjs';

const sh = (c, ...a) => execFileSync(c, a, { cwd: ROOT, encoding: 'utf8' }).trim();
const passthrough = (c, ...a) => { try { execFileSync(c, a, { cwd: ROOT, stdio: 'inherit' }); } catch (e) { process.exit(e.status || 1); } };

const branch = sh('git', 'rev-parse', '--abbrev-ref', 'HEAD');
if (branch !== 'main') { console.error(`FAIL  on branch "${branch}", switch to or fast-forward main before shipping.`); process.exit(1); }
const dirty = sh('git', 'status', '--porcelain');
if (dirty) { console.error(`FAIL  working tree is not clean. Commit first (or run npm run approve if needed):\n${dirty}`); process.exit(1); }
const ahead = Number(sh('git', 'rev-list', '--count', 'origin/main..HEAD'));
if (!ahead) { console.log('Nothing ahead of origin/main to push. Running live check anyway.'); }
else { console.log(`Pushing ${ahead} commit${ahead > 1 ? 's' : ''} to origin/main...`); passthrough('git', 'push', 'origin', 'main'); }
passthrough(process.execPath, path.join(ROOT, 'tools/live.mjs'));
