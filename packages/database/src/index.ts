import type { PGlite } from '@electric-sql/pglite';
import { sql, type SQL } from 'drizzle-orm';
import { readMigrationFiles } from 'drizzle-orm/migrator';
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

/**
 * How many shipped migrations the database lacks: the migrations `runMigrations` would apply.
 * Uses the migrator's own rule (a journal entry is pending when it is newer than the latest
 * recorded `created_at`). Only reads: it never creates the `drizzle` schema or its table.
 */
export async function pendingMigrationCount(
  db: DatabaseClient,
): Promise<number> {
  const shipped = readMigrationFiles({ migrationsFolder: MIGRATIONS_FOLDER });
  // Two queries: Postgres resolves table names at planning time, so a single statement that
  // reads the table fails on a database where it does not exist yet.
  const [table] = await rowsOf<{ name: string | null }>(
    db,
    sql`select to_regclass('drizzle.__drizzle_migrations')::text as name`,
  );
  if (!table?.name) return shipped.length;
  const [latest] = await rowsOf<{ last_applied: string | null }>(
    db,
    sql`select max(created_at)::text as last_applied from drizzle.__drizzle_migrations`,
  );
  const lastApplied = latest?.last_applied;
  if (lastApplied == null) return shipped.length;
  return shipped.filter((m) => m.folderMillis > Number(lastApplied)).length;
}

/** Rows of a raw query. node-postgres and PGlite both return them as `rows`. */
async function rowsOf<T>(db: DatabaseClient, query: SQL): Promise<T[]> {
  const result = await db.execute(query);
  return (result as unknown as { rows: T[] }).rows;
}

/** Releases the client's connections (ends the pool, or closes the PGlite database). */
export async function closeDatabase(db: DatabaseClient) {
  const client = db.$client;
  if (client instanceof Pool) await client.end();
  else await client.close();
}

export { schema };
