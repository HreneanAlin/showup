import type { FastifyInstance, FastifyReply } from 'fastify';
import { hasZodFastifySchemaValidationErrors } from 'fastify-type-provider-zod';

import type { ApiError, ApiErrorCode } from '@repo/contracts/errors';

declare module 'fastify' {
  interface FastifyContextConfig {
    /** Message for a 400 when this route's request fails its schema (default "Invalid request."). */
    invalidRequestMessage?: string;
  }
}

export function sendApiError(
  reply: FastifyReply,
  statusCode: number,
  code: ApiErrorCode,
  message: string,
) {
  const body: ApiError = { error: { code, message } };
  return reply.status(statusCode).send(body);
}

/**
 * Every failure leaves the API as the standard `{ error: { code, message } }` envelope:
 * schema failures as 400s, unknown routes as 404s, and anything unexpected as a 500 whose
 * details are logged but never sent.
 */
export function registerErrorHandling(app: FastifyInstance) {
  app.setErrorHandler((error, request, reply) => {
    if (hasZodFastifySchemaValidationErrors(error)) {
      // A custom refinement (e.g. "Invalid time zone.") names the problem precisely; use it
      // when it is the only kind of problem, otherwise the route's own message.
      const issues = error.validation;
      const message = issues.every((issue) => issue.keyword === 'custom')
        ? issues[0].message
        : request.routeOptions.config.invalidRequestMessage;
      return sendApiError(
        reply,
        400,
        'VALIDATION_ERROR',
        message ?? 'Invalid request.',
      );
    }

    const statusCode =
      typeof (error as { statusCode?: unknown }).statusCode === 'number'
        ? (error as { statusCode: number }).statusCode
        : 500;
    if (statusCode >= 400 && statusCode < 500) {
      // Fastify's own client errors, e.g. a malformed JSON body or an oversized payload.
      return sendApiError(
        reply,
        statusCode,
        'VALIDATION_ERROR',
        'Invalid request.',
      );
    }

    request.log.error({ err: error }, 'Unhandled error');
    return sendApiError(reply, 500, 'INTERNAL_ERROR', 'Something went wrong.');
  });

  app.setNotFoundHandler((request, reply) =>
    sendApiError(reply, 404, 'NOT_FOUND', 'Route not found.'),
  );
}
