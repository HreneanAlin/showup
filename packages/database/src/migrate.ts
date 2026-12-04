import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { closeDatabase, createDatabase, runMigrations } from './index.js';

// A DATABASE_URL set in the shell is an explicit choice and always wins, so
// `DATABASE_URL=<local> pnpm db:migrate` never reaches Neon. Only otherwise do we read the env
// files: the root .env.local that `neon deploy` / `neon checkout` write (loaded first, so it
// beats this package's .env), then the direct DATABASE_URL_UNPOOLED, because migrations should
// not go through Neon's pooler.
const explicitUrl = process.env.DATABASE_URL;

for (const file of ['../../../.env.local', '../.env']) {
  const path = fileURLToPath(new URL(file, import.meta.url));
  if (existsSync(path)) process.loadEnvFile(path);
}

const databaseUrl =
  explicitUrl ?? process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    'DATABASE_URL (or DATABASE_URL_UNPOOLED in .env.local) is required to run database migrations.',
  );
}

const db = createDatabase(databaseUrl);
try {
  await runMigrations(db);
} finally {
  await closeDatabase(db);
}
