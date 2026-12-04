import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';

type Env = Record<string, string | undefined>;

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
 * Resolves the migration URL from the shell, then the repo-root .env.local that
 * `neon deploy` / `neon checkout` write, then this package's .env. Reads the files without
 * touching `process.env`.
 *
 * @param packageDir The `packages/database` directory.
 */
export function loadMigrationDatabaseUrl(
  packageDir: string,
  shell: Env = process.env,
): string | undefined {
  const files = [
    join(packageDir, '../../.env.local'),
    join(packageDir, '.env'),
  ];
  const fileEnvs = files
    .filter((file) => existsSync(file))
    .map((file) => parseEnv(readFileSync(file, 'utf8')));
  return resolveMigrationDatabaseUrl([shell, ...fileEnvs]);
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
