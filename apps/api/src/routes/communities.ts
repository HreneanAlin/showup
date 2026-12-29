import { randomUUID } from 'crypto';
import { eq } from 'drizzle-orm';
import type { FastifyReply } from 'fastify';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';

import {
  communityNameKey,
  communityParamsSchema,
  COMMUNITIES_PATH,
  createCommunityRequestSchema,
  createCommunityResponseSchema,
  listCommunitiesResponseSchema,
  listSupportedCommunitiesResponseSchema,
  SUPPORTED_COMMUNITIES_PATH,
  updateCommunityRequestSchema,
  updateCommunityResponseSchema,
} from '@repo/contracts/communities';
import type { DatabaseClient } from '@repo/database';
import { communities } from '@repo/database/schema';

import { createRequireAdmin } from '../auth/session.js';
import { sendApiError } from '../errors.js';

/** Postgres SQLSTATE for a unique constraint violation, reported by both `pg` and PGlite. */
const UNIQUE_VIOLATION = '23505';

export function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const { code, cause } = error as { code?: unknown; cause?: unknown };
  return code === UNIQUE_VIOLATION || isUniqueViolation(cause);
}

function sendNameConflict(reply: FastifyReply) {
  return sendApiError(
    reply,
    409,
    'CONFLICT',
    'A community with this name already exists.',
  );
}

export const communityRoutes: FastifyPluginAsyncZod<{
  db: DatabaseClient;
}> = async (app, { db }) => {
  const requireAdmin = createRequireAdmin(db);

  /**
   * Whether another community already uses this name, ignoring case. Compared in JS with the
   * contract's `communityNameKey` so the rule doesn't depend on the database's collation;
   * the `communities_name_lower_unique` index is a backstop.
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

  // Public: a registrant chooses a home community before having a session. The response
  // schema drops everything but the id, name and time zone.
  app.get(
    SUPPORTED_COMMUNITIES_PATH,
    { schema: { response: { 200: listSupportedCommunitiesResponseSchema } } },
    async () => ({
      communities: await db
        .select()
        .from(communities)
        .orderBy(communities.name),
    }),
  );

  app.get(
    COMMUNITIES_PATH,
    {
      preHandler: requireAdmin,
      schema: { response: { 200: listCommunitiesResponseSchema } },
    },
    async () => ({ communities: await db.select().from(communities) }),
  );

  app.post(
    COMMUNITIES_PATH,
    {
      preHandler: requireAdmin,
      schema: {
        body: createCommunityRequestSchema,
        response: { 201: createCommunityResponseSchema },
      },
      config: { invalidRequestMessage: 'Invalid community request.' },
    },
    async (request, reply) => {
      // Already normalized by communityNameSchema and checked by timeZoneSchema.
      const { name, timeZone } = request.body;
      if (await nameIsTaken(name)) return sendNameConflict(reply);

      const now = new Date();
      try {
        const [created] = await db
          .insert(communities)
          .values({
            id: randomUUID(),
            name,
            timeZone,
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
    `${COMMUNITIES_PATH}/:id`,
    {
      preHandler: requireAdmin,
      schema: {
        params: communityParamsSchema,
        body: updateCommunityRequestSchema,
        response: { 200: updateCommunityResponseSchema },
      },
      config: { invalidRequestMessage: 'Invalid update request.' },
    },
    async (request, reply) => {
      const { id } = request.params;
      const { name, timeZone } = request.body;

      const existing = await db
        .select({ id: communities.id })
        .from(communities)
        .where(eq(communities.id, id))
        .limit(1);

      if (existing.length === 0) {
        return sendApiError(reply, 404, 'NOT_FOUND', 'Community not found.');
      }

      if (name && (await nameIsTaken(name, id))) {
        return sendNameConflict(reply);
      }

      try {
        await db
          .update(communities)
          .set({
            ...(name ? { name } : {}),
            ...(timeZone ? { timeZone } : {}),
            updatedAt: new Date(),
          })
          .where(eq(communities.id, id));
      } catch (error) {
        if (isUniqueViolation(error)) return sendNameConflict(reply);
        throw error;
      }

      return { ok: true as const };
    },
  );
};
