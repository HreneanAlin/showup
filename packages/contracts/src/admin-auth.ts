import { z } from 'zod';

import { isoDateTime } from './internal/datetime.js';

export const ADMIN_LOGIN_PATH = '/api/v1/admin/login';
export const ADMIN_LOGOUT_PATH = '/api/v1/admin/logout';
export const ADMIN_ME_PATH = '/api/v1/admin/me';

/** The httpOnly cookie that carries the opaque admin session id. Never readable from JS. */
export const ADMIN_SESSION_COOKIE = 'admin_session';

export const adminLoginRequestSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});
export type AdminLoginRequest = z.input<typeof adminLoginRequestSchema>;

/** Deliberately token-free: the session id travels only in the Set-Cookie header. */
export const adminLoginResponseSchema = z.object({
  ok: z.literal(true),
  expiresAt: isoDateTime,
});
export type AdminLoginResponse = z.output<typeof adminLoginResponseSchema>;

export const adminLogoutResponseSchema = z.object({ ok: z.literal(true) });
export type AdminLogoutResponse = z.output<typeof adminLogoutResponseSchema>;

export const adminSchema = z.object({
  id: z.string(),
  email: z.string(),
});
export type Admin = z.output<typeof adminSchema>;

export const adminMeResponseSchema = z.object({ admin: adminSchema });
export type AdminMeResponse = z.output<typeof adminMeResponseSchema>;
