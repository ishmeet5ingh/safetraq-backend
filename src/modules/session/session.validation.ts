import { z } from 'zod';

export const startSessionBodySchema = z.object({
  title: z.string().min(2).max(120),
  circleId: z.string().optional(),
  durationMinutes: z.number().int().positive().max(1440).optional(),
});

export const sessionIdParamsSchema = z.object({
  sessionId: z.string().min(1),
});