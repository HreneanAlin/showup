import type { PGlite } from '@electric-sql/pglite';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';

import * as schema from './schema.js';

/**
 * A Drizzle client for this schema. Production uses node-postgres; tests use an in-memory
 * PGlite database from `@repo/database/testing`. Routes only see the shared Postgres API.
 */
export type DatabaseClient = PgDatabase<PgQueryResultHKT, typeof schema> & {
  $client: Pool | PGlite;
};

/**
 * The generated migrations shipped with this package. Resolved from this module so it is
 * correct from both `src/` (tsx) and `dist/` (built), whatever the caller's working directory.
 */
export const MIGRATIONS_FOLDER = fileURLToPath(
  new URL('../drizzle', import.meta.url),
);

/** Connects to the Postgres server at `databaseUrl` (local Docker or Neon) through a pool. */
export function createDatabase(databaseUrl: string): DatabaseClient {
  const pool = new Pool({ connectionString: databaseUrl, max: 10 });
  return drizzle({ client: pool, schema });
}

/** Applies every pending migration in `MIGRATIONS_FOLDER`. */
export async function runMigrations(db: DatabaseClient) {
  // drizzle's node-postgres and PGlite migrators are the same function
  // (`db.dialect.migrate`), but each is typed for its own driver; this one serves both.
  await migrate(db as unknown as NodePgDatabase<typeof schema>, {
    migrationsFolder: MIGRATIONS_FOLDER,
  });
}

/** Releases the client's connections (ends the pool, or closes the PGlite database). */
export async function closeDatabase(db: DatabaseClient) {
  const client = db.$client;
  if (client instanceof Pool) await client.end();
  else await client.close();
}

export { schema };
