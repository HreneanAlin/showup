import {
  ADMIN_LOGIN_PATH,
  ADMIN_LOGOUT_PATH,
  ADMIN_ME_PATH,
  adminLoginResponseSchema,
  adminLogoutResponseSchema,
  adminMeResponseSchema,
  type AdminLoginRequest,
} from '@repo/contracts/admin-auth';
import {
  COMMUNITIES_PATH,
  communityPath,
  createCommunityResponseSchema,
  listCommunitiesResponseSchema,
  updateCommunityResponseSchema,
  type CreateCommunityRequest,
  type UpdateCommunityRequest,
} from '@repo/contracts/communities';

import { requestJson, type RequestOptions } from './api-client';

export function login(credentials: AdminLoginRequest) {
  return requestJson(adminLoginResponseSchema, ADMIN_LOGIN_PATH, {
    method: 'POST',
    json: credentials,
  });
}

export function logout() {
  return requestJson(adminLogoutResponseSchema, ADMIN_LOGOUT_PATH, {
    method: 'POST',
  });
}

/** Who owns the session. Server components pass `baseUrl` and forward the cookie in `headers`. */
export function getMe(options: RequestOptions = {}) {
  return requestJson(adminMeResponseSchema, ADMIN_ME_PATH, options);
}

export function listCommunities() {
  return requestJson(listCommunitiesResponseSchema, COMMUNITIES_PATH);
}

export function createCommunity(community: CreateCommunityRequest) {
  return requestJson(createCommunityResponseSchema, COMMUNITIES_PATH, {
    method: 'POST',
    json: community,
  });
}

export function updateCommunity(id: string, changes: UpdateCommunityRequest) {
  return requestJson(updateCommunityResponseSchema, communityPath(id), {
    method: 'PUT',
    json: changes,
  });
}
