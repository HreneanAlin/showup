import { z } from 'zod';

const environmentSchema = z.enum(['development', 'test', 'production']).default('development');

const rawConfigSchema = z.object({
  NODE_ENV: environmentSchema,
  PORT: z.coerce.number().int().positive().default(3001),
  CORS_ORIGIN: z.string().url().optional(),
  DATABASE_URL: z.string().min(1).default('./data/local-event-network.db'),
  ADMIN_EMAIL: z.string().email().optional(),
  ADMIN_PASSWORD: z.string().min(8).optional(),
});

export type ApiConfig = z.infer<typeof rawConfigSchema>;

export function loadConfig(environment: NodeJS.ProcessEnv = process.env): ApiConfig {
  const parsed = rawConfigSchema.safeParse(environment);

  if (!parsed.success) {
    throw new Error('Invalid API configuration. Check documented environment variables.');
  }

  const config = parsed.data;

  if (config.NODE_ENV === 'production' && !config.CORS_ORIGIN) {
    throw new Error('Invalid API configuration. CORS_ORIGIN is required outside development.');
  }

  return config;
}
