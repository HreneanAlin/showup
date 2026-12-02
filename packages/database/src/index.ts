import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { fileURLToPath } from 'node:url';

import * as schema from './schema.js';

export type DatabaseClient = ReturnType<typeof createDatabase>;

/**
 * The generated migrations shipped with this package. Resolved from this module so it is
 * correct from both `src/` (tsx) and `dist/` (built), whatever the caller's working directory.
 */
export const MIGRATIONS_FOLDER = fileURLToPath(
  new URL('../drizzle', import.meta.url),
);

export function createDatabase(databaseUrl: string) {
  const sqlite = new Database(databaseUrl);
  sqlite.pragma('foreign_keys = ON');
  sqlite.pragma('journal_mode = WAL');

  return drizzle({ client: sqlite, schema });
}

/** Applies every pending migration in `MIGRATIONS_FOLDER`. */
export function runMigrations(db: DatabaseClient) {
  migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
}

export { schema };
