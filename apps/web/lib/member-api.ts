import {
  listSupportedCommunitiesResponseSchema,
  SUPPORTED_COMMUNITIES_PATH,
} from '@repo/contracts/communities';
import {
  challengeResponseSchema,
  MEMBER_ME_PATH,
  MEMBER_PASSWORD_SIGN_IN_PATH,
  MEMBER_REGISTER_PATH,
  MEMBER_SIGN_IN_PATH,
  MEMBER_SIGN_OUT_PATH,
  MEMBER_VERIFY_CODE_PATH,
  MEMBER_VERIFY_LINK_PATH,
  memberOkResponseSchema,
  ownMemberResponseSchema,
  type PasswordSignInRequest,
  type RegisterRequest,
  type SignInRequest,
  type UpdateMemberRequest,
  type VerifyCodeRequest,
  type VerifyLinkRequest,
} from '@repo/contracts/members';

import { requestJson, type ApiResult, type RequestOptions } from './api-client';

export function listSupportedCommunities(options: RequestOptions = {}) {
  return requestJson(
    listSupportedCommunitiesResponseSchema,
    SUPPORTED_COMMUNITIES_PATH,
    options,
  );
}

export function register(details: RegisterRequest) {
  return requestJson(challengeResponseSchema, MEMBER_REGISTER_PATH, {
    method: 'POST',
    json: details,
  });
}

export function requestSignIn(details: SignInRequest) {
  return requestJson(challengeResponseSchema, MEMBER_SIGN_IN_PATH, {
    method: 'POST',
    json: details,
  });
}

export function signInWithPassword(credentials: PasswordSignInRequest) {
  return requestJson(ownMemberResponseSchema, MEMBER_PASSWORD_SIGN_IN_PATH, {
    method: 'POST',
    json: credentials,
  });
}

export function verifyCode(credentials: VerifyCodeRequest) {
  return requestJson(ownMemberResponseSchema, MEMBER_VERIFY_CODE_PATH, {
    method: 'POST',
    json: credentials,
  });
}

export function verifyLink(credentials: VerifyLinkRequest) {
  return requestJson(ownMemberResponseSchema, MEMBER_VERIFY_LINK_PATH, {
    method: 'POST',
    json: credentials,
  });
}

export function signOut() {
  return requestJson(memberOkResponseSchema, MEMBER_SIGN_OUT_PATH, {
    method: 'POST',
  });
}

/** The signed-in member. Server components pass `baseUrl` and forward the cookie. */
export function getOwnMember(options: RequestOptions = {}) {
  return requestJson(ownMemberResponseSchema, MEMBER_ME_PATH, options);
}

export function updateOwnMember(changes: UpdateMemberRequest) {
  return requestJson(ownMemberResponseSchema, MEMBER_ME_PATH, {
    method: 'PATCH',
    json: changes,
  });
}

export function deleteOwnAccount() {
  return requestJson(memberOkResponseSchema, MEMBER_ME_PATH, {
    method: 'DELETE',
  });
}

/**
 * Runs an API call and returns its data, or a message to show. The API words its own 4xx
 * errors for people; a network failure or server error gets a generic message.
 */
export async function dataOrMessage<T>(
  call: Promise<ApiResult<T>>,
): Promise<{ data: T } | { message: string; status?: number }> {
  try {
    const result = await call;
    if (result.ok) return { data: result.data };
    if (result.error && result.error.code !== 'INTERNAL_ERROR') {
      return { message: result.error.message, status: result.status };
    }
  } catch {
    // Fall through to the generic message.
  }
  return { message: 'Something went wrong. Try again in a moment.' };
}
