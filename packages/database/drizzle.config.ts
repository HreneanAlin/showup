import { defineConfig } from 'drizzle-kit';
import { existsSync } from 'node:fs';

// `neon env pull` / `neon deploy` write the Neon branch's connection strings to the repo
// root. Values already in the environment win (loadEnvFile never overrides them).
const neonEnvFile = '../../.env.local';
if (existsSync(neonEnvFile)) process.loadEnvFile(neonEnvFile);

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/schema.ts',
  out: './drizzle',
  dbCredentials: {
    // drizzle-kit runs DDL, so prefer Neon's direct (unpooled) connection.
    url:
      process.env.DATABASE_URL_UNPOOLED ??
      process.env.DATABASE_URL ??
      'postgres://postgres:postgres@localhost:5432/local_event_network',
  },
});
