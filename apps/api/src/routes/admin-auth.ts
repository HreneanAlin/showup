import { randomUUID } from 'crypto';
import { eq } from 'drizzle-orm';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';

import type { DatabaseClient } from '@repo/database';
import { administrators, adminSessions } from '@repo/database/schema';

import {
  hashToken,
  readBearerToken,
  SESSION_TTL_MS,
  verifyPassword,
} from '../auth/session.js';
import { sendApiError } from '../errors.js';

export const adminAuthRoutes: FastifyPluginAsync<{
  db: DatabaseClient;
}> = async (app, { db }) => {
  app.post('/api/v1/admin/login', async (request, reply) => {
    const body = z
      .object({
        email: z.string().email(),
        password: z.string().min(1),
      })
      .safeParse(request.body);

    if (!body.success) {
      return sendApiError(
        reply,
        400,
        'VALIDATION_ERROR',
        'Invalid login request.',
      );
    }

    const admin = await db
      .select()
      .from(administrators)
      .where(eq(administrators.email, body.data.email))
      .limit(1);

    if (
      admin.length === 0 ||
      !(await verifyPassword(body.data.password, admin[0].passwordHash))
    ) {
      return sendApiError(
        reply,
        401,
        'UNAUTHORIZED',
        'Invalid email or password.',
      );
    }

    const token = randomUUID();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
    await db.insert(adminSessions).values({
      id: randomUUID(),
      administratorId: admin[0].id,
      tokenHash: hashToken(token),
      expiresAt,
      createdAt: now,
    });

    return reply.send({ token, expiresAt });
  });

  app.post('/api/v1/admin/logout', async (request, reply) => {
    const token = readBearerToken(request);
    if (token) {
      await db
        .delete(adminSessions)
        .where(eq(adminSessions.tokenHash, hashToken(token)));
    }
    return reply.send({ ok: true });
  });
};
