import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';

import { sendApiError } from '../errors.js';

export const healthRoutes: FastifyPluginAsync = async (app) => {
  app.get('/health', async () => ({ status: 'ok' }));

  app.get('/api/v1/greeting', async (request, reply) => {
    const query = z
      .object({ name: z.string().trim().min(1).max(100).optional() })
      .safeParse(request.query);

    if (!query.success) {
      return sendApiError(
        reply,
        400,
        'VALIDATION_ERROR',
        'The greeting query is invalid.',
      );
    }

    return {
      message: query.data.name
        ? `Hello, ${query.data.name}.`
        : 'Hello from Fastify.',
    };
  });
};
