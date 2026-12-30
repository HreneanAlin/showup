import 'server-only';

import { cookies } from 'next/headers';
import { cache } from 'react';

import type { SupportedCommunity } from '@repo/contracts/communities';
import { MEMBER_SESSION_COOKIE, type OwnMember } from '@repo/contracts/members';

import { getOwnMember, listSupportedCommunities } from './member-api';

const apiOrigin = process.env.API_ORIGIN ?? 'http://localhost:3001';

/**
 * Asks the API who owns the request's session cookie; `null` when nobody is signed in.
 * Cached per request, so the header and the page share one call.
 */
export const getSignedInMember = cache(async (): Promise<OwnMember | null> => {
  const session = (await cookies()).get(MEMBER_SESSION_COOKIE);
  if (!session) return null;

  const result = await getOwnMember({
    baseUrl: apiOrigin,
    headers: { cookie: `${MEMBER_SESSION_COOKIE}=${session.value}` },
    cache: 'no-store',
  });
  if (result.ok) return result.data.member;
  if (result.status === 401) return null;
  throw new Error(`Member session check failed with status ${result.status}.`);
});

/** For navigation only: `unknown` when the API can't say, so the header never breaks a page. */
export async function getHeaderSession(): Promise<
  'signed-in' | 'signed-out' | 'unknown'
> {
  // Outside the try: Next.js signals dynamic rendering by throwing from here.
  await cookies();
  try {
    return (await getSignedInMember()) ? 'signed-in' : 'signed-out';
  } catch {
    return 'unknown';
  }
}

export async function getSupportedCommunities(): Promise<SupportedCommunity[]> {
  const result = await listSupportedCommunities({
    baseUrl: apiOrigin,
    cache: 'no-store',
  });
  if (!result.ok) {
    throw new Error(`Loading communities failed with status ${result.status}.`);
  }
  return result.data.communities;
}
