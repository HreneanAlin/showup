import { defineConfig } from 'drizzle-kit';
import { existsSync } from 'node:fs';

// Same precedence as src/migrate.ts: a DATABASE_URL set in the shell always wins. Otherwise
// read the root .env.local that the Neon CLI writes and prefer its direct (unpooled) URL,
// since drizzle-kit runs DDL. loadEnvFile never overrides values already in the environment.
const explicitUrl = process.env.DATABASE_URL;
const neonEnvFile = '../../.env.local';
if (existsSync(neonEnvFile)) process.loadEnvFile(neonEnvFile);

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/schema.ts',
  out: './drizzle',
  dbCredentials: {
    url:
      explicitUrl ??
      process.env.DATABASE_URL_UNPOOLED ??
      process.env.DATABASE_URL ??
      'postgres://postgres:postgres@localhost:5432/local_event_network',
  },
});
