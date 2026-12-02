import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';

import * as schema from './schema.js';

export type DatabaseClient = ReturnType<typeof createDatabase>;

export function createDatabase(databaseUrl: string) {
  const sqlite = new Database(databaseUrl);
  sqlite.pragma('foreign_keys = ON');
  sqlite.pragma('journal_mode = WAL');

  return drizzle({ client: sqlite, schema });
}

export { schema };
