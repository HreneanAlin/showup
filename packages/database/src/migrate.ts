import { fileURLToPath } from 'node:url';

import { closeDatabase, createDatabase, runMigrations } from './index.js';
import {
  databaseHost,
  loadMigrationTarget,
  remoteMigrationRefusal,
} from './migration-database-url.js';

const target = loadMigrationTarget(
  fileURLToPath(new URL('..', import.meta.url)),
);

if (!target) {
  throw new Error(
    'DATABASE_URL (or DATABASE_URL_UNPOOLED) is required to run database migrations.',
  );
}

const refusal = remoteMigrationRefusal(target);
if (refusal) {
  console.error(refusal);
  process.exit(1);
}

console.log(`Applying migrations to ${databaseHost(target.url)}`);
const db = createDatabase(target.url);
try {
  await runMigrations(db);
} finally {
  await closeDatabase(db);
}
