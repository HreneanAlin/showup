// PostToolUse hook: run Prettier on the file Claude just edited.
// Never blocks Claude; formatting problems are reported by `pnpm check`.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const FORMATTABLE = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.mjs',
  '.cjs',
  '.json',
  '.md',
  '.css',
  '.yaml',
  '.yml',
]);

let input = {};
try {
  input = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  process.exit(0);
}

const filePath = input?.tool_input?.file_path;
const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const prettier = join(projectDir, 'node_modules', '.bin', 'prettier');

if (
  !filePath ||
  !FORMATTABLE.has(extname(filePath)) ||
  !existsSync(filePath) ||
  !existsSync(prettier)
) {
  process.exit(0);
}

spawnSync(
  prettier,
  ['--write', '--ignore-unknown', '--log-level=warn', filePath],
  {
    cwd: projectDir,
    stdio: 'ignore',
  },
);
process.exit(0);
