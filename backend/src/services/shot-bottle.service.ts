import { Prisma } from '@prisma/client';
import prisma from '../lib/prisma';
import { AppError } from '../errors/AppError';
import { inventoryService } from './inventory.service';
import type {
  BillShotItemInput,
  ShotBottleDTO,
  ShotBottleListQuery,
  ShotBottleSummary,
} from '../types/shot-bottle.types';

class ShotBottleService {
  private mapToDTO(row: any, availableBottles = 0): ShotBottleDTO {
    const shotsPerBottle = Number(row.shots_per_bottle) || 0;
    const shotsSold = Number(row.shots_sold) || 0;
    return {
      id: row.id,
      productId: row.productId,
      productName: row.product?.name ?? 'Unknown Product',
      categoryName: row.product?.category?.name ?? null,
      litres: row.product?.litres !== undefined ? String(row.product.litres) : '0',
      bottle_volume: row.product?.bottle_volume ?? 'ML',
      shot_selling_price:
        row.product?.shot_selling_price !== undefined
          ? String(row.product.shot_selling_price)
          : '0.00',
      shots_per_bottle: shotsPerBottle,
      shots_sold: shotsSold,
      shots_remaining: Math.max(0, shotsPerBottle - shotsSold),
      is_overdue: shotsPerBottle > 0 && shotsSold >= shotsPerBottle,
      available_bottles: availableBottles,
      status: row.status,
      openedAt: row.openedAt instanceof Date ? row.openedAt.toISOString() : String(row.openedAt),
      completedAt: row.completedAt
        ? row.completedAt instanceof Date
          ? row.completedAt.toISOString()
          : String(row.completedAt)
        : null,
      completedBy: row.completedBy ?? null,
      notes: row.notes ?? null,
      createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt),
      updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : String(row.updatedAt),
    };
  }

  /**
   * Record shot-wise sales for a bill without immediately reducing whole-bottle Inventory.
   * Instead, attaches each shot sale to an OPEN ShotBottle for that product (creating one if needed)
   * and increments shots_sold. Whole-bottle inventory is reduced when Admin completes the shot bottle.
   */
  async recordShotSales(items: BillShotItemInput[], billId: string, tx: any): Promise<void> {
    if (!items || items.length === 0) return;

    const client = tx ?? (prisma as any);

    for (const item of items) {
      const product = await client.product.findUnique({
        where: { id: item.productId },
      });

      if (!product) {
        throw new AppError(`Product not found: ${item.productId}`, 404);
      }

      if (!product.is_shot_enabled || Number(product.shots_per_bottle) <= 0) {
        throw new AppError(`Shot selling is not configured for ${product.name}`, 400);
      }

      let openBottle = await client.shotBottle.findFirst({
        where: { productId: item.productId, status: 'OPEN' },
        orderBy: { openedAt: 'asc' },
      });

      if (!openBottle) {
        openBottle = await client.shotBottle.create({
          data: {
            productId: item.productId,
            shots_per_bottle: Number(product.shots_per_bottle),
            shots_sold: 0,
            status: 'OPEN',
          },
        });
      }

      await client.shotBottle.update({
        where: { id: openBottle.id },
        data: {
          shots_sold: { increment: item.quantity },
        },
      });

      const unitPrice =
        item.shotPrice !== undefined ? Number(item.shotPrice) : Number(product.shot_selling_price);
      const totalPrice = unitPrice * item.quantity;

      await client.billShotItem.create({
        data: {
          billId,
          productId: item.productId,
          shotBottleId: openBottle.id,
          quantity: item.quantity,
          shot_price: unitPrice.toFixed(2),
          total_price: totalPrice.toFixed(2),
        },
      });
    }
  }

  async list(query: ShotBottleListQuery = {}) {
    const page = query.page && query.page > 0 ? query.page : 1;
    const pageSize = query.pageSize && query.pageSize > 0 ? Math.min(query.pageSize, 100) : 20;
    const skip = (page - 1) * pageSize;

    const where: any = {};
    if (query.status) {
      where.status = query.status;
    }
    if (query.search) {
      where.product = {
        OR: [
          { name: { contains: query.search, mode: 'insensitive' } },
          { barcode: { contains: query.search, mode: 'insensitive' } },
        ],
      };
    }

    const [rows, total] = await Promise.all([
      (prisma as any).shotBottle.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: [{ status: 'asc' }, { openedAt: 'desc' }],
        include: {
          product: {
            include: { category: { select: { name: true } } },
          },
        },
      }),
      (prisma as any).shotBottle.count({ where }),
    ]);

    const productIds: string[] = Array.from(new Set((rows || []).map((r: any) => r.productId)));
    const stockMap = new Map<string, number>();

    if (productIds.length > 0) {
      const latestRows = await (prisma as any).$queryRaw<
        Array<{ productId: string; available_quantity: number }>
      >`
        SELECT DISTINCT ON ("productId")
          "productId",
          "available_quantity"
        FROM "inventory"
        WHERE "productId" IN (${Prisma.join(productIds)})
        ORDER BY "productId", "createdAt" DESC
      `;
      for (const r of latestRows) {
        stockMap.set(r.productId, Number(r.available_quantity) || 0);
      }
    }

    const data: ShotBottleDTO[] = (rows || []).map((row: any) =>
      this.mapToDTO(row, stockMap.get(row.productId) ?? 0)
    );

    const summary = await this.getSummary();

    return {
      data,
      summary,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    };
  }

  async getSummary(): Promise<ShotBottleSummary> {
    const openRows = await (prisma as any).shotBottle.findMany({
      where: { status: 'OPEN' },
      select: { shots_per_bottle: true, shots_sold: true },
    });
    const completedCount = await (prisma as any).shotBottle.count({
      where: { status: 'COMPLETED' },
    });

    let overdueCount = 0;
    let totalShotsOpen = 0;
    for (const r of openRows) {
      totalShotsOpen += Number(r.shots_sold) || 0;
      if (Number(r.shots_per_bottle) > 0 && Number(r.shots_sold) >= Number(r.shots_per_bottle)) {
        overdueCount += 1;
      }
    }

    return {
      openCount: openRows.length,
      overdueCount,
      completedCount,
      totalShotsOpen,
    };
  }

  async openBottle(productId: string, notes?: string): Promise<ShotBottleDTO> {
    const product = await (prisma as any).product.findUnique({
      where: { id: productId },
      include: { category: { select: { name: true } } },
    });

    if (!product) {
      throw new AppError('Product not found', 404);
    }
    if (!product.is_shot_enabled || Number(product.shots_per_bottle) <= 0) {
      throw new AppError('Shot selling is not enabled or shots per bottle is 0 for this product', 400);
    }

    const existingOpen = await (prisma as any).shotBottle.findFirst({
      where: { productId, status: 'OPEN' },
    });

    if (existingOpen) {
      throw new AppError('An open shot bottle already exists for this product', 400);
    }

    const created = await (prisma as any).shotBottle.create({
      data: {
        productId,
        shots_per_bottle: Number(product.shots_per_bottle),
        shots_sold: 0,
        status: 'OPEN',
        notes: notes ?? null,
      },
      include: {
        product: {
          include: { category: { select: { name: true } } },
        },
      },
    });

    const lastInv = await inventoryService.getLastRecordForProduct(productId);
    return this.mapToDTO(created, lastInv?.available_quantity ?? 0);
  }

  /**
   * Complete an OPEN shot bottle (when the bottle is finished/over) and reduce 1 whole bottle from Inventory.
   */
  async completeBottle(id: string, completedBy: string, notes?: string) {
    return await (prisma as any).$transaction(async (tx: any) => {
      const existing = await tx.shotBottle.findUnique({
        where: { id },
        include: {
          product: {
            include: { category: { select: { name: true } } },
          },
        },
      });

      if (!existing) {
        throw new AppError('Shot bottle not found', 404);
      }

      if (existing.status === 'COMPLETED') {
        throw new AppError('This shot bottle is already completed', 400);
      }

      const updated = await tx.shotBottle.update({
        where: { id },
        data: {
          status: 'COMPLETED',
          completedAt: new Date(),
          completedBy,
          notes: notes !== undefined ? notes : existing.notes,
        },
        include: {
          product: {
            include: { category: { select: { name: true } } },
          },
        },
      });

      const inventoryRecord = await inventoryService.createMovement(
        {
          productId: existing.productId,
          quantity_moved: -1,
        },
        tx
      );

      return {
        shotBottle: this.mapToDTO(updated, inventoryRecord.available_quantity),
        inventory: inventoryRecord,
      };
    });
  }
}

export const shotBottleService = new ShotBottleService();
