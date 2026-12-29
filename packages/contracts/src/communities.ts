import { z } from 'zod';

import { isoDateTime } from './internal/datetime.js';

export const COMMUNITIES_PATH = '/api/v1/admin/communities';
/** Public: anyone can see which communities they could join. */
export const SUPPORTED_COMMUNITIES_PATH = '/api/v1/communities';
export const communityPath = (id: string) =>
  `${COMMUNITIES_PATH}/${encodeURIComponent(id)}`;

/** The display form a Community name is stored in: NFC, trimmed, inner whitespace collapsed. */
export function normalizeCommunityName(name: string) {
  return name.normalize('NFC').trim().replace(/\s+/g, ' ');
}

/** The key Community names are unique by: case-insensitive, including non-ASCII letters. */
export function communityNameKey(name: string) {
  return normalizeCommunityName(name).toLowerCase();
}

/** Whether the runtime's time-zone database knows this IANA identifier. */
export function isValidTimeZone(timeZone: string) {
  try {
    Intl.DateTimeFormat(undefined, { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** Accepts any spacing and returns the normalized name. Request-only: it transforms. */
export const communityNameSchema = z
  .string()
  .transform(normalizeCommunityName)
  .pipe(z.string().min(1).max(100));

export const timeZoneSchema = z
  .string()
  .refine(isValidTimeZone, { message: 'Invalid time zone.' });

export const communitySchema = z.object({
  id: z.string(),
  name: z.string(),
  timeZone: z.string(),
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
});
export type Community = z.output<typeof communitySchema>;

/** What anyone may know about a community; omits administrative timestamps. */
export const supportedCommunitySchema = communitySchema.pick({
  id: true,
  name: true,
  timeZone: true,
});
export type SupportedCommunity = z.output<typeof supportedCommunitySchema>;

export const listSupportedCommunitiesResponseSchema = z.object({
  communities: z.array(supportedCommunitySchema),
});

export const communityParamsSchema = z.object({ id: z.string().min(1) });

export const createCommunityRequestSchema = z.object({
  name: communityNameSchema,
  timeZone: timeZoneSchema,
});
export type CreateCommunityRequest = z.input<
  typeof createCommunityRequestSchema
>;

export const updateCommunityRequestSchema = z.object({
  name: communityNameSchema.optional(),
  timeZone: timeZoneSchema.optional(),
});
export type UpdateCommunityRequest = z.input<
  typeof updateCommunityRequestSchema
>;

export const listCommunitiesResponseSchema = z.object({
  communities: z.array(communitySchema),
});
export type ListCommunitiesResponse = z.output<
  typeof listCommunitiesResponseSchema
>;

export const createCommunityResponseSchema = z.object({
  community: communitySchema,
});
export type CreateCommunityResponse = z.output<
  typeof createCommunityResponseSchema
>;

export const updateCommunityResponseSchema = z.object({ ok: z.literal(true) });
export type UpdateCommunityResponse = z.output<
  typeof updateCommunityResponseSchema
>;
