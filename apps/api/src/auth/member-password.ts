import { Algorithm, hash, verify } from '@node-rs/argon2';
import { randomUUID } from 'crypto';
import { and, count, eq, gt, lte, sql } from 'drizzle-orm';

import type { DatabaseClient } from '@repo/database';
import { passwordAttempts } from '@repo/database/schema';

export const MAX_PASSWORD_ATTEMPTS = 10;
export const PASSWORD_ATTEMPT_WINDOW_MS = 15 * 60 * 1000;

/** The OWASP minimum for Argon2id. Stored hashes carry their own settings. */
const ARGON2_OPTIONS = {
  algorithm: Algorithm.Argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
};

/** The same password can arrive as different code points from different keyboards. */
function normalize(password: string) {
  return password.normalize('NFKC');
}

export function hashMemberPassword(password: string) {
  return hash(normalize(password), ARGON2_OPTIONS);
}

/** Compared against when there is no real hash, so that takes as long as a wrong password. */
const placeholderHash = hashMemberPassword(randomUUID());

export async function verifyMemberPassword(
  password: string,
  passwordHash: string | null | undefined,
) {
  const matches = await verify(
    passwordHash ?? (await placeholderHash),
    normalize(password),
  );
  return matches && passwordHash != null;
}

/** Removes attempts that no longer count towards the limit. */
export async function deleteOldPasswordAttempts(db: DatabaseClient) {
  await db
    .delete(passwordAttempts)
    .where(
      lte(
        passwordAttempts.createdAt,
        new Date(Date.now() - PASSWORD_ATTEMPT_WINDOW_MS),
      ),
    );
}

/**
 * Counts an attempt for this email before the password is compared, so simultaneous guesses
 * can't exceed the limit. Returns `false` when the attempts are used up.
 */
export async function claimPasswordAttempt(db: DatabaseClient, email: string) {
  await deleteOldPasswordAttempts(db);
  const now = new Date();
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${`password:${email}`}))`,
    );
    const [recent] = await tx
      .select({ total: count() })
      .from(passwordAttempts)
      .where(
        and(
          eq(passwordAttempts.email, email),
          gt(
            passwordAttempts.createdAt,
            new Date(now.getTime() - PASSWORD_ATTEMPT_WINDOW_MS),
          ),
        ),
      );
    if (recent.total >= MAX_PASSWORD_ATTEMPTS) return false;
    await tx
      .insert(passwordAttempts)
      .values({ id: randomUUID(), email, createdAt: now });
    return true;
  });
}

/** Forgets an email's attempts, after a successful sign-in. */
export async function clearPasswordAttempts(
  db: Pick<DatabaseClient, 'delete'>,
  email: string,
) {
  await db.delete(passwordAttempts).where(eq(passwordAttempts.email, email));
}
