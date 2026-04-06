import { z } from 'zod';

export const createCircleBodySchema = z.object({
  name: z.string().min(2).max(80),
  type: z.enum(['family', 'partner', 'friends', 'team']).optional(),
  description: z.string().max(300).optional(),
});

export const circleIdParamsSchema = z.object({
  circleId: z.string().min(1),
});

export const inviteIdParamsSchema = z.object({
  inviteId: z.string().min(1),
});

export const inviteMemberBodySchema = z.object({
  email: z.string().email(),
  role: z.enum(['admin', 'member']).optional(),
});