import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';

type Env = Record<string, string | undefined>;

/** Where a migration URL came from: set in the shell, or read from an env file. */
export type MigrationTarget = {
  url: string;
  source: 'shell' | 'env-file';
  /** The Neon branch the env file was pulled from (`NEON_BRANCH`), when it says. */
  neonBranch?: string;
};

/**
 * Picks the connection string for migrations and drizzle-kit. Sources are checked in order
 * (the shell first, then each env file), and the first source that sets either variable
 * wins, so `DATABASE_URL=<local> pnpm db:migrate` never falls through to Neon's .env.local.
 * Within a source, the direct DATABASE_URL_UNPOOLED beats DATABASE_URL: migrations run DDL
 * and should not go through Neon's pooler.
 */
export function resolveMigrationDatabaseUrl(
  sources: readonly Env[],
): string | undefined {
  for (const env of sources) {
    const url = env.DATABASE_URL_UNPOOLED || env.DATABASE_URL;
    if (url) return url;
  }
  return undefined;
}

/**
 * Resolves the migration target from the shell, then the repo-root .env.local that
 * `neon deploy` / `neon checkout` write, then this package's .env. Reads the files without
 * touching `process.env`.
 *
 * @param packageDir The `packages/database` directory.
 */
export function loadMigrationTarget(
  packageDir: string,
  shell: Env = process.env,
): MigrationTarget | undefined {
  const fromShell = resolveMigrationDatabaseUrl([shell]);
  if (fromShell) return { url: fromShell, source: 'shell' };

  const files = [
    join(packageDir, '../../.env.local'),
    join(packageDir, '.env'),
  ];
  const fileEnvs = files
    .filter((file) => existsSync(file))
    .map((file) => parseEnv(readFileSync(file, 'utf8')));
  for (const env of fileEnvs) {
    const url = resolveMigrationDatabaseUrl([env]);
    if (url) return { url, source: 'env-file', neonBranch: env.NEON_BRANCH };
  }
  return undefined;
}

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * Why `db:migrate` must not run against this target, or undefined when it may. A URL set in the
 * shell is an explicit choice (CI, the documented Docker command). A remote URL that only came
 * from an env file, such as the Neon branch that happens to be checked out (possibly the
 * default/production branch), needs ALLOW_REMOTE_MIGRATE=1, so DDL never reaches it by accident.
 */
export function remoteMigrationRefusal(
  target: MigrationTarget,
  shell: Env = process.env,
): string | undefined {
  if (target.source === 'shell' || shell.ALLOW_REMOTE_MIGRATE === '1') {
    return undefined;
  }
  const host = databaseHost(target.url);
  if (LOCAL_HOSTNAMES.has(new URL(target.url).hostname)) return undefined;
  const branch = target.neonBranch ? ` (Neon branch ${target.neonBranch})` : '';
  return (
    `Refusing to migrate ${host}${branch}: it comes from an env file, not the shell. ` +
    'Check the target (`neon checkout` picks it), then rerun with ALLOW_REMOTE_MIGRATE=1, ' +
    'or set DATABASE_URL in the shell.'
  );
}

/**
 * The host of a connection string, safe to log (never the credentials). Throws a clear error
 * for a malformed URL, without echoing it (it may contain a password).
 */
export function databaseHost(url: string): string {
  if (!URL.canParse(url)) {
    throw new Error(
      'The migration database URL (DATABASE_URL or DATABASE_URL_UNPOOLED) is not a valid connection string.',
    );
  }
  return new URL(url).host;
}
