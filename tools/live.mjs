// npm run live   after a push: waits for the deploy of this commit, then opens every room on the public site.
//   --deploy-only   only waits for the deploy (npm run ship)
import { execFileSync } from 'node:child_process';
import { ROOT, LAYOUTS, ROOMS, pool } from './lib/util.mjs';
import { openPage } from './lib/chrome.mjs';
import { saveDeploys } from './lib/deploys.mjs';
import { step } from './lib/metrics.mjs';

const sh = (c, ...a) => execFileSync(c, a, { cwd: ROOT, encoding: 'utf8' }).trim(), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = sh('git', 'rev-parse', 'HEAD'), [, owner, repo] = /[:/]([^/:]+)\/([^/]+?)(?:\.git)?$/.exec(sh('git', 'remote', 'get-url', 'origin')), site = `https://${owner}.github.io/${repo}/`;
let state; await step('wait for deploy', async () => { for (let i = 0; i < 120; i++) { [state] = JSON.parse(sh('gh', 'run', 'list', '--workflow', 'deploy.yml', '--commit', sha, '--limit', '1', '--json', 'status,conclusion,url')); if (state?.status === 'completed' || (!state && i > 5)) break; await sleep(5000); } }, sha.slice(0, 7));
// How long the deploy took is worth knowing, but no reason to fail.
try { step('save deploys', () => saveDeploys()); } catch (e) { console.log(`The times of the deploy could not be fetched: ${e.message.split('\n')[0]}`); }
if (state?.conclusion !== 'success') { console.log(`FAIL  ${state ? `the deploy of ${sha.slice(0, 7)} ended as ${state.conclusion || state.status}: ${state.url}` : `there is no deploy for ${sha.slice(0, 7)}. Was it pushed?`}`); process.exit(1); }
console.log(`PASS  ${sha.slice(0, 7)} is deployed`);
if (process.argv.includes('--deploy-only')) process.exit(0);
const checkOne = async (r) => {
  let page;
  try {
    page = await openPage(`${site}?room=${r}`);
    const good = await page.until(`!!window.flood && !document.querySelector('#play').hidden && document.title.startsWith(${JSON.stringify(LAYOUTS[r].name)})`, 45000) && !page.errors.length;
    return { good, why: page.errors.join(' | ') || (good ? '' : 'timed out') };
  } catch (e) { return { good: false, why: e.message }; } finally { await page?.close(); }
};
const ok = await pool(ROOMS.map((r) => () => step('open live', async (s) => {
  let res = await checkOne(r), retried = '';
  if (!res.good) { s.retried = true; await sleep(2000); const again = await checkOne(r); if (again.good) { retried = ` (after 1 retry: ${res.why})`; res = again; } else res = again; }
  console.log(`${res.good ? 'PASS' : 'FAIL'}  ${site}?room=${r}${retried}${res.good ? '' : ` ${res.why}`}`);
  s.ok = res.good; return res.good;
}, r)), 3);
process.exit(ok.every(Boolean) ? 0 : 1);
