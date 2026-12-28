// npm run ship   after commits are ready on main: verifies a clean tree on main and that exactly these files
//                passed a full check, pushes to origin/main, and waits for the deploy.
//                It does not open the rooms on the published site: that is npm run live, when the user asks.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { ROOT } from './lib/util.mjs';
import { printOf, passed } from './lib/checked.mjs';
import { step } from './lib/metrics.mjs';

const sh = (c, ...a) => execFileSync(c, a, { cwd: ROOT, encoding: 'utf8' }).trim();
const passthrough = (s, c, ...a) => { try { execFileSync(c, a, { cwd: ROOT, stdio: 'inherit' }); } catch (e) { s.ok = false; process.exit(e.status || 1); } };

const branch = sh('git', 'rev-parse', '--abbrev-ref', 'HEAD');
if (branch !== 'main') { console.error(`FAIL  on branch "${branch}", switch to or fast-forward main before shipping.`); process.exit(1); }
const dirty = sh('git', 'status', '--porcelain');
if (dirty) { console.error(`FAIL  working tree is not clean. Commit first (or run npm run approve if needed):\n${dirty}`); process.exit(1); }
const ahead = Number(sh('git', 'rev-list', '--count', 'origin/main..HEAD'));
if (!ahead) { console.log('Nothing ahead of origin/main to push. Looking at the deploy anyway.'); }
else {
  const [now, live] = step('hash files', () => [printOf('HEAD'), printOf('origin/main')]);
  if (now === live) console.log('Only texts or approved pictures changed: no check needed.');
  else if (!passed(now)) {
    console.error('FAIL  these files have not passed a full check. Nothing was pushed. Run: npm run check -- --all');
    process.exit(1);
  }
  console.log(`Pushing ${ahead} commit${ahead > 1 ? 's' : ''} to origin/main...`); step('push', (s) => passthrough(s, 'git', 'push', 'origin', 'main'), undefined, { commits: ahead });
}
step('deploy', (s) => passthrough(s, process.execPath, path.join(ROOT, 'tools/live.mjs'), '--deploy-only'));
