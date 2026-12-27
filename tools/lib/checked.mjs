// Remembers which files have passed a full check, so that npm run ship publishes nothing else.
// Files count by what they say: checked first and committed later, or in another worktree, is the same.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { ROOT } from './util.mjs';

const git = (args, env = {}) => execFileSync('git', args, {
  cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'],
}).trim();
// Texts change nothing in the game, and approved pictures are saved after the check that made them.
const aside = (f) => f.endsWith('.md') || f.startsWith('.claude/') || f.startsWith('tools/approved/');
const list = () => path.resolve(ROOT, git(['rev-parse', '--git-common-dir']), 'room-flood-checked.json');
const read = () => { try { return JSON.parse(fs.readFileSync(list(), 'utf8')); } catch { return []; } };

// The print of a commit.
export function printOf(commit) {
  const files = git(['ls-tree', '-r', '-z', commit]).split('\0').filter((l) => l && !aside(l.split('\t')[1]));
  return createHash('sha1').update(files.join('\0')).digest('hex');
}
// The print of the files as they are now, which is that of a commit with all of them. The real index stays as it is.
export function printNow() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'room-flood-index-')), index = path.join(dir, 'index');
  try {
    fs.copyFileSync(path.resolve(ROOT, git(['rev-parse', '--git-path', 'index'])), index);
    git(['add', '-A'], { GIT_INDEX_FILE: index }); return printOf(git(['write-tree'], { GIT_INDEX_FILE: index }));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

export const passed = (print) => read().includes(print);
// ok: these files passed. Otherwise they failed, and an earlier pass no longer counts.
export function remember(print, ok) {
  const rest = read().filter((p) => p !== print);
  fs.writeFileSync(list(), JSON.stringify(ok ? [print, ...rest].slice(0, 50) : rest));
}
