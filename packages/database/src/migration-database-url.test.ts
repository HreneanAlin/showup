import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  databaseHost,
  loadMigrationDatabaseUrl,
  resolveMigrationDatabaseUrl,
} from './migration-database-url.js';

const LOCAL = 'postgres://postgres:postgres@localhost:5432/app';
const POOLED = 'postgres://u:p@ep-x-pooler.neon.tech/neondb';
const DIRECT = 'postgres://u:p@ep-x.neon.tech/neondb';

describe('resolveMigrationDatabaseUrl', () => {
  it('lets a shell DATABASE_URL beat an unpooled URL from a file', () => {
    expect(
      resolveMigrationDatabaseUrl([
        { DATABASE_URL: LOCAL },
        { DATABASE_URL: POOLED, DATABASE_URL_UNPOOLED: DIRECT },
      ]),
    ).toBe(LOCAL);
  });

  it('prefers the unpooled URL within one source, including the shell', () => {
    expect(
      resolveMigrationDatabaseUrl([
        { DATABASE_URL: POOLED, DATABASE_URL_UNPOOLED: DIRECT },
      ]),
    ).toBe(DIRECT);
  });

  it('falls through empty sources and returns undefined when none is set', () => {
    expect(resolveMigrationDatabaseUrl([{}, { DATABASE_URL: LOCAL }])).toBe(
      LOCAL,
    );
    expect(resolveMigrationDatabaseUrl([{}, {}])).toBeUndefined();
  });
});

describe('loadMigrationDatabaseUrl', () => {
  function makeRepo(files: { envLocal?: string; packageEnv?: string }) {
    const root = mkdtempSync(join(tmpdir(), 'migration-url-'));
    const packageDir = join(root, 'packages', 'database');
    mkdirSync(packageDir, { recursive: true });
    if (files.envLocal) writeFileSync(join(root, '.env.local'), files.envLocal);
    if (files.packageEnv)
      writeFileSync(join(packageDir, '.env'), files.packageEnv);
    return packageDir;
  }

  it('uses the root .env.local unpooled URL before the package .env', () => {
    const packageDir = makeRepo({
      envLocal: `DATABASE_URL=${POOLED}\nDATABASE_URL_UNPOOLED=${DIRECT}\n`,
      packageEnv: `DATABASE_URL=${LOCAL}\n`,
    });
    expect(loadMigrationDatabaseUrl(packageDir, {})).toBe(DIRECT);
  });

  it('uses the shell before either file, and the package .env when alone', () => {
    const packageDir = makeRepo({
      envLocal: `DATABASE_URL_UNPOOLED=${DIRECT}\n`,
    });
    expect(loadMigrationDatabaseUrl(packageDir, { DATABASE_URL: LOCAL })).toBe(
      LOCAL,
    );
    expect(
      loadMigrationDatabaseUrl(
        makeRepo({ packageEnv: `DATABASE_URL=${LOCAL}\n` }),
        {},
      ),
    ).toBe(LOCAL);
  });
});

describe('databaseHost', () => {
  it('returns the host without credentials', () => {
    expect(databaseHost(DIRECT)).toBe('ep-x.neon.tech');
  });

  it('rejects a malformed URL without echoing it', () => {
    expect(() => databaseHost('not a url:secret')).toThrow(
      /not a valid connection string/,
    );
    expect(() => databaseHost('not a url:secret')).not.toThrow(/secret/);
  });
});
