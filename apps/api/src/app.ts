import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import { randomUUID } from 'crypto';
import { eq } from 'drizzle-orm';
import Fastify from 'fastify';

import {
  createDatabase,
  runMigrations,
  type DatabaseClient,
} from '@repo/database';
import { administrators } from '@repo/database/schema';

import { deleteExpiredSessions, hashPassword } from './auth/session.js';
import { loadConfig, type ApiConfig } from './config.js';
import { adminAuthRoutes } from './routes/admin-auth.js';
import { communityRoutes } from './routes/communities.js';
import { healthRoutes } from './routes/health.js';

/**
 * @param db Injected by tests that need to seed or inspect the database; defaults to a
 *   client for `config.DATABASE_URL`.
 */
export function buildApp(
  config: ApiConfig = loadConfig(),
  db: DatabaseClient = createDatabase(config.DATABASE_URL),
) {
  const app = Fastify({ logger: true });

  app.register(cors, {
    origin: config.CORS_ORIGIN ?? 'http://localhost:3000',
    credentials: true,
  });
  app.register(cookie);
  // Filled in by the requireAdmin preHandler (see auth/session.ts).
  app.decorateRequest('admin', null);

  // Apply migrations and bootstrap the initial administrator from validated server configuration.
  app.addHook('onReady', async () => {
    runMigrations(db);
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

  // One plugin per OpenSpec capability. Add new capabilities as `routes/<capability>.ts`.
  app.register(healthRoutes);
  app.register(adminAuthRoutes, {
    db,
    secureCookies: config.NODE_ENV === 'production',
  });
  app.register(communityRoutes, { db });

  return app;
}
