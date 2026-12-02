// Stop hook: before Claude finishes, typecheck the workspace if TypeScript files changed.
// Exit code 2 sends the errors back to Claude so it fixes them instead of stopping.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

let input = {};
try {
  input = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  // No input: still run the check.
}

// Avoid loops: if Claude is already continuing because of this hook, let it stop.
if (input?.stop_hook_active) process.exit(0);

const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

const status = spawnSync('git', ['status', '--porcelain'], {
  cwd: projectDir,
  encoding: 'utf8',
});
const changedTs = (status.stdout ?? '')
  .split('\n')
  .some((line) => /\.(ts|tsx|mts|cts)$/.test(line.trim()));

if (!changedTs) process.exit(0);

const result = spawnSync('pnpm', ['-s', 'typecheck'], {
  cwd: projectDir,
  encoding: 'utf8',
});

// pnpm not on PATH for the hook: don't block Claude over a tooling problem.
if (result.error) process.exit(0);
if (result.status === 0) process.exit(0);

const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
  .trim()
  .split('\n')
  .slice(-60)
  .join('\n');
process.stderr.write(
  `pnpm typecheck failed. Fix these errors before finishing:\n${output}\n`,
);
process.exit(2);
