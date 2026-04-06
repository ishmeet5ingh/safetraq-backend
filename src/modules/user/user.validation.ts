import { z } from 'zod';

export const updateLocationBodySchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export const getLiveUsersQuerySchema = z
  .object({
    latitude: z.coerce.number().min(-90).max(90).optional(),
    longitude: z.coerce.number().min(-180).max(180).optional(),
    radiusKm: z.coerce.number().min(1).max(100).optional(),
  })
  .superRefine((value, ctx) => {
    const hasLatitude = typeof value.latitude === 'number';
    const hasLongitude = typeof value.longitude === 'number';

    if (hasLatitude !== hasLongitude) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'latitude and longitude must be provided together',
      });
    }
  });