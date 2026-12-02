import { z } from 'zod';

export const GREETING_PATH = '/api/v1/greeting';

export const greetingQuerySchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
});
export type GreetingQuery = z.input<typeof greetingQuerySchema>;

export const greetingResponseSchema = z.object({ message: z.string() });
export type GreetingResponse = z.infer<typeof greetingResponseSchema>;
