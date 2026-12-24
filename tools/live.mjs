// npm run live   after a push: waits for the deploy of this commit, then opens every room on the public site.
import { execFileSync } from 'node:child_process';
import { ROOT, LAYOUTS, ROOMS, pool } from './lib/util.mjs';
import { openPage } from './lib/chrome.mjs';

const sh = (c, ...a) => execFileSync(c, a, { cwd: ROOT, encoding: 'utf8' }).trim(), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = sh('git', 'rev-parse', 'HEAD'), [, owner, repo] = /[:/]([^/:]+)\/([^/]+?)(?:\.git)?$/.exec(sh('git', 'remote', 'get-url', 'origin')), site = `https://${owner}.github.io/${repo}/`;
let state; for (let i = 0; i < 60; i++) { [state] = JSON.parse(sh('gh', 'run', 'list', '--workflow', 'deploy.yml', '--commit', sha, '--limit', '1', '--json', 'status,conclusion,url')); if (state?.status === 'completed' || (!state && i > 5)) break; await sleep(5000); }
if (state?.conclusion !== 'success') { console.log(`FAIL  ${state ? `the deploy of ${sha.slice(0, 7)} ended as ${state.conclusion ?? state.status}: ${state.url}` : `there is no deploy for ${sha.slice(0, 7)}. Was it pushed?`}`); process.exit(1); }
console.log(`PASS  ${sha.slice(0, 7)} is deployed`);
const ok = await pool(ROOMS.map((r) => async () => { let page, good = false, why = ''; try { page = await openPage(`${site}?room=${r}`); good = await page.until(`!!window.flood && !document.querySelector('#play').hidden && document.title.startsWith(${JSON.stringify(LAYOUTS[r].name)})`, 45000) && !page.errors.length; why = page.errors.join(' | '); } catch (e) { why = e.message; } finally { await page?.close(); } console.log(`${good ? 'PASS' : 'FAIL'}  ${site}?room=${r} ${why}`); return good; }), 3);
process.exit(ok.every(Boolean) ? 0 : 1);
