import { sql } from 'drizzle-orm';
import { readMigrationFiles } from 'drizzle-orm/migrator';
import { afterEach, describe, expect, it } from 'vitest';

import {
  closeDatabase,
  MIGRATIONS_FOLDER,
  pendingMigrationCount,
  runMigrations,
  type DatabaseClient,
} from './index.js';
import { openEmptyTestDatabase } from './testing.js';

const shipped = readMigrationFiles({
  migrationsFolder: MIGRATIONS_FOLDER,
}).length;

const databases: DatabaseClient[] = [];

afterEach(async () => {
  await Promise.all(databases.splice(0).map((db) => closeDatabase(db)));
});

function openEmptyDatabase(): DatabaseClient {
  const db = openEmptyTestDatabase();
  databases.push(db);
  return db;
}

describe('pendingMigrationCount', () => {
  it('counts every shipped migration on an empty database, without creating anything', async () => {
    const db = openEmptyDatabase();

    expect(shipped).toBeGreaterThan(0);
    expect(await pendingMigrationCount(db)).toBe(shipped);

    const schemas = await db.execute(
      sql`select 1 from information_schema.schemata where schema_name = 'drizzle'`,
    );
    expect((schemas as unknown as { rows: unknown[] }).rows).toHaveLength(0);
  });

  it('reports nothing pending once the database is migrated', async () => {
    const db = openEmptyDatabase();
    await runMigrations(db);

    expect(await pendingMigrationCount(db)).toBe(0);
  });
});
