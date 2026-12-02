import { compare, hash } from 'bcrypt';
import { createHash } from 'crypto';
import { and, eq, gt } from 'drizzle-orm';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { DatabaseClient } from '@repo/database';
import { adminSessions } from '@repo/database/schema';

import { sendApiError } from '../errors.js';

export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export async function hashPassword(password: string) {
  return hash(password, 10);
}

export async function verifyPassword(password: string, passwordHash: string) {
  return compare(password, passwordHash);
}

export function readBearerToken(request: FastifyRequest): string | null {
  const auth = request.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  return auth.slice(7);
}

/**
 * Returns a guard that resolves to `true` for a valid, unexpired admin session.
 * On failure it has already sent a 401 reply, so the route must return immediately.
 */
export function createRequireAdmin(db: DatabaseClient) {
  return async function requireAdmin(
    request: FastifyRequest,
    reply: FastifyReply,
  ) {
    const token = readBearerToken(request);
    if (!token) {
      return sendApiError(
        reply,
        401,
        'UNAUTHORIZED',
        'Authentication required.',
      );
    }
    const now = new Date();
    const session = await db
      .select()
      .from(adminSessions)
      .where(
        and(
          eq(adminSessions.tokenHash, hashToken(token)),
          gt(adminSessions.expiresAt, now),
        ),
      )
      .limit(1);

    if (session.length === 0) {
      return sendApiError(
        reply,
        401,
        'UNAUTHORIZED',
        'Invalid or expired session.',
      );
    }
    return true;
  };
}
