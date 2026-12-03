import prisma from '../lib/prisma';
import type { BillCreateInput, BillDTO, BillCreateWithItemsInput, BillListQuery, PaginatedResult, CardSummary } from '../types/bill.types';
import type { InventoryDTO } from '../types/inventory.types';
import { inventoryService } from './inventory.service';
import { shotBottleService } from './shot-bottle.service';

function formatBillNumber(seq: number): string {
  // B-000000000001 (12 digits)
  return `B-${String(seq).padStart(12, '0')}`;
}

function placeholderBillNumber(): string {
  // Must be unique and non-empty because DB column is NOT NULL and UNIQUE.
  // We'll replace it immediately after creation within the same transaction.
  return `TMP-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

class BillService {
  async createBill(input: BillCreateInput): Promise<BillDTO> {
    // Create first to obtain bill_seq, then update bill_number derived from it.
    const bill = await (prisma as any).$transaction(
      async (tx: any) => {
        const created = await tx.bill.create({
          data: {
            bill_number: input.bill_number ?? placeholderBillNumber(),
            date: new Date(input.date as any),
            payment_method: input.payment_method,
            customer_name: input.customer_name ?? null,
            total: (typeof input.total === 'number' ? input.total : Number(input.total)).toFixed(2),
            cashier_name: input.cashier_name,
            item_count: input.item_count,
            credit_note: input.credit_note ?? null,
            cash_given: (typeof input.cash_given === 'number' ? input.cash_given : Number(input.cash_given)).toFixed(2),
            balance_given: (typeof input.balance_given === 'number' ? input.balance_given : Number(input.balance_given)).toFixed(2),
            tax: input.tax !== undefined && input.tax !== null ? (typeof input.tax === 'number' ? input.tax : Number(input.tax)).toFixed(2) : null,
            bottle_return_total: input.bottle_return_total !== undefined ? (typeof input.bottle_return_total === 'number' ? input.bottle_return_total : Number(input.bottle_return_total)).toFixed(2) : '0.00',
          },
        });

        // Always normalize to formatted bill number when client didn't specify bill_number.
        if (!input.bill_number) {
          return await tx.bill.update({
            where: { id: created.id },
            data: { bill_number: formatBillNumber(created.bill_seq) },
          });
        }

        return created;
      },
      { maxWait: 10000, timeout: 30000 }
    );
    return bill as BillDTO;
  }

  async createBillWithItems(input: BillCreateWithItemsInput): Promise<{ bill: BillDTO; inventory: InventoryDTO[] }> {
    const result = await (prisma as any).$transaction(
      async (tx: any) => {
        const bottleReturnsInput = input.bottleReturns ?? [];
        const shotItemsInput = input.shotItems ?? [];
        const computedBottleReturnTotal = bottleReturnsInput.reduce((sum, br) => {
          const unitPrice = typeof br.unitReturnPrice === 'number' ? br.unitReturnPrice : Number(br.unitReturnPrice);
          return sum + unitPrice * br.quantity;
        }, 0);
        const bottleReturnTotalStr = (
          input.bottle_return_total !== undefined
            ? (typeof input.bottle_return_total === 'number' ? input.bottle_return_total : Number(input.bottle_return_total))
            : computedBottleReturnTotal
        ).toFixed(2);

        const createdBill = await tx.bill.create({
          data: {
            bill_number: input.bill_number ?? placeholderBillNumber(),
            date: new Date(input.date as any),
            payment_method: input.payment_method,
            customer_name: input.customer_name ?? null,
            total: (typeof input.total === 'number' ? input.total : Number(input.total)).toFixed(2),
            cashier_name: input.cashier_name,
            item_count: input.item_count,
            credit_note: input.credit_note ?? null,
            cash_given: (typeof input.cash_given === 'number' ? input.cash_given : Number(input.cash_given)).toFixed(2),
            balance_given: (typeof input.balance_given === 'number' ? input.balance_given : Number(input.balance_given)).toFixed(2),
            tax: input.tax !== undefined && input.tax !== null ? (typeof input.tax === 'number' ? input.tax : Number(input.tax)).toFixed(2) : null,
            bottle_return_total: bottleReturnTotalStr,
          },
        });

        // Fill in the formatted bill_number once we have bill_seq.
        const billWithNumber = (!input.bill_number)
          ? await tx.bill.update({
              where: { id: createdBill.id },
              data: { bill_number: formatBillNumber(createdBill.bill_seq) },
            })
          : createdBill;

        const inventoryRecords = input.items.length > 0
          ? await inventoryService.createMovementsBatch(
              input.items.map((item) => ({
                productId: item.productId,
                billId: billWithNumber.id,
                // Ensure negative quantity for outgoing stock
                quantity_moved: item.quantityMoved > 0 ? -Math.abs(item.quantityMoved) : item.quantityMoved,
              })),
              tx
            )
          : [];

        if (shotItemsInput.length > 0) {
          await shotBottleService.recordShotSales(shotItemsInput, billWithNumber.id, tx);
        }

        if (bottleReturnsInput.length > 0) {
          await tx.bottleReturn.createMany({
            data: bottleReturnsInput.map((br) => {
              const unitPrice = typeof br.unitReturnPrice === 'number' ? br.unitReturnPrice : Number(br.unitReturnPrice);
              return {
                billId: billWithNumber.id,
                productId: br.productId,
                quantity: br.quantity,
                unit_return_price: unitPrice.toFixed(2),
                total_return: (unitPrice * br.quantity).toFixed(2),
              };
            }),
          });
        }

        return { bill: billWithNumber as BillDTO, inventory: inventoryRecords };
      },
      { maxWait: 10000, timeout: 30000 }
    );

    return result;
  }

  async getById(id: string): Promise<BillDTO | null> {
    const bill = await (prisma as any).bill.findUnique({
      where: { id },
      include: {
        inventoryRecords: { include: { product: { include: { category: true } } } },
        shotItems: { include: { product: { include: { category: true } } } },
        bottleReturns: { include: { product: { select: { name: true, litres: true, bottle_volume: true } } } },
      },
    });
    if (!bill) return null;

    // Map inventory records to item DTOs
    const bottleItems = (bill.inventoryRecords || []).map((rec: any) => ({
      productId: rec.productId,
      name: rec.product?.name ?? null,
      categoryName: rec.product?.category?.name ?? null,
      litres: rec.product?.litres !== undefined ? String(rec.product.litres) : null,
      bottle_volume: rec.product?.bottle_volume ?? null,
      cost_price: rec.product?.cost_price !== undefined ? String(rec.product.cost_price) : null,
      selling_price: rec.product?.selling_price !== undefined ? String(rec.product.selling_price) : null,
      quantity_moved: rec.quantity_moved,
      is_shot: false,
    }));

    const shotItemsMapped = (bill.shotItems || []).map((si: any) => ({
      productId: si.productId,
      name: si.product?.name ? `${si.product.name} (Shot)` : 'Shot',
      categoryName: si.product?.category?.name ?? null,
      litres: si.product?.litres !== undefined ? String(si.product.litres) : null,
      bottle_volume: si.product?.bottle_volume ?? null,
      cost_price: null,
      selling_price: si.shot_price !== undefined ? String(si.shot_price) : null,
      quantity_moved: -Math.abs(Number(si.quantity) || 0),
      is_shot: true,
    }));

    const items = [...bottleItems, ...shotItemsMapped];

    // Try compute subtotal from item selling prices when available
    let subtotalFromItems = 0;
    let computedFromItems = false;
    for (const it of items) {
      if (it.selling_price !== null && it.selling_price !== undefined) {
        const price = Number(it.selling_price);
        if (!Number.isNaN(price)) {
          subtotalFromItems += price * Math.abs(it.quantity_moved ?? 0);
          computedFromItems = true;
        }
      }
    }

    const taxVal = bill.tax !== undefined && bill.tax !== null ? String(bill.tax) : '0';
    const totalVal = bill.total !== undefined && bill.total !== null ? String(bill.total) : '0';
    const bottleReturnTotalVal = bill.bottle_return_total !== undefined && bill.bottle_return_total !== null ? String(bill.bottle_return_total) : '0.00';
    const bottleReturns = (bill.bottleReturns || []).map((br: any) => ({
      id: br.id,
      productId: br.productId,
      productName: br.product?.name ?? null,
      quantity: br.quantity,
      unit_return_price: String(br.unit_return_price ?? '0'),
      total_return: String(br.total_return ?? '0'),
    }));

    const subtotalVal = computedFromItems ? subtotalFromItems.toFixed(2) : (() => {
      const t = Number(totalVal) || 0;
      const tx = Number(taxVal) || 0;
      const brt = Number(bottleReturnTotalVal) || 0;
      return (t - tx + brt).toFixed(2);
    })();

    // Build the response shape the frontend expects
    const response = {
      id: bill.id,
      dateTime: bill.date instanceof Date ? bill.date.toISOString() : String(bill.date),
      PaymentMethod: bill.payment_method,
      customer: bill.customer_name ?? null,
      creditNote: bill.credit_note ?? null,
      Items: items,
      BottleReturns: bottleReturns,
      BottleReturnTotal: bottleReturnTotalVal,
      Subtotal: subtotalVal,
      Tax: taxVal,
      Total: totalVal,
    };

    // Return normalized BillDTO for backward compatibility, but attach _detailed if needed — here we return the normal DTO
    return {
      id: bill.id,
      bill_number: bill.bill_number,
      date: bill.date instanceof Date ? bill.date.toISOString() : String(bill.date),
      payment_method: bill.payment_method,
      customer_name: bill.customer_name ?? null,
      total: totalVal,
      cashier_name: bill.cashier_name,
      item_count: bill.item_count,
      credit_note: bill.credit_note ?? null,
      cash_given: bill.cash_given !== undefined && bill.cash_given !== null ? String(bill.cash_given) : '0',
      balance_given: bill.balance_given !== undefined && bill.balance_given !== null ? String(bill.balance_given) : '0',
      tax: bill.tax !== undefined && bill.tax !== null ? String(bill.tax) : null,
      bottle_return_total: bottleReturnTotalVal,
      bottleReturns,
      createdAt: bill.createdAt instanceof Date ? bill.createdAt.toISOString() : String(bill.createdAt),
      updatedAt: bill.updatedAt instanceof Date ? bill.updatedAt.toISOString() : String(bill.updatedAt),
      // NOTE: attach a non-typed helper field to carry the detailed view for handlers that expect it
      // @ts-ignore
      _detailed: response,
    } as any;
  }

  async listBills(query: BillListQuery = {}): Promise<PaginatedResult<BillDTO> & { card: CardSummary }> {
    const page = query.page && query.page > 0 ? query.page : 1;
    const pageSize = query.pageSize && query.pageSize > 0 ? Math.min(query.pageSize, 100) : 10;
    const where: any = {};

    // billNo exact or partial match
    if (query.billNo) {
      where.bill_number = { contains: query.billNo, mode: 'insensitive' };
    }

    // search fallback (search bill number and customer name)
    if (query.search) {
      where.OR = where.OR || [];
      where.OR.push({ bill_number: { contains: query.search, mode: 'insensitive' } });
      where.OR.push({ customer_name: { contains: query.search, mode: 'insensitive' } });
    }

    // payment method
    if (query.paymentMethod) {
      where.payment_method = { equals: query.paymentMethod, mode: 'insensitive' };
    }

    // date filters
    if (query.today) {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const end = new Date();
      end.setHours(23, 59, 59, 999);
      where.date = { gte: start, lte: end };
    } else {
      if (query.dateFrom) {
        const from = new Date(query.dateFrom);
        if (!isNaN(from.getTime())) {
          from.setHours(0, 0, 0, 0);
          where.date = { ...where.date, gte: from };
        }
      }
      if (query.dateTo) {
        const to = new Date(query.dateTo);
        if (!isNaN(to.getTime())) {
          to.setHours(23, 59, 59, 999);
          where.date = { ...where.date, lte: to };
        }
      }
    }

    // Fetch total count, paginated items, and card summary aggregates across all matching bills
    const [total, items, groupedByPayment] = await Promise.all([
      (prisma as any).bill.count({ where }),
      (prisma as any).bill.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      (prisma as any).bill.groupBy({
        by: ['payment_method'],
        where,
        _count: { _all: true },
        _sum: { total: true },
      }),
    ]);

    let totalRevenueNum = 0;
    let cashSum = 0;
    let cardSum = 0;
    let creditSum = 0;
    let cashBills = 0;
    let cardBills = 0;
    let creditBills = 0;

    for (const row of (groupedByPayment as any[]) || []) {
      const method = String(row.payment_method || '').toUpperCase();
      const count = Number(row._count?._all ?? 0);
      const sum = Number(row._sum?.total ?? 0);

      totalRevenueNum += sum;
      if (method === 'CASH') {
        cashSum += sum;
        cashBills += count;
      } else if (method === 'CARD') {
        cardSum += sum;
        cardBills += count;
      } else if (method === 'CREDIT') {
        creditSum += sum;
        creditBills += count;
      }
    }

    const cardSummary: CardSummary = {
      totalBills: total,
      totalRevenue: totalRevenueNum.toFixed(2),
      cash: cashSum.toFixed(2),
      card: cardSum.toFixed(2),
      credit: creditSum.toFixed(2),
      cashBills,
      cardBills,
      creditBills,
    };

    // Normalize items to DTO shape
    const data = (items as any[]).map((b) => ({
      id: b.id,
      bill_number: b.bill_number,
      date: b.date instanceof Date ? b.date.toISOString() : String(b.date),
      payment_method: b.payment_method,
      customer_name: b.customer_name ?? null,
      total: b.total !== undefined && b.total !== null ? String(b.total) : '0',
      cashier_name: b.cashier_name,
      item_count: b.item_count,
      credit_note: b.credit_note ?? null,
      cash_given: b.cash_given !== undefined && b.cash_given !== null ? String(b.cash_given) : '0',
      balance_given: b.balance_given !== undefined && b.balance_given !== null ? String(b.balance_given) : '0',
      tax: b.tax !== undefined && b.tax !== null ? String(b.tax) : null,
      bottle_return_total: b.bottle_return_total !== undefined && b.bottle_return_total !== null ? String(b.bottle_return_total) : '0.00',
      createdAt: b.createdAt instanceof Date ? b.createdAt.toISOString() : String(b.createdAt),
      updatedAt: b.updatedAt instanceof Date ? b.updatedAt.toISOString() : String(b.updatedAt),
    })) as BillDTO[];

    return { data, page, pageSize, limit: pageSize, total, card: cardSummary } as any;
  }

  async updatePayment(id: string, input: {
    payment_method?: 'CASH' | 'CARD' | 'CREDIT' | 'OTHER' | string;
    cash_given?: number | string | null;
    balance_given?: number | string | null;
    credit_note?: string | null;
    customer_name?: string | null;
    tax?: number | string | null;
    total?: number | string | null;
  }): Promise<BillDTO | null> {
    const updated = await (prisma as any).bill.update({
      where: { id },
      data: {
        payment_method: input.payment_method ?? undefined,
        cash_given: input.cash_given !== undefined ? (input.cash_given === null ? null : (typeof input.cash_given === 'number' ? input.cash_given : Number(input.cash_given))) : undefined,
        balance_given: input.balance_given !== undefined ? (input.balance_given === null ? null : (typeof input.balance_given === 'number' ? input.balance_given : Number(input.balance_given))) : undefined,
        credit_note: input.credit_note !== undefined ? input.credit_note : undefined,
        customer_name: input.customer_name !== undefined ? input.customer_name : undefined,
        tax: input.tax !== undefined ? (input.tax === null ? null : (typeof input.tax === 'number' ? input.tax : Number(input.tax))) : undefined,
        total: input.total !== undefined ? (input.total === null ? null : (typeof input.total === 'number' ? input.total : Number(input.total))) : undefined,
      },
    }).catch(() => null);
    if (!updated) return null;
    return {
      id: updated.id,
      bill_number: updated.bill_number,
      date: updated.date instanceof Date ? updated.date.toISOString() : String(updated.date),
      payment_method: updated.payment_method,
      customer_name: updated.customer_name ?? null,
      total: updated.total !== undefined && updated.total !== null ? String(updated.total) : '0',
      cashier_name: updated.cashier_name,
      item_count: updated.item_count,
      credit_note: updated.credit_note ?? null,
      cash_given: updated.cash_given !== undefined && updated.cash_given !== null ? String(updated.cash_given) : '0',
      balance_given: updated.balance_given !== undefined && updated.balance_given !== null ? String(updated.balance_given) : '0',
      tax: updated.tax !== undefined && updated.tax !== null ? String(updated.tax) : null,
      createdAt: updated.createdAt instanceof Date ? updated.createdAt.toISOString() : String(updated.createdAt),
      updatedAt: updated.updatedAt instanceof Date ? updated.updatedAt.toISOString() : String(updated.updatedAt),
    } as BillDTO;
  }

  async listBottleReturns(query: {
    today?: boolean;
    dateFrom?: string;
    dateTo?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  } = {}) {
    const page = query.page && query.page > 0 ? query.page : 1;
    const pageSize = query.pageSize && query.pageSize > 0 ? Math.min(query.pageSize, 100) : 10;

    const billWhere: any = {};
    if (query.today) {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const end = new Date();
      end.setHours(23, 59, 59, 999);
      billWhere.date = { gte: start, lte: end };
    } else {
      if (query.dateFrom) {
        const from = new Date(query.dateFrom);
        if (!isNaN(from.getTime())) {
          from.setHours(0, 0, 0, 0);
          billWhere.date = { ...billWhere.date, gte: from };
        }
      }
      if (query.dateTo) {
        const to = new Date(query.dateTo);
        if (!isNaN(to.getTime())) {
          to.setHours(23, 59, 59, 999);
          billWhere.date = { ...billWhere.date, lte: to };
        }
      }
    }

    const where: any = {};
    if (Object.keys(billWhere).length > 0) {
      where.bill = billWhere;
    }
    if (query.search && query.search.trim()) {
      const s = query.search.trim();
      where.OR = [
        { product: { name: { contains: s, mode: 'insensitive' } } },
        { bill: { bill_number: { contains: s, mode: 'insensitive' } } },
        { bill: { customer_name: { contains: s, mode: 'insensitive' } } },
      ];
    }

    const [totalRecords, rows, aggregates, distinctProducts] = await Promise.all([
      (prisma as any).bottleReturn.count({ where }),
      (prisma as any).bottleReturn.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: [{ bill: { date: 'desc' } }, { createdAt: 'desc' }],
        include: {
          bill: {
            select: {
              id: true,
              bill_number: true,
              date: true,
              cashier_name: true,
              customer_name: true,
              payment_method: true,
            },
          },
          product: {
            select: {
              id: true,
              name: true,
              litres: true,
              bottle_volume: true,
              return_bottle_price: true,
            },
          },
        },
      }),
      (prisma as any).bottleReturn.aggregate({
        where,
        _sum: { quantity: true, total_return: true },
      }),
      (prisma as any).bottleReturn.findMany({
        where,
        distinct: ['productId'],
        select: { productId: true },
      }),
    ]);

    const data = (rows || []).map((r: any) => ({
      id: r.id,
      billId: r.billId,
      billNumber: r.bill?.bill_number ?? '-',
      billDate: r.bill?.date instanceof Date ? r.bill.date.toISOString() : String(r.bill?.date ?? r.createdAt),
      cashierName: r.bill?.cashier_name ?? '-',
      customerName: r.bill?.customer_name ?? null,
      paymentMethod: r.bill?.payment_method ?? 'CASH',
      productId: r.productId,
      productName: r.product?.name ?? 'Unknown',
      bottleSize:
        r.product?.litres !== undefined && r.product?.bottle_volume
          ? `${String(r.product.litres)} ${String(r.product.bottle_volume).toLowerCase()}`
          : null,
      quantity: Number(r.quantity ?? 0),
      unitReturnPrice: String(r.unit_return_price ?? '0.00'),
      defaultReturnPrice: String(r.product?.return_bottle_price ?? '0.00'),
      totalReturn: String(r.total_return ?? '0.00'),
    }));

    return {
      data,
      summary: {
        totalRecords,
        totalBottles: Number(aggregates?._sum?.quantity ?? 0),
        totalRefundAmount: Number(aggregates?._sum?.total_return ?? 0).toFixed(2),
        uniqueProducts: (distinctProducts || []).length,
      },
      pagination: {
        currentPage: page,
        pageSize,
        totalRecords,
        totalPages: Math.max(1, Math.ceil(totalRecords / pageSize)),
      },
    };
  }
}

export const billService = new BillService();
