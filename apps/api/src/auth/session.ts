import { compare, hash } from 'bcrypt';
import { createHash, randomBytes } from 'crypto';
import { and, eq, gt, lte } from 'drizzle-orm';
import type { FastifyReply, FastifyRequest } from 'fastify';

import { ADMIN_SESSION_COOKIE } from '@repo/contracts/admin-auth';
import type { DatabaseClient } from '@repo/database';
import { administrators, adminSessions } from '@repo/database/schema';

import { sendApiError } from '../errors.js';

export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface AuthenticatedAdmin {
  id: string;
  email: string;
}

declare module 'fastify' {
  interface FastifyRequest {
    /** Set by the `requireAdmin` preHandler; `null` on routes that don't use it. */
    admin: AuthenticatedAdmin | null;
  }
}

/** An opaque, unguessable session id. Only its SHA-256 hash is stored. */
export function createSessionToken() {
  return randomBytes(32).toString('base64url');
}

export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export async function hashPassword(password: string) {
  return hash(password, 10);
}

export async function verifyPassword(password: string, passwordHash: string) {
  return compare(password, passwordHash);
}

/** Removes sessions past their expiry; they can never authenticate again. */
export async function deleteExpiredSessions(db: DatabaseClient) {
  await db
    .delete(adminSessions)
    .where(lte(adminSessions.expiresAt, new Date()));
}

export function readSessionToken(request: FastifyRequest): string | null {
  return request.cookies[ADMIN_SESSION_COOKIE] || null;
}

/**
 * The administrator `requireAdmin` attached to this request. Throws (a 500) if the route
 * forgot to install the `requireAdmin` preHandler, rather than serving it unauthenticated.
 */
export function getAdmin(request: FastifyRequest): AuthenticatedAdmin {
  if (!request.admin) {
    throw new Error(
      `getAdmin() on ${request.routeOptions.url} without requireAdmin`,
    );
  }
  return request.admin;
}

/**
 * Returns a `preHandler` that loads the administrator for the request's session cookie
 * into `request.admin`, or replies 401 when the cookie is missing, unknown or expired.
 */
export function createRequireAdmin(db: DatabaseClient) {
  return async function requireAdmin(
    request: FastifyRequest,
    reply: FastifyReply,
  ) {
    const token = readSessionToken(request);
    if (!token) {
      return sendApiError(
        reply,
        401,
        'UNAUTHORIZED',
        'Authentication required.',
      );
    }

    const [row] = await db
      .select({ id: administrators.id, email: administrators.email })
      .from(adminSessions)
      .innerJoin(
        administrators,
        eq(adminSessions.administratorId, administrators.id),
      )
      .where(
        and(
          eq(adminSessions.tokenHash, hashToken(token)),
          gt(adminSessions.expiresAt, new Date()),
        ),
      )
      .limit(1);

    if (!row) {
      return sendApiError(
        reply,
        401,
        'UNAUTHORIZED',
        'Invalid or expired session.',
      );
    }

    request.admin = row;
  };
}
