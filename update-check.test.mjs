import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { commitsBehindUpstream, updateSessionUrl } from './update-check.mjs';

function git(cwd, ...args) {
  execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', ...args], { cwd, stdio: 'pipe' });
}

function commit(cwd, message) {
  writeFileSync(join(cwd, 'notes.txt'), message);
  git(cwd, 'add', '.');
  git(cwd, 'commit', '-q', '-m', message);
}

test('counts the commits the upstream has that the local checkout does not', async () => {
  const root = mkdtempSync(join(tmpdir(), 'update-check-'));
  try {
    const remote = join(root, 'remote.git');
    const local = join(root, 'local');
    const other = join(root, 'other');
    git(root, 'init', '-q', '--bare', '-b', 'main', remote);
    git(root, 'clone', '-q', remote, local);
    commit(local, 'first');
    git(local, 'push', '-q', '-u', 'origin', 'main');

    assert.equal(await commitsBehindUpstream(local), 0);

    git(root, 'clone', '-q', remote, other);
    commit(other, 'second');
    commit(other, 'third');
    git(other, 'push', '-q');

    assert.equal(await commitsBehindUpstream(local), 2);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('the update link opens a new code session in the app folder with the update prompt', () => {
  const url = new URL(updateSessionUrl('/Users/dev/projects/sample-app'));
  assert.equal(`${url.protocol}//${url.host}${url.pathname}`, 'claude://code/new');
  assert.equal(url.searchParams.get('folder'), '/Users/dev/projects/sample-app');
  assert.match(url.searchParams.get('prompt'), /git pull --ff-only/);
  assert.match(url.searchParams.get('prompt'), /cd "\/Users\/dev\/projects\/sample-app" &&/);
});
