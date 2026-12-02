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

/** The display form we store: Unicode NFC, trimmed, inner whitespace collapsed to one space. */
export function normalizeCommunityName(name: string) {
  return name.normalize('NFC').trim().replace(/\s+/g, ' ');
}

/** The key names are unique by: case-insensitive, including non-ASCII letters. */
function communityNameKey(name: string) {
  return normalizeCommunityName(name).toLowerCase();
}

const communityName = z
  .string()
  .transform(normalizeCommunityName)
  .pipe(z.string().min(1).max(100));

export function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const { code, cause } = error as { code?: unknown; cause?: unknown };
  return code === 'SQLITE_CONSTRAINT_UNIQUE' || isUniqueViolation(cause);
}

export const communityRoutes: FastifyPluginAsync<{
  db: DatabaseClient;
}> = async (app, { db }) => {
  const requireAdmin = createRequireAdmin(db);

  /**
   * Whether another community already uses this name, ignoring case. Compared in JS because
   * SQLite's lower() only folds ASCII; the `communities_name_lower_unique` index is a backstop.
   */
  async function nameIsTaken(name: string, exceptId?: string) {
    const key = communityNameKey(name);
    const rows = await db
      .select({ id: communities.id, name: communities.name })
      .from(communities);
    return rows.some(
      (row) => row.id !== exceptId && communityNameKey(row.name) === key,
    );
  }

  function sendNameConflict(reply: Parameters<typeof sendApiError>[0]) {
    return sendApiError(
      reply,
      409,
      'CONFLICT',
      'A community with this name already exists.',
    );
  }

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
        .object({ name: communityName, timeZone: z.string() })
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

      if (await nameIsTaken(body.data.name)) return sendNameConflict(reply);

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
        if (isUniqueViolation(error)) return sendNameConflict(reply);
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
          name: communityName.optional(),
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

      const existing = await db
        .select()
        .from(communities)
        .where(eq(communities.id, params.data.id))
        .limit(1);

      if (existing.length === 0) {
        return sendApiError(reply, 404, 'NOT_FOUND', 'Community not found.');
      }

      if (
        body.data.name &&
        (await nameIsTaken(body.data.name, params.data.id))
      ) {
        return sendNameConflict(reply);
      }

      try {
        await db
          .update(communities)
          .set({
            ...(body.data.name ? { name: body.data.name } : {}),
            ...(body.data.timeZone ? { timeZone: body.data.timeZone } : {}),
            updatedAt: new Date(),
          })
          .where(eq(communities.id, params.data.id));
      } catch (error) {
        if (isUniqueViolation(error)) return sendNameConflict(reply);
        throw error;
      }

      return { ok: true };
    },
  );
};
