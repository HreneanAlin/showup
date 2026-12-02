import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';

import {
  GREETING_PATH,
  greetingQuerySchema,
  greetingResponseSchema,
} from '@repo/contracts/greeting';

export const healthRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get('/health', async () => ({ status: 'ok' }));

  app.get(
    GREETING_PATH,
    {
      schema: {
        querystring: greetingQuerySchema,
        response: { 200: greetingResponseSchema },
      },
      config: { invalidRequestMessage: 'The greeting query is invalid.' },
    },
    async (request) => ({
      message: request.query.name
        ? `Hello, ${request.query.name}.`
        : 'Hello from Fastify.',
    }),
  );
};
