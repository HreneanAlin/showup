import { z } from 'zod';

import { supportedCommunitySchema } from './communities.js';
import { isoDateTime } from './internal/datetime.js';

export const MEMBER_REGISTER_PATH = '/api/v1/members/register';
export const MEMBER_SIGN_IN_PATH = '/api/v1/members/sign-in';
export const MEMBER_PASSWORD_SIGN_IN_PATH = '/api/v1/members/password-sign-in';
export const MEMBER_VERIFY_CODE_PATH = '/api/v1/members/verify-code';
export const MEMBER_VERIFY_LINK_PATH = '/api/v1/members/verify-link';
export const MEMBER_SIGN_OUT_PATH = '/api/v1/members/sign-out';
export const MEMBER_ME_PATH = '/api/v1/members/me';
export const MEMBERS_PATH = '/api/v1/members';
export const memberPath = (id: string) =>
  `${MEMBERS_PATH}/${encodeURIComponent(id)}`;

/**
 * The web page a magic link opens. The URL fragment carries `token`, and `join=1` when the
 * link finishes a registration and so needs a password.
 */
export const MAGIC_LINK_PAGE_PATH = '/sign-in/verify';

/** The httpOnly cookie that carries the opaque member session id. Never readable from JS. */
export const MEMBER_SESSION_COOKIE = 'member_session';

export const ADULT_AGE = 18;
export const DISPLAY_NAME_MAX_LENGTH = 50;
export const BIO_MAX_LENGTH = 500;
export const VERIFICATION_CODE_LENGTH = 6;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

/** Accepts any case and surrounding spaces. Request-only: it transforms. */
export const memberEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email().max(254));

/** Returns the name trimmed with inner whitespace collapsed. Request-only: it transforms. */
export const displayNameSchema = z
  .string()
  .transform((name) => name.normalize('NFC').trim().replace(/\s+/g, ' '))
  .pipe(z.string().min(1).max(DISPLAY_NAME_MAX_LENGTH));

export const bioSchema = z.string().trim().max(BIO_MAX_LENGTH);

/** A password being chosen. Never trimmed: spaces count. */
export const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH)
  .max(PASSWORD_MAX_LENGTH);

/** How a member proves they own their email address. */
export const verificationMethodSchema = z.enum(['code', 'link']);
export type VerificationMethod = z.infer<typeof verificationMethodSchema>;

export const registerRequestSchema = z.object({
  email: memberEmailSchema,
  /** A calendar date, `YYYY-MM-DD`. Checked once and not stored. */
  dateOfBirth: z.iso.date(),
  displayName: displayNameSchema,
  communityId: z.string().min(1),
  method: verificationMethodSchema,
});
export type RegisterRequest = z.input<typeof registerRequestSchema>;

export const signInRequestSchema = z.object({
  email: memberEmailSchema,
  method: verificationMethodSchema,
});
export type SignInRequest = z.input<typeof signInRequestSchema>;

export const passwordSignInRequestSchema = z.object({
  email: memberEmailSchema,
  password: z.string().min(1).max(PASSWORD_MAX_LENGTH),
});
export type PasswordSignInRequest = z.input<typeof passwordSignInRequestSchema>;

/** The same whether or not the email has an account. */
export const challengeResponseSchema = z.object({
  challengeId: z.string(),
  expiresAt: isoDateTime,
});
export type ChallengeResponse = z.output<typeof challengeResponseSchema>;

export const verifyCodeRequestSchema = z.object({
  challengeId: z.string().min(1),
  code: z
    .string()
    .trim()
    .regex(new RegExp(`^\\d{${VERIFICATION_CODE_LENGTH}}$`)),
  /** Required to finish a registration. */
  password: newPasswordSchema.optional(),
});
export type VerifyCodeRequest = z.input<typeof verifyCodeRequestSchema>;

export const verifyLinkRequestSchema = z.object({
  token: z.string().min(1),
  /** Required to finish a registration. */
  password: newPasswordSchema.optional(),
});
export type VerifyLinkRequest = z.input<typeof verifyLinkRequestSchema>;

export const memberOkResponseSchema = z.object({ ok: z.literal(true) });

/** What members of the same home community see. */
export const memberProfileSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  bio: z.string(),
  homeCommunity: supportedCommunitySchema,
});
export type MemberProfile = z.output<typeof memberProfileSchema>;

/** What a member sees of their own account. */
export const ownMemberSchema = memberProfileSchema.extend({
  email: z.string(),
});
export type OwnMember = z.output<typeof ownMemberSchema>;

export const memberProfileResponseSchema = z.object({
  member: memberProfileSchema,
});
export const ownMemberResponseSchema = z.object({ member: ownMemberSchema });

export const memberParamsSchema = z.object({ id: z.string().min(1) });

export const updateMemberRequestSchema = z.object({
  displayName: displayNameSchema.optional(),
  bio: bioSchema.optional(),
  homeCommunityId: z.string().min(1).optional(),
});
export type UpdateMemberRequest = z.input<typeof updateMemberRequestSchema>;
