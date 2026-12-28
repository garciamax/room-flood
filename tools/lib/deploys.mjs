// Fetches how long the deploys on GitHub took, step by step, and what the check measured there, into .metrics.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT } from './util.mjs';
import { metricsDir, saveRun } from './metrics.mjs';

const gh = (...a) => execFileSync('gh', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const FIELDS = 'databaseId,status,conclusion,createdAt,updatedAt,headSha,headBranch,event,attempt';
const good = (c) => (c === 'success' ? true : c === 'failure' ? false : null);     // null: skipped or cancelled

// What the check wrote while it ran there: the workflow keeps it as "metrics". Deploys before that have none.
function detail(run) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'room-flood-metrics-'));
  try {
    gh('run', 'download', String(run), '--name', 'metrics', '--dir', dir);
    fs.mkdirSync(metricsDir(), { recursive: true });
    for (const f of fs.readdirSync(dir)) if (f.endsWith('.json')) fs.copyFileSync(path.join(dir, f), path.join(metricsDir(), f));
  } catch { /* none was kept */ } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

// All of the latest deploys that are over and not saved yet, also those nobody waited for. Returns how many.
export function saveDeploys(limit = 20) {
  const all = JSON.parse(gh('run', 'list', '--workflow', 'deploy.yml', '--limit', String(limit), '--json', FIELDS));
  let saved = 0;
  for (const r of all) {
    const id = `deploy-${r.databaseId}-${r.attempt}`;
    if (r.status !== 'completed' || fs.existsSync(path.join(metricsDir(), `${id}.json`))) continue;
    const { jobs, startedAt } = JSON.parse(gh('run', 'view', String(r.databaseId), '--json', 'jobs,startedAt'));
    const t0 = Date.parse(startedAt), steps = [];
    const add = (s, parent, name) => {
      const at = Date.parse(s.startedAt) - t0, took = Date.parse(s.completedAt) - Date.parse(s.startedAt);
      // What never ran has no times, or some from the year 1.
      const ran = at >= 0 && took >= 0;
      steps.push({ id: steps.length + 1, parent, name, of: s.name, at: ran ? at : null, ms: ran ? took : null, ok: good(s.conclusion), conclusion: s.conclusion });
      return steps.length;
    };
    for (const j of jobs) { const job = add(j, null, 'job'); for (const s of j.steps ?? []) add(s, job, 'step'); }
    detail(r.databaseId);
    saveRun({
      version: 1, id, tool: 'deploy', args: [], parent: null, started: new Date(t0).toISOString(), ms: Date.parse(r.updatedAt) - t0,
      code: null, ok: good(r.conclusion), commit: r.headSha, branch: r.headBranch, dirty: false, checkout: null, ci: true, machine: null,
      event: r.event, conclusion: r.conclusion, steps,
    });
    saved++;
  }
  return saved;
}
