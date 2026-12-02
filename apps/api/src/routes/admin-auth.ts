import { randomUUID } from 'crypto';
import { eq } from 'drizzle-orm';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';

import type { DatabaseClient } from '@repo/database';
import { administrators, adminSessions } from '@repo/database/schema';

import {
  createRequireAdmin,
  createSessionToken,
  deleteExpiredSessions,
  hashToken,
  readSessionToken,
  SESSION_COOKIE,
  SESSION_TTL_MS,
  verifyPassword,
} from '../auth/session.js';
import { sendApiError } from '../errors.js';

export const adminAuthRoutes: FastifyPluginAsync<{
  db: DatabaseClient;
  /** Mark the session cookie `Secure` (production, served over HTTPS). */
  secureCookies: boolean;
}> = async (app, { db, secureCookies }) => {
  const requireAdmin = createRequireAdmin(db);
  const cookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: secureCookies,
    path: '/',
  } as const;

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

    await deleteExpiredSessions(db);

    const token = createSessionToken();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
    await db.insert(adminSessions).values({
      id: randomUUID(),
      administratorId: admin[0].id,
      tokenHash: hashToken(token),
      expiresAt,
      createdAt: now,
    });

    // The token travels only in the httpOnly cookie, never in a response body.
    reply.setCookie(SESSION_COOKIE, token, {
      ...cookieOptions,
      expires: expiresAt,
    });
    return reply.send({ ok: true, expiresAt });
  });

  app.post('/api/v1/admin/logout', async (request, reply) => {
    const token = readSessionToken(request);
    if (token) {
      await db
        .delete(adminSessions)
        .where(eq(adminSessions.tokenHash, hashToken(token)));
    }
    reply.clearCookie(SESSION_COOKIE, cookieOptions);
    return reply.send({ ok: true });
  });

  app.get(
    '/api/v1/admin/me',
    { preHandler: requireAdmin },
    async (request) => ({ admin: request.admin }),
  );
};
