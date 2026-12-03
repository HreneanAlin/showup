import { z } from 'zod';

const environmentSchema = z
  .enum(['development', 'test', 'production'])
  .default('development');

/** The local Docker database from `compose.yaml`; used only outside production. */
export const LOCAL_DATABASE_URL =
  'postgres://postgres:postgres@localhost:5432/local_event_network';

const rawConfigSchema = z.object({
  NODE_ENV: environmentSchema,
  PORT: z.coerce.number().int().positive().default(3001),
  CORS_ORIGIN: z.string().url().optional(),
  DATABASE_URL: z
    .string()
    .regex(/^postgres(ql)?:\/\/\S+$/)
    .optional(),
  ADMIN_EMAIL: z.string().email().optional(),
  ADMIN_PASSWORD: z.string().min(8).optional(),
});

export type ApiConfig = Omit<
  z.infer<typeof rawConfigSchema>,
  'DATABASE_URL'
> & {
  DATABASE_URL: string;
};

/**
 * Parses and validates the API's environment. Diagnostics name the setting, never its value,
 * because values such as `DATABASE_URL` contain credentials.
 */
export function loadConfig(
  environment: NodeJS.ProcessEnv = process.env,
): ApiConfig {
  const parsed = rawConfigSchema.safeParse(environment);

  if (!parsed.success) {
    throw new Error(
      'Invalid API configuration. Check documented environment variables.',
    );
  }

  const { DATABASE_URL, ...config } = parsed.data;

  if (config.NODE_ENV === 'production') {
    if (!config.CORS_ORIGIN) {
      throw new Error(
        'Invalid API configuration. CORS_ORIGIN is required outside development.',
      );
    }
    if (!DATABASE_URL) {
      throw new Error(
        'Invalid API configuration. DATABASE_URL is required outside development.',
      );
    }
  }

  return { ...config, DATABASE_URL: DATABASE_URL ?? LOCAL_DATABASE_URL };
}
