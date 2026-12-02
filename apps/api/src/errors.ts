import type { FastifyReply } from 'fastify';

export type ApiErrorCode = 'VALIDATION_ERROR' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'CONFLICT' | 'NOT_FOUND';

export function sendApiError(reply: FastifyReply, statusCode: number, code: ApiErrorCode, message: string) {
  return reply.status(statusCode).send({ error: { code, message } });
}
