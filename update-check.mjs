import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const GIT_TIMEOUT_MS = 30000;

function updatePrompt(repoDir) {
  return [
    "Update Mr Claudio's Assistant to the latest version from GitHub.",
    `Work in ${repoDir} itself, even if this session runs in a worktree: start every command below with \`cd "${repoDir}" &&\`.`,
    '1. Run `git status`. If there are local changes, or untracked files the pull would overwrite, stop and tell me instead of pulling.',
    '2. Run `git pull --ff-only`, then `pnpm install` and `pnpm test`.',
    '3. If the tests pass, restart the assistant with `kill $(lsof -ti tcp:4317 -sTCP:LISTEN)` and then `./start-assistant.sh`.',
    '4. Tell me in a few lines what the new version changed.',
  ].join('\n');
}

async function git(repoDir, args) {
  const { stdout } = await run('git', ['-C', repoDir, ...args], { timeout: GIT_TIMEOUT_MS });
  return stdout.trim();
}

export async function commitsBehindUpstream(repoDir) {
  await git(repoDir, ['fetch', '--quiet']);
  return Number(await git(repoDir, ['rev-list', '--count', 'HEAD..@{u}']));
}

export function updateSessionUrl(repoDir) {
  const params = new URLSearchParams({ folder: repoDir, prompt: updatePrompt(repoDir) });
  return `claude://code/new?${params}`;
}
