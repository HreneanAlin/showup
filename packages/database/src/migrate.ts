import { fileURLToPath } from 'node:url';

import { closeDatabase, createDatabase, runMigrations } from './index.js';
import {
  databaseHost,
  loadMigrationDatabaseUrl,
} from './migration-database-url.js';

const databaseUrl = loadMigrationDatabaseUrl(
  fileURLToPath(new URL('..', import.meta.url)),
);

if (!databaseUrl) {
  throw new Error(
    'DATABASE_URL (or DATABASE_URL_UNPOOLED) is required to run database migrations.',
  );
}

console.log(`Applying migrations to ${databaseHost(databaseUrl)}`);
const db = createDatabase(databaseUrl);
try {
  await runMigrations(db);
} finally {
  await closeDatabase(db);
}
