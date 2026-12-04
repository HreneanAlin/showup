import { closeDatabase, createDatabase, runMigrations } from './index.js';

// Migrations need a direct connection; Neon's pooled URL (PgBouncer) can break DDL and
// advisory locks. `neon env pull` writes the direct one as DATABASE_URL_UNPOOLED.
const databaseUrl =
  process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    'DATABASE_URL_UNPOOLED or DATABASE_URL is required to run database migrations.',
  );
}

const db = createDatabase(databaseUrl);
try {
  await runMigrations(db);
} finally {
  await closeDatabase(db);
}
