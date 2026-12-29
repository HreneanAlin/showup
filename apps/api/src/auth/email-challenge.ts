import { createHash, randomInt, randomUUID } from 'crypto';
import { and, count, eq, gt, isNull, lt, lte, sql } from 'drizzle-orm';

import {
  VERIFICATION_CODE_LENGTH,
  type VerificationMethod,
} from '@repo/contracts/members';
import type { DatabaseClient } from '@repo/database';
import { emailChallenges } from '@repo/database/schema';

import { createSessionToken, hashToken } from './session.js';

export const CHALLENGE_TTL_MS = 10 * 60 * 1000;
export const MAX_CODE_ATTEMPTS = 5;
/** How many challenges one email address may request per window. */
export const MAX_CHALLENGES_PER_WINDOW = 5;
/** Longer than the challenge lifetime, so purging by age never drops a usable challenge. */
export const CHALLENGE_WINDOW_MS = 15 * 60 * 1000;

export type EmailChallenge = typeof emailChallenges.$inferSelect;
export type Transaction = Parameters<
  Parameters<DatabaseClient['transaction']>[0]
>[0];

/** Salted with the challenge id so equal codes don't share a hash. */
function hashCode(challengeId: string, code: string) {
  return createHash('sha256').update(`${challengeId}:${code}`).digest('hex');
}

/** Removes challenges older than the rate-limit window, and the pending details they hold. */
export async function deleteOldChallenges(db: DatabaseClient) {
  await db
    .delete(emailChallenges)
    .where(
      lte(
        emailChallenges.createdAt,
        new Date(Date.now() - CHALLENGE_WINDOW_MS),
      ),
    );
}

/**
 * Records a challenge and returns the secret to deliver, or `null` when the email address has
 * used up its requests for now.
 */
export async function createChallenge(
  db: DatabaseClient,
  request: {
    email: string;
    method: VerificationMethod;
    /** The member to create on verification; omitted for a sign-in. */
    registration?: { displayName: string; communityId: string };
  },
) {
  await deleteOldChallenges(db);

  const { email, method, registration } = request;
  const id = randomUUID();
  const secret =
    method === 'code'
      ? String(randomInt(10 ** VERIFICATION_CODE_LENGTH)).padStart(
          VERIFICATION_CODE_LENGTH,
          '0',
        )
      : createSessionToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + CHALLENGE_TTL_MS);

  return db.transaction(async (tx) => {
    // Serialize requests for one address so simultaneous ones can't slip past the limit.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${email}))`);
    const [recent] = await tx
      .select({ total: count() })
      .from(emailChallenges)
      .where(
        and(
          eq(emailChallenges.email, email),
          gt(
            emailChallenges.createdAt,
            new Date(now.getTime() - CHALLENGE_WINDOW_MS),
          ),
        ),
      );
    if (recent.total >= MAX_CHALLENGES_PER_WINDOW) return null;

    await tx.insert(emailChallenges).values({
      id,
      email,
      purpose: registration ? 'register' : 'sign_in',
      method,
      secretHash: method === 'code' ? hashCode(id, secret) : hashToken(secret),
      displayName: registration?.displayName,
      communityId: registration?.communityId,
      expiresAt,
      createdAt: now,
    });
    return { id, secret, expiresAt };
  });
}

/**
 * Counts a guess against a code challenge and reports whether it was right. The guess is
 * committed before the comparison, so simultaneous guesses can't exceed the limit.
 */
export async function isCorrectCode(
  db: DatabaseClient,
  challengeId: string,
  code: string,
) {
  const [challenge] = await db
    .update(emailChallenges)
    .set({ attempts: sql`${emailChallenges.attempts} + 1` })
    .where(
      and(
        eq(emailChallenges.id, challengeId),
        eq(emailChallenges.method, 'code'),
        isNull(emailChallenges.consumedAt),
        gt(emailChallenges.expiresAt, new Date()),
        lt(emailChallenges.attempts, MAX_CODE_ATTEMPTS),
      ),
    )
    .returning({ secretHash: emailChallenges.secretHash });
  return challenge?.secretHash === hashCode(challengeId, code);
}

/**
 * Uses up a live challenge, identified by its id (after `isCorrectCode`) or by its magic-link
 * token. Returns `null` if it is unknown, expired or already used; only one caller can win.
 */
export async function consumeChallenge(
  tx: Transaction,
  by: { id: string } | { token: string },
): Promise<EmailChallenge | null> {
  const now = new Date();
  const [challenge] = await tx
    .update(emailChallenges)
    .set({ consumedAt: now })
    .where(
      and(
        'id' in by
          ? eq(emailChallenges.id, by.id)
          : and(
              eq(emailChallenges.method, 'link'),
              eq(emailChallenges.secretHash, hashToken(by.token)),
            ),
        isNull(emailChallenges.consumedAt),
        gt(emailChallenges.expiresAt, now),
      ),
    )
    .returning();
  return challenge ?? null;
}
