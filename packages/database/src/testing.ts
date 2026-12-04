import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';

import { runMigrations, type DatabaseClient } from './index.js';
import * as schema from './schema.js';

// Test-only helpers: in-memory Postgres (PGlite) databases that need no server, Docker or
// network. Production code imports `@repo/database`, never this module.

/**
 * Migrates one in-memory database, then returns a function that opens a fresh, independent
 * copy of it. Copying the saved data directory takes ~50 ms, against ~350 ms to create and
 * migrate a database from scratch. Close each copy with `closeDatabase` when the test is done.
 *
 * @example
 * const openTestDatabase = await createTestDatabaseFactory(); // once per test file
 * const db = openTestDatabase(); // per test: migrated, empty, ready to seed
 */
export async function createTestDatabaseFactory(): Promise<
  () => DatabaseClient
> {
  const template = new PGlite();
  await runMigrations(drizzle({ client: template, schema }));
  const dataDir = await template.dumpDataDir('none');
  await template.close();

  return () =>
    drizzle({ client: new PGlite({ loadDataDir: dataDir }), schema });
}

/**
 * An empty, unmigrated in-memory database, for tests of what happens before migrations run.
 * Close it with `closeDatabase` when the test is done.
 */
export function openEmptyTestDatabase(): DatabaseClient {
  return drizzle({ client: new PGlite(), schema });
}
