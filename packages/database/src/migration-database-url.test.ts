import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  databaseHost,
  loadMigrationTarget,
  remoteMigrationRefusal,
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

describe('loadMigrationTarget', () => {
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
      envLocal: `DATABASE_URL=${POOLED}\nDATABASE_URL_UNPOOLED=${DIRECT}\nNEON_BRANCH=production\n`,
      packageEnv: `DATABASE_URL=${LOCAL}\n`,
    });
    expect(loadMigrationTarget(packageDir, {})).toEqual({
      url: DIRECT,
      source: 'env-file',
      neonBranch: 'production',
    });
  });

  it('uses the shell before either file, and the package .env when alone', () => {
    const packageDir = makeRepo({
      envLocal: `DATABASE_URL_UNPOOLED=${DIRECT}\n`,
    });
    expect(loadMigrationTarget(packageDir, { DATABASE_URL: LOCAL })).toEqual({
      url: LOCAL,
      source: 'shell',
    });
    expect(
      loadMigrationTarget(
        makeRepo({ packageEnv: `DATABASE_URL=${LOCAL}\n` }),
        {},
      )?.url,
    ).toBe(LOCAL);
  });
});

describe('remoteMigrationRefusal', () => {
  const fromFile = {
    url: DIRECT,
    source: 'env-file',
    neonBranch: 'production',
  } as const;

  it('refuses a remote URL from an env file, naming host and branch', () => {
    const refusal = remoteMigrationRefusal(fromFile, {});
    expect(refusal).toMatch(/ep-x\.neon\.tech \(Neon branch production\)/);
    expect(refusal).not.toMatch(/u:p@/);
  });

  it('allows it with ALLOW_REMOTE_MIGRATE=1', () => {
    expect(
      remoteMigrationRefusal(fromFile, { ALLOW_REMOTE_MIGRATE: '1' }),
    ).toBeUndefined();
  });

  it('allows a shell URL and a local URL from a file', () => {
    expect(
      remoteMigrationRefusal({ url: DIRECT, source: 'shell' }, {}),
    ).toBeUndefined();
    expect(
      remoteMigrationRefusal({ url: LOCAL, source: 'env-file' }, {}),
    ).toBeUndefined();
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
