import { randomUUID } from 'crypto';
import { eq } from 'drizzle-orm';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';

import type { DatabaseClient } from '@repo/database';
import { communities } from '@repo/database/schema';

import { createRequireAdmin } from '../auth/session.js';
import { sendApiError } from '../errors.js';

function isValidTimeZone(timeZone: string) {
  try {
    Intl.DateTimeFormat(undefined, { timeZone });
    return true;
  } catch {
    return false;
  }
}

export const communityRoutes: FastifyPluginAsync<{
  db: DatabaseClient;
}> = async (app, { db }) => {
  const requireAdmin = createRequireAdmin(db);

  app.get(
    '/api/v1/admin/communities',
    { preHandler: requireAdmin },
    async () => {
      const all = await db.select().from(communities);
      return { communities: all };
    },
  );

  app.post(
    '/api/v1/admin/communities',
    { preHandler: requireAdmin },
    async (request, reply) => {
      const body = z
        .object({
          name: z.string().trim().min(1).max(100),
          timeZone: z.string(),
        })
        .safeParse(request.body);

      if (!body.success) {
        return sendApiError(
          reply,
          400,
          'VALIDATION_ERROR',
          'Invalid community request.',
        );
      }

      if (!isValidTimeZone(body.data.timeZone)) {
        return sendApiError(
          reply,
          400,
          'VALIDATION_ERROR',
          'Invalid time zone.',
        );
      }

      const now = new Date();
      try {
        const [created] = await db
          .insert(communities)
          .values({
            id: randomUUID(),
            name: body.data.name,
            timeZone: body.data.timeZone,
            createdAt: now,
            updatedAt: now,
          })
          .returning();
        return reply.status(201).send({ community: created });
      } catch (error) {
        const err = error as { code?: string };
        if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
          return sendApiError(
            reply,
            409,
            'CONFLICT',
            'A community with this name already exists.',
          );
        }
        throw error;
      }
    },
  );

  app.put(
    '/api/v1/admin/communities/:id',
    { preHandler: requireAdmin },
    async (request, reply) => {
      const params = z
        .object({ id: z.string().min(1) })
        .safeParse(request.params);
      const body = z
        .object({
          name: z.string().trim().min(1).max(100).optional(),
          timeZone: z.string().optional(),
        })
        .safeParse(request.body);

      if (!params.success || !body.success) {
        return sendApiError(
          reply,
          400,
          'VALIDATION_ERROR',
          'Invalid update request.',
        );
      }

      if (body.data.timeZone && !isValidTimeZone(body.data.timeZone)) {
        return sendApiError(
          reply,
          400,
          'VALIDATION_ERROR',
          'Invalid time zone.',
        );
      }

      const now = new Date();
      const existing = await db
        .select()
        .from(communities)
        .where(eq(communities.id, params.data.id))
        .limit(1);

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
    },
  );
};
