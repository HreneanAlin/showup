import { randomUUID } from 'crypto';
import { and, eq, gt, isNull, lte } from 'drizzle-orm';
import type { FastifyReply, FastifyRequest } from 'fastify';

import { MEMBER_SESSION_COOKIE } from '@repo/contracts/members';
import type { DatabaseClient } from '@repo/database';
import { members, memberSessions } from '@repo/database/schema';

import { sendApiError } from '../errors.js';
import type { Transaction } from './email-challenge.js';
import { createSessionToken, hashToken, SESSION_TTL_MS } from './session.js';

export interface AuthenticatedMember {
  id: string;
  homeCommunityId: string;
}

declare module 'fastify' {
  interface FastifyRequest {
    /** Set by the `requireMember` preHandler; `null` on routes that don't use it. */
    member: AuthenticatedMember | null;
  }
}

/** Removes member sessions past their expiry; they can never authenticate again. */
export async function deleteExpiredMemberSessions(db: DatabaseClient) {
  await db
    .delete(memberSessions)
    .where(lte(memberSessions.expiresAt, new Date()));
}

/** Starts a session and returns the opaque token to put in the member's cookie. */
export async function createMemberSession(tx: Transaction, memberId: string) {
  const token = createSessionToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
  await tx.insert(memberSessions).values({
    id: randomUUID(),
    memberId,
    tokenHash: hashToken(token),
    expiresAt,
    createdAt: now,
  });
  return { token, expiresAt };
}

export function readMemberSessionToken(request: FastifyRequest): string | null {
  return request.cookies[MEMBER_SESSION_COOKIE] || null;
}

/** The member `requireMember` attached. Throws (a 500) if the route forgot the preHandler. */
export function getMember(request: FastifyRequest): AuthenticatedMember {
  if (!request.member) {
    throw new Error(
      `getMember() on ${request.routeOptions.url} without requireMember`,
    );
  }
  return request.member;
}

/**
 * Returns a `preHandler` that loads the member for the request's session cookie into
 * `request.member`, or replies 401 when the cookie is missing, unknown or expired.
 */
export function createRequireMember(db: DatabaseClient) {
  return async function requireMember(
    request: FastifyRequest,
    reply: FastifyReply,
  ) {
    const token = readMemberSessionToken(request);
    if (!token) {
      return sendApiError(
        reply,
        401,
        'UNAUTHORIZED',
        'Authentication required.',
      );
    }

    const [row] = await db
      .select({ id: members.id, homeCommunityId: members.homeCommunityId })
      .from(memberSessions)
      .innerJoin(members, eq(memberSessions.memberId, members.id))
      .where(
        and(
          eq(memberSessions.tokenHash, hashToken(token)),
          gt(memberSessions.expiresAt, new Date()),
          isNull(members.anonymizedAt),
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

    request.member = row;
  };
}
