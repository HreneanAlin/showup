import { closeDatabase, createDatabase, runMigrations } from './index.js';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is required to run database migrations.');
}

const db = createDatabase(databaseUrl);
try {
  await runMigrations(db);
} finally {
  await closeDatabase(db);
}
