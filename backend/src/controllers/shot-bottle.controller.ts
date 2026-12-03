import { Response } from 'express';
import { AppError } from '../errors/AppError';
import type { AuthRequest } from '../middleware/auth.middleware';
import { shotBottleService } from '../services/shot-bottle.service';
import {
  completeShotBottleSchema,
  openShotBottleSchema,
  shotBottleQuerySchema,
} from '../validations/shot-bottle.validation';

export const list = async (req: AuthRequest, res: Response) => {
  const parsed = shotBottleQuerySchema.safeParse(req.query);
  if (!parsed.success) throw new AppError('Invalid query params', 400);
  const result = await shotBottleService.list(parsed.data);
  res.json({ success: true, ...result });
};

export const summary = async (_req: AuthRequest, res: Response) => {
  const data = await shotBottleService.getSummary();
  res.json({ success: true, data });
};

export const openBottle = async (req: AuthRequest, res: Response) => {
  const parsed = openShotBottleSchema.safeParse(req.body);
  if (!parsed.success) throw new AppError(parsed.error.issues[0]?.message || 'Validation failed', 400);
  const created = await shotBottleService.openBottle(parsed.data.productId, parsed.data.notes);
  res.status(201).json({ success: true, data: created });
};

export const completeBottle = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const parsed = completeShotBottleSchema.safeParse(req.body ?? {});
  if (!parsed.success) throw new AppError('Validation failed', 400);

  const completedBy = req.user?.email || 'Admin';
  const result = await shotBottleService.completeBottle(id, completedBy, parsed.data.notes);
  res.json({ success: true, data: result });
};
