import { migrate } from 'drizzle-orm/better-sqlite3/migrator';

import { createDatabase } from './index.js';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is required to run database migrations.');
}

migrate(createDatabase(databaseUrl), { migrationsFolder: './drizzle' });
