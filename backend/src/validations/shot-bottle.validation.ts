import { z } from 'zod';

export const shotBottleQuerySchema = z.object({
  status: z.enum(['OPEN', 'COMPLETED']).optional(),
  search: z.string().optional().transform((v) => v?.trim() || undefined),
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().optional(),
});

export const openShotBottleSchema = z.object({
  productId: z.string().uuid('Invalid product id'),
  notes: z.string().max(500).optional(),
});

export const completeShotBottleSchema = z.object({
  notes: z.string().max(500).optional(),
});
