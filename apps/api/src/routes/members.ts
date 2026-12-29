import { randomUUID } from 'crypto';
import { and, eq, isNull } from 'drizzle-orm';
import type { FastifyReply } from 'fastify';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';

import {
  ADULT_AGE,
  challengeResponseSchema,
  MAGIC_LINK_PAGE_PATH,
  MEMBER_ME_PATH,
  MEMBER_PASSWORD_SIGN_IN_PATH,
  MEMBER_REGISTER_PATH,
  MEMBER_SESSION_COOKIE,
  MEMBER_SIGN_IN_PATH,
  MEMBER_SIGN_OUT_PATH,
  MEMBER_VERIFY_CODE_PATH,
  MEMBER_VERIFY_LINK_PATH,
  memberOkResponseSchema,
  memberParamsSchema,
  memberProfileResponseSchema,
  MEMBERS_PATH,
  ownMemberResponseSchema,
  passwordSignInRequestSchema,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  registerRequestSchema,
  signInRequestSchema,
  updateMemberRequestSchema,
  verifyCodeRequestSchema,
  verifyLinkRequestSchema,
  type VerificationMethod,
} from '@repo/contracts/members';
import type { DatabaseClient } from '@repo/database';
import {
  communities,
  emailChallenges,
  memberCommunityHistory,
  members,
  memberSessions,
} from '@repo/database/schema';

import { isAdult } from '../auth/adult.js';
import {
  consumeChallenge,
  createChallenge,
  isCorrectCode,
  type EmailChallenge,
  type Transaction,
} from '../auth/email-challenge.js';
import type { Mailer } from '../auth/mailer.js';
import {
  claimPasswordAttempt,
  clearPasswordAttempts,
  hashMemberPassword,
  verifyMemberPassword,
} from '../auth/member-password.js';
import {
  createMemberSession,
  createRequireMember,
  deleteExpiredMemberSessions,
  getMember,
  readMemberSessionToken,
} from '../auth/member-session.js';
import { hashToken } from '../auth/session.js';
import { sendApiError } from '../errors.js';

/** Rolls verification back, so the member can retry the same code or link with a password. */
class PasswordRequiredError extends Error {}

/** Shown wherever history still refers to a member who deleted their account. */
export const ANONYMIZED_DISPLAY_NAME = 'Former member';

export const memberRoutes: FastifyPluginAsyncZod<{
  db: DatabaseClient;
  /** Delivers verification messages; `null` where there is no way to send email. */
  mailer: Mailer | null;
  /** Origin of the web client, which magic links open. */
  webOrigin: string;
  /** Mark the session cookie `Secure` (production, served over HTTPS). */
  secureCookies: boolean;
}> = async (app, { db, mailer, webOrigin, secureCookies }) => {
  const requireMember = createRequireMember(db);
  const cookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: secureCookies,
    path: '/',
  } as const;

  async function findCommunity(id: string) {
    const [community] = await db
      .select()
      .from(communities)
      .where(eq(communities.id, id))
      .limit(1);
    return community;
  }

  /** A member who still has an account, with their home community. */
  async function findMember(id: string) {
    const [row] = await db
      .select({ member: members, homeCommunity: communities })
      .from(members)
      .innerJoin(communities, eq(members.homeCommunityId, communities.id))
      .where(and(eq(members.id, id), isNull(members.anonymizedAt)))
      .limit(1);
    return row && { ...row.member, homeCommunity: row.homeCommunity };
  }

  async function findOwnMember(id: string) {
    const member = await findMember(id);
    // Only anonymized members have no email, and those can't have a session.
    if (!member?.email) throw new Error('Signed-in member has no account.');
    return { ...member, email: member.email };
  }

  function sendUnsupportedCommunity(reply: FastifyReply) {
    return sendApiError(
      reply,
      400,
      'VALIDATION_ERROR',
      'Choose a supported community.',
    );
  }

  /**
   * Creates and delivers a challenge. The reply is the same whether or not the email has an
   * account; only the message (or its absence) differs.
   */
  async function startVerification(
    reply: FastifyReply,
    request: {
      email: string;
      method: VerificationMethod;
      registration?: { displayName: string; communityId: string };
    },
  ) {
    if (!mailer) {
      return sendApiError(
        reply,
        503,
        'SERVICE_UNAVAILABLE',
        'Member sign-in is not available yet.',
      );
    }

    const { email, method } = request;
    const [existing] = await db
      .select({ id: members.id })
      .from(members)
      .where(eq(members.email, email))
      .limit(1);
    const registration = existing ? undefined : request.registration;

    const challenge = await createChallenge(db, {
      email,
      method,
      registration,
    });
    if (!challenge) {
      return sendApiError(
        reply,
        429,
        'RATE_LIMITED',
        'Too many requests for this email. Try again in 15 minutes.',
      );
    }

    if (existing || registration) {
      const action = registration
        ? 'finish joining showup'
        : 'sign in to showup';
      await mailer.send({
        to: email,
        subject: registration ? 'Confirm your email' : 'Sign in to showup',
        text:
          (method === 'code'
            ? `Your code to ${action} is ${challenge.secret}.`
            : `Open this link to ${action}:\n${webOrigin}${MAGIC_LINK_PAGE_PATH}#token=${challenge.secret}${registration ? '&join=1' : ''}`) +
          '\nIt works once and expires in 10 minutes. If you did not ask for it, ignore this message.',
      });
    }
    return reply
      .status(202)
      .send({ challengeId: challenge.id, expiresAt: challenge.expiresAt });
  }

  /** The member a verified challenge belongs to, created now if it was a registration. */
  async function resolveMember(
    tx: Transaction,
    challenge: EmailChallenge,
    password: string | undefined,
  ) {
    const { email, displayName, communityId } = challenge;
    const passwordHash = password && (await hashMemberPassword(password));
    if (challenge.purpose === 'register' && displayName && communityId) {
      if (!passwordHash) throw new PasswordRequiredError();
      const now = new Date();
      // The email may have been registered through another challenge since; then sign in.
      const [created] = await tx
        .insert(members)
        .values({
          id: randomUUID(),
          email,
          passwordHash,
          displayName,
          homeCommunityId: communityId,
          adultConfirmedAt: challenge.createdAt,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing({ target: members.email })
        .returning({ id: members.id });
      if (created) {
        await tx.insert(memberCommunityHistory).values({
          id: randomUUID(),
          memberId: created.id,
          communityId,
          joinedAt: now,
        });
        return created;
      }
    }
    const [member] = await tx
      .select({ id: members.id })
      .from(members)
      .where(eq(members.email, email))
      .limit(1);
    // Someone who joined before passwords existed gets one by registering again. The email is
    // verified by now, but an existing password is never replaced this way.
    if (member && passwordHash) {
      await tx
        .update(members)
        .set({ passwordHash })
        .where(and(eq(members.id, member.id), isNull(members.passwordHash)));
    }
    return member ?? null;
  }

  /** Puts a new session in the member's cookie and replies with their account. */
  async function sendSignedIn(
    reply: FastifyReply,
    signedIn: { memberId: string; token: string; expiresAt: Date },
  ) {
    await deleteExpiredMemberSessions(db);
    reply.setCookie(MEMBER_SESSION_COOKIE, signedIn.token, {
      ...cookieOptions,
      expires: signedIn.expiresAt,
    });
    return reply
      .status(200)
      .send({ member: await findOwnMember(signedIn.memberId) });
  }

  /**
   * Uses up the challenge and signs its member in. Replies 401 if the challenge is no good, or
   * 400, leaving it usable, if it finishes a registration and no password was chosen.
   */
  async function completeVerification(
    reply: FastifyReply,
    by: Parameters<typeof consumeChallenge>[1],
    password: string | undefined,
    failureMessage: string,
  ) {
    try {
      const signedIn = await db.transaction(async (tx) => {
        const challenge = await consumeChallenge(tx, by);
        const member =
          challenge && (await resolveMember(tx, challenge, password));
        if (!member) return null;
        const session = await createMemberSession(tx, member.id);
        return { memberId: member.id, ...session };
      });
      if (!signedIn) {
        return sendApiError(reply, 401, 'UNAUTHORIZED', failureMessage);
      }
      return await sendSignedIn(reply, signedIn);
    } catch (error) {
      if (!(error instanceof PasswordRequiredError)) throw error;
      return sendApiError(
        reply,
        400,
        'VALIDATION_ERROR',
        'Choose a password to finish joining.',
      );
    }
  }

  app.post(
    MEMBER_REGISTER_PATH,
    {
      schema: {
        body: registerRequestSchema,
        response: { 202: challengeResponseSchema },
      },
      config: { invalidRequestMessage: 'Check your registration details.' },
    },
    async (request, reply) => {
      const { email, dateOfBirth, displayName, communityId, method } =
        request.body;
      const community = await findCommunity(communityId);
      if (!community) return sendUnsupportedCommunity(reply);
      if (!isAdult(dateOfBirth, community.timeZone)) {
        return sendApiError(
          reply,
          400,
          'VALIDATION_ERROR',
          `You must be at least ${ADULT_AGE} years old to join.`,
        );
      }
      return startVerification(reply, {
        email,
        method,
        registration: { displayName, communityId },
      });
    },
  );

  app.post(
    MEMBER_SIGN_IN_PATH,
    {
      schema: {
        body: signInRequestSchema,
        response: { 202: challengeResponseSchema },
      },
      config: { invalidRequestMessage: 'Enter a valid email address.' },
    },
    async (request, reply) => startVerification(reply, request.body),
  );

  app.post(
    MEMBER_PASSWORD_SIGN_IN_PATH,
    {
      schema: {
        body: passwordSignInRequestSchema,
        response: { 200: ownMemberResponseSchema },
      },
      config: { invalidRequestMessage: 'Enter your email and password.' },
    },
    async (request, reply) => {
      const { email, password } = request.body;
      if (!(await claimPasswordAttempt(db, email))) {
        return sendApiError(
          reply,
          429,
          'RATE_LIMITED',
          'Too many attempts. Try again in 15 minutes, or sign in by email.',
        );
      }
      const [member] = await db
        .select({ id: members.id, passwordHash: members.passwordHash })
        .from(members)
        .where(eq(members.email, email))
        .limit(1);
      if (
        !(await verifyMemberPassword(password, member?.passwordHash)) ||
        !member
      ) {
        return sendApiError(
          reply,
          401,
          'UNAUTHORIZED',
          'Wrong email or password.',
        );
      }
      const session = await db.transaction(async (tx) => {
        await clearPasswordAttempts(tx, email);
        return createMemberSession(tx, member.id);
      });
      return sendSignedIn(reply, { memberId: member.id, ...session });
    },
  );

  app.post(
    MEMBER_VERIFY_CODE_PATH,
    {
      schema: {
        body: verifyCodeRequestSchema,
        response: { 200: ownMemberResponseSchema },
      },
      config: {
        invalidRequestMessage: `Enter the 6-digit code and, if you are joining, a password of ${PASSWORD_MIN_LENGTH} to ${PASSWORD_MAX_LENGTH} characters.`,
      },
    },
    async (request, reply) => {
      const { challengeId, code, password } = request.body;
      const message = 'That code is wrong or has expired.';
      if (!(await isCorrectCode(db, challengeId, code))) {
        return sendApiError(reply, 401, 'UNAUTHORIZED', message);
      }
      return completeVerification(
        reply,
        { id: challengeId },
        password,
        message,
      );
    },
  );

  app.post(
    MEMBER_VERIFY_LINK_PATH,
    {
      schema: {
        body: verifyLinkRequestSchema,
        response: { 200: ownMemberResponseSchema },
      },
      config: {
        invalidRequestMessage: `Choose a password of ${PASSWORD_MIN_LENGTH} to ${PASSWORD_MAX_LENGTH} characters.`,
      },
    },
    async (request, reply) =>
      completeVerification(
        reply,
        { token: request.body.token },
        request.body.password,
        'This link has expired or was already used.',
      ),
  );

  app.post(
    MEMBER_SIGN_OUT_PATH,
    { schema: { response: { 200: memberOkResponseSchema } } },
    async (request, reply) => {
      const token = readMemberSessionToken(request);
      if (token) {
        await db
          .delete(memberSessions)
          .where(eq(memberSessions.tokenHash, hashToken(token)));
      }
      reply.clearCookie(MEMBER_SESSION_COOKIE, cookieOptions);
      return { ok: true as const };
    },
  );

  app.get(
    MEMBER_ME_PATH,
    {
      preHandler: requireMember,
      schema: { response: { 200: ownMemberResponseSchema } },
    },
    async (request) => ({ member: await findOwnMember(getMember(request).id) }),
  );

  app.patch(
    MEMBER_ME_PATH,
    {
      preHandler: requireMember,
      schema: {
        body: updateMemberRequestSchema,
        response: { 200: ownMemberResponseSchema },
      },
      config: { invalidRequestMessage: 'Check your profile details.' },
    },
    async (request, reply) => {
      const { id } = getMember(request);
      const { displayName, bio, homeCommunityId } = request.body;
      if (homeCommunityId && !(await findCommunity(homeCommunityId))) {
        return sendUnsupportedCommunity(reply);
      }

      await db.transaction(async (tx) => {
        // Lock the member so simultaneous moves keep one current community.
        const [current] = await tx
          .select({ homeCommunityId: members.homeCommunityId })
          .from(members)
          .where(and(eq(members.id, id), isNull(members.anonymizedAt)))
          .for('update');
        if (!current) return;

        const now = new Date();
        await tx
          .update(members)
          .set({ displayName, bio, homeCommunityId, updatedAt: now })
          .where(eq(members.id, id));

        if (homeCommunityId && homeCommunityId !== current.homeCommunityId) {
          await tx
            .update(memberCommunityHistory)
            .set({ leftAt: now })
            .where(
              and(
                eq(memberCommunityHistory.memberId, id),
                isNull(memberCommunityHistory.leftAt),
              ),
            );
          await tx.insert(memberCommunityHistory).values({
            id: randomUUID(),
            memberId: id,
            communityId: homeCommunityId,
            joinedAt: now,
          });
        }
      });
      return { member: await findOwnMember(id) };
    },
  );

  // Account deletion: irreversibly anonymizes the member but keeps the row for history.
  app.delete(
    MEMBER_ME_PATH,
    {
      preHandler: requireMember,
      schema: { response: { 200: memberOkResponseSchema } },
    },
    async (request, reply) => {
      const { id } = getMember(request);
      await db.transaction(async (tx) => {
        const [member] = await tx
          .select({ email: members.email })
          .from(members)
          .where(eq(members.id, id))
          .for('update');
        const now = new Date();
        await tx
          .update(members)
          .set({
            email: null,
            passwordHash: null,
            displayName: ANONYMIZED_DISPLAY_NAME,
            bio: '',
            anonymizedAt: now,
            updatedAt: now,
          })
          .where(eq(members.id, id));
        await tx.delete(memberSessions).where(eq(memberSessions.memberId, id));
        if (member?.email) {
          await tx
            .delete(emailChallenges)
            .where(eq(emailChallenges.email, member.email));
          await clearPasswordAttempts(tx, member.email);
        }
      });
      reply.clearCookie(MEMBER_SESSION_COOKIE, cookieOptions);
      return { ok: true as const };
    },
  );

  app.get(
    `${MEMBERS_PATH}/:id`,
    {
      preHandler: requireMember,
      schema: {
        params: memberParamsSchema,
        response: { 200: memberProfileResponseSchema },
      },
    },
    async (request, reply) => {
      const viewer = getMember(request);
      const member = await findMember(request.params.id);
      // Profiles are community-visible. Don't reveal that a member exists elsewhere.
      if (!member || member.homeCommunityId !== viewer.homeCommunityId) {
        return sendApiError(reply, 404, 'NOT_FOUND', 'Member not found.');
      }
      return { member };
    },
  );
};
