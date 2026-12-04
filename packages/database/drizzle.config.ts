import { defineConfig } from 'drizzle-kit';

import { loadMigrationDatabaseUrl } from './src/migration-database-url.js';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/schema.ts',
  out: './drizzle',
  dbCredentials: {
    // Same precedence as `pnpm db:migrate`; drizzle-kit runs from this package's directory.
    url:
      loadMigrationDatabaseUrl(process.cwd()) ??
      'postgres://postgres:postgres@localhost:5432/local_event_network',
  },
});
