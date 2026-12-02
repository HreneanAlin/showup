import { randomUUID } from 'crypto';
import { eq } from 'drizzle-orm';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';

import {
  ADMIN_LOGIN_PATH,
  ADMIN_LOGOUT_PATH,
  ADMIN_ME_PATH,
  ADMIN_SESSION_COOKIE,
  adminLoginRequestSchema,
  adminLoginResponseSchema,
  adminLogoutResponseSchema,
  adminMeResponseSchema,
} from '@repo/contracts/admin-auth';
import type { DatabaseClient } from '@repo/database';
import { administrators, adminSessions } from '@repo/database/schema';

import {
  createRequireAdmin,
  createSessionToken,
  deleteExpiredSessions,
  getAdmin,
  hashToken,
  readSessionToken,
  SESSION_TTL_MS,
  verifyPassword,
} from '../auth/session.js';
import { sendApiError } from '../errors.js';

export const adminAuthRoutes: FastifyPluginAsyncZod<{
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

  app.post(
    ADMIN_LOGIN_PATH,
    {
      schema: {
        body: adminLoginRequestSchema,
        response: { 200: adminLoginResponseSchema },
      },
      config: { invalidRequestMessage: 'Invalid login request.' },
    },
    async (request, reply) => {
      const { email, password } = request.body;
      const admin = await db
        .select()
        .from(administrators)
        .where(eq(administrators.email, email))
        .limit(1);

      if (
        admin.length === 0 ||
        !(await verifyPassword(password, admin[0].passwordHash))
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

      // The token travels only in the httpOnly cookie; the response schema has no field for it.
      reply.setCookie(ADMIN_SESSION_COOKIE, token, {
        ...cookieOptions,
        expires: expiresAt,
      });
      return { ok: true as const, expiresAt };
    },
  );

  app.post(
    ADMIN_LOGOUT_PATH,
    { schema: { response: { 200: adminLogoutResponseSchema } } },
    async (request, reply) => {
      const token = readSessionToken(request);
      if (token) {
        await db
          .delete(adminSessions)
          .where(eq(adminSessions.tokenHash, hashToken(token)));
      }
      reply.clearCookie(ADMIN_SESSION_COOKIE, cookieOptions);
      return { ok: true as const };
    },
  );

  app.get(
    ADMIN_ME_PATH,
    {
      preHandler: requireAdmin,
      schema: { response: { 200: adminMeResponseSchema } },
    },
    async (request) => ({ admin: getAdmin(request) }),
  );
};
