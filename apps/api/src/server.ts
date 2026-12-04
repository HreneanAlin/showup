import { buildApp } from './app.js';
import { loadConfig } from './config.js';

const config = loadConfig();
const app = buildApp(config);
const port = config.PORT;
// Name the target database (host only, never credentials): with a Neon .env.local present,
// `pnpm dev` uses the checked-out Neon branch rather than local Docker.
app.log.info(
  { databaseHost: new URL(config.DATABASE_URL).host },
  'Using database',
);

try {
  await app.listen({ port, host: '0.0.0.0' });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
