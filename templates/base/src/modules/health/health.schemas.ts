import { z } from 'zod';

const CheckStatusSchema = z.enum(['ok', 'error']);

export const HealthResponseSchema = z.object({
  status: CheckStatusSchema,
  /** Seconds since the process started. */
  uptime: z.number().int().nonnegative(),
  /** Result of each resource's health check, by resource name. */
  checks: z.record(z.string(), CheckStatusSchema),
});

export type HealthResponse = z.infer<typeof HealthResponseSchema>;
