import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import { randomUUID } from 'crypto';
import { eq } from 'drizzle-orm';
import Fastify from 'fastify';
import {
  serializerCompiler,
  validatorCompiler,
} from 'fastify-type-provider-zod';

import {
  closeDatabase,
  createDatabase,
  pendingMigrationCount,
  type DatabaseClient,
} from '@repo/database';
import { administrators } from '@repo/database/schema';

import { deleteExpiredSessions, hashPassword } from './auth/session.js';
import { loadConfig, type ApiConfig } from './config.js';
import { registerErrorHandling } from './errors.js';
import { adminAuthRoutes } from './routes/admin-auth.js';
import { communityRoutes } from './routes/communities.js';
import { healthRoutes } from './routes/health.js';

/**
 * @param injectedDb Injected by tests (an in-memory PGlite database) that need to seed or
 *   inspect it; the caller then owns closing it. Defaults to a pool for `config.DATABASE_URL`,
 *   which the app closes when it closes.
 */
export function buildApp(
  config: ApiConfig = loadConfig(),
  injectedDb?: DatabaseClient,
) {
  const db = injectedDb ?? createDatabase(config.DATABASE_URL);
  const app = Fastify({ logger: true });
  // Routes declare @repo/contracts Zod schemas: requests are validated (and normalized) by
  // them, and success responses are encoded through them, so unlisted fields never leave.
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  registerErrorHandling(app);

  app.register(cors, {
    origin: config.CORS_ORIGIN ?? 'http://localhost:3000',
    credentials: true,
  });
  app.register(cookie);
  // Filled in by the requireAdmin preHandler (see auth/session.ts).
  app.decorateRequest('admin', null);

  // Check the schema is current, then bootstrap the initial administrator from validated server
  // configuration. The API never migrates: `pnpm db:migrate` does, locally and from the
  // `migrate-production` workflow in production (docs/adr/0003).
  app.addHook('onReady', async () => {
    const pending = await pendingMigrationCount(db);
    if (pending > 0) {
      throw new Error(
        `Database is missing ${pending} migration(s). Apply them with pnpm db:migrate before starting the API.`,
      );
    }
    await deleteExpiredSessions(db);

    if (config.ADMIN_EMAIL && config.ADMIN_PASSWORD) {
      const existing = await db
        .select()
        .from(administrators)
        .where(eq(administrators.email, config.ADMIN_EMAIL))
        .limit(1);
      if (existing.length === 0) {
        await db.insert(administrators).values({
          id: randomUUID(),
          email: config.ADMIN_EMAIL,
          passwordHash: await hashPassword(config.ADMIN_PASSWORD),
          createdAt: new Date(),
        });
        app.log.info('Bootstrapped initial administrator from configuration.');
      }
    }
  });

  if (!injectedDb) {
    app.addHook('onClose', async () => {
      await closeDatabase(db);
    });
  }

  // One plugin per OpenSpec capability. Add new capabilities as `routes/<capability>.ts`.
  app.register(healthRoutes);
  app.register(adminAuthRoutes, {
    db,
    secureCookies: config.NODE_ENV === 'production',
  });
  app.register(communityRoutes, { db });

  return app;
}
