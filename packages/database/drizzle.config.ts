import { defineConfig } from 'drizzle-kit';
import { fileURLToPath } from 'node:url';

import { loadMigrationTarget } from './src/migration-database-url.js';

// Same precedence as `pnpm db:migrate`, resolved from this file rather than the cwd.
const packageDir = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/schema.ts',
  out: './drizzle',
  dbCredentials: {
    url:
      loadMigrationTarget(packageDir)?.url ??
      'postgres://postgres:postgres@localhost:5432/local_event_network',
  },
});
