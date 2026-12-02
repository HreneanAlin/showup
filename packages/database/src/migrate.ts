import { createDatabase, runMigrations } from './index.js';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is required to run database migrations.');
}

runMigrations(createDatabase(databaseUrl));
