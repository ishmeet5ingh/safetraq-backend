import { z } from 'zod';

export const createSOSSchema = z.object({
  body: z.object({
    sessionId: z.string().optional(),
    message: z.string().max(500).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
  }),
});