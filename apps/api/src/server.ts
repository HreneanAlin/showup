import { buildApp } from './app.js';
import { loadConfig } from './config.js';

const config = loadConfig();
const app = buildApp(config);
const port = config.PORT;
// Name the target database (host only, never credentials): with a Neon .env.local present,
// `pnpm dev` uses the checked-out Neon branch rather than local Docker.
// URL.canParse first: a malformed URL's TypeError would carry the raw value, password included.
const databaseHost = URL.canParse(config.DATABASE_URL)
  ? new URL(config.DATABASE_URL).host
  : 'unparseable DATABASE_URL';
app.log.info({ databaseHost }, 'Using database');

try {
  await app.listen({ port, host: '0.0.0.0' });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
