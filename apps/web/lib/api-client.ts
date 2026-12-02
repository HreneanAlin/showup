import { apiErrorSchema, type ApiError } from '@repo/contracts/errors';
import type { z } from 'zod';

/** A decoded success body, or the API's error envelope (null if the body wasn't one). */
export type ApiResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; error: ApiError['error'] | null };

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  /** Sent as a JSON body. */
  json?: unknown;
  /** Absolute origin for server-side calls; browsers use the same-origin `/api` proxy. */
  baseUrl?: string;
}

/**
 * Calls the API and decodes a success body with the route's @repo/contracts response schema.
 * Rejects only when the network fails or a success body breaks the contract; HTTP errors
 * resolve as `{ ok: false }` so callers handle them by status.
 */
export async function requestJson<Schema extends z.ZodType>(
  responseSchema: Schema,
  path: string,
  { json, baseUrl = '', headers, ...init }: RequestOptions = {},
): Promise<ApiResult<z.output<Schema>>> {
  const response = await fetch(`${baseUrl}${path}`, {
    credentials: 'include',
    ...init,
    headers:
      json === undefined
        ? headers
        : { 'Content-Type': 'application/json', ...headers },
    body: json === undefined ? undefined : JSON.stringify(json),
  });
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const parsed = apiErrorSchema.safeParse(body);
    return {
      ok: false,
      status: response.status,
      error: parsed.success ? parsed.data.error : null,
    };
  }
  return {
    ok: true,
    status: response.status,
    data: responseSchema.parse(body),
  };
}
