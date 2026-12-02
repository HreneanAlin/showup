import cors from '@fastify/cors';
import Fastify, { type FastifyRequest, type FastifyReply } from 'fastify';
import { z } from 'zod';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { hash, compare } from 'bcrypt';
import { createHash, randomUUID } from 'crypto';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { eq, and, gt } from 'drizzle-orm';

import { loadConfig, type ApiConfig } from './config.js';
import { sendApiError } from './errors.js';
import { createDatabase } from '@repo/database';
import { administrators, adminSessions, communities } from '@repo/database/schema';

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const __dirname = dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_FOLDER = resolve(__dirname, '../../../packages/database/drizzle');

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

async function hashPassword(password: string) {
  return hash(password, 10);
}

async function verifyPassword(password: string, passwordHash: string) {
  return compare(password, passwordHash);
}

export function buildApp(config: ApiConfig = loadConfig()) {
  const app = Fastify({ logger: true });
  const db = createDatabase(config.DATABASE_URL);

  app.register(cors, {
    origin: config.CORS_ORIGIN ?? 'http://localhost:3000',
    credentials: true,
  });

  // Bootstrap initial administrator from validated server configuration.
  app.addHook('onReady', async () => {
    migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });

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

  // --- Health ---
  app.get('/health', async () => ({ status: 'ok' }));

  // --- Greeting ---
  app.get('/api/v1/greeting', async (request, reply) => {
    const query = z.object({ name: z.string().trim().min(1).max(100).optional() }).safeParse(request.query);

    if (!query.success) {
      return sendApiError(reply, 400, 'VALIDATION_ERROR', 'The greeting query is invalid.');
    }

    return { message: query.data.name ? `Hello, ${query.data.name}.` : 'Hello from Fastify.' };
  });

  // --- Admin authentication ---

  app.post('/api/v1/admin/login', async (request, reply) => {
    const body = z.object({
      email: z.string().email(),
      password: z.string().min(1),
    }).safeParse(request.body);

    if (!body.success) {
      return sendApiError(reply, 400, 'VALIDATION_ERROR', 'Invalid login request.');
    }

    const admin = await db
      .select()
      .from(administrators)
      .where(eq(administrators.email, body.data.email))
      .limit(1);

    if (admin.length === 0 || !(await verifyPassword(body.data.password, admin[0].passwordHash))) {
      return sendApiError(reply, 401, 'UNAUTHORIZED', 'Invalid email or password.');
    }

    const token = randomUUID();
    const now = new Date();
    await db.insert(adminSessions).values({
      id: randomUUID(),
      administratorId: admin[0].id,
      tokenHash: hashToken(token),
      expiresAt: new Date(now.getTime() + SESSION_TTL_MS),
      createdAt: now,
    });

    return reply.send({ token, expiresAt: new Date(now.getTime() + SESSION_TTL_MS) });
  });

  app.post('/api/v1/admin/logout', async (request, reply) => {
    const auth = request.headers.authorization;
    if (auth && auth.startsWith('Bearer ')) {
      const token = auth.slice(7);
      await db.delete(adminSessions).where(eq(adminSessions.tokenHash, hashToken(token)));
    }
    return reply.send({ ok: true });
  });

  // --- Admin session middleware ---

  async function requireAdmin(request: FastifyRequest, reply: FastifyReply) {
    const auth = request.headers.authorization;
    if (!auth || !auth.startsWith('Bearer ')) {
      return sendApiError(reply, 401, 'UNAUTHORIZED', 'Authentication required.');
    }
    const token = auth.slice(7);
    const now = new Date();
    const session = await db
      .select()
      .from(adminSessions)
      .where(and(eq(adminSessions.tokenHash, hashToken(token)), gt(adminSessions.expiresAt, now)))
      .limit(1);

    if (session.length === 0) {
      return sendApiError(reply, 401, 'UNAUTHORIZED', 'Invalid or expired session.');
    }
    return true;
  }

  // --- Community management (administrator only) ---

  app.get('/api/v1/admin/communities', async (request, reply) => {
    if (await requireAdmin(request, reply) !== true) return;
    const all = await db.select().from(communities);
    return { communities: all };
  });

  app.post('/api/v1/admin/communities', async (request, reply) => {
    if (await requireAdmin(request, reply) !== true) return;
    const body = z.object({
      name: z.string().trim().min(1).max(100),
      timeZone: z.string(),
    }).safeParse(request.body);

    if (!body.success) {
      return sendApiError(reply, 400, 'VALIDATION_ERROR', 'Invalid community request.');
    }

    try {
      Intl.DateTimeFormat(undefined, { timeZone: body.data.timeZone });
    } catch {
      return sendApiError(reply, 400, 'VALIDATION_ERROR', 'Invalid time zone.');
    }

    const now = new Date();
    try {
      const [created] = await db.insert(communities).values({
        id: randomUUID(),
        name: body.data.name,
        timeZone: body.data.timeZone,
        createdAt: now,
        updatedAt: now,
      }).returning();
      return reply.status(201).send({ community: created });
    } catch (error) {
      const err = error as { code?: string };
      if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return sendApiError(reply, 409, 'CONFLICT', 'A community with this name already exists.');
      }
      throw error;
    }
  });

  app.put('/api/v1/admin/communities/:id', async (request, reply) => {
    if (await requireAdmin(request, reply) !== true) return;
    const params = z.object({ id: z.string().min(1) }).safeParse(request.params);
    const body = z.object({
      name: z.string().trim().min(1).max(100).optional(),
      timeZone: z.string().optional(),
    }).safeParse(request.body);

    if (!params.success || !body.success) {
      return sendApiError(reply, 400, 'VALIDATION_ERROR', 'Invalid update request.');
    }

    if (body.data.timeZone) {
      try {
        Intl.DateTimeFormat(undefined, { timeZone: body.data.timeZone });
      } catch {
        return sendApiError(reply, 400, 'VALIDATION_ERROR', 'Invalid time zone.');
      }
    }

    const now = new Date();
    const existing = await db.select().from(communities).where(eq(communities.id, params.data.id)).limit(1);

    if (existing.length === 0) {
      return sendApiError(reply, 404, 'NOT_FOUND', 'Community not found.');
    }

    await db
      .update(communities)
      .set({
        ...(body.data.name ? { name: body.data.name } : {}),
        ...(body.data.timeZone ? { timeZone: body.data.timeZone } : {}),
        updatedAt: now,
      })
      .where(eq(communities.id, params.data.id));

    return { ok: true };
  });

  return app;
}
