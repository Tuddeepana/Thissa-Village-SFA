import prisma from '../lib/prisma';
import {
  ProductCreateInput,
  ProductDTO,
  ProductUpdateInput,
  PaginationQuery,
  PaginatedResult,
} from '../types/product.types';

export const createProduct = async (payload: ProductCreateInput): Promise<ProductDTO> => {
  const created = await (prisma as any).$transaction(async (tx: any) => {
    const product = await tx.product.create({
      data: {
        name: payload.name,
        description: payload.description ?? null,
        barcode: payload.barcode ?? null,
        unit_type: payload.unit_type ?? null,
        product_type: payload.product_type ?? 'PURCHASE',
        cost_price: payload.cost_price,
        foreigner_price: payload.foreigner_price,
        local_price: payload.local_price,
        low_stock: payload.low_stock ?? null,
        categoryId: payload.categoryId,
      },
    });

    if (payload.initial_quantity && payload.initial_quantity > 0) {
      await tx.inventory.create({
        data: {
          product: { connect: { id: product.id } },
          quantity_moved: payload.initial_quantity,
          available_quantity: payload.initial_quantity,
        }
      });
    }

    return product;
  });
  return created;
};

export const getProductById = async (id: string): Promise<ProductDTO | null> => {
  const p = await (prisma as any).product.findFirst({ where: { id, deletedAt: null }, include: { category: { select: { name: true } } } });
  if (!p) return null;
  return { ...p, categoryName: p.category?.name ?? undefined, category: undefined } as ProductDTO;
};

export const listProducts = async (query: PaginationQuery): Promise<PaginatedResult<ProductDTO>> => {
  const useNoPagination = !!query.noPagination;
  const page = useNoPagination ? 1 : (query.page && query.page > 0 ? query.page : 1);
  const limit = query.limit && query.limit > 0 ? query.limit : 10;
  const skip = (page - 1) * limit;

  const searchTokens = (query.search ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const searchClauses = searchTokens.map((token) => ({
    OR: [
      { name: { contains: token, mode: 'insensitive' } },
      { barcode: { contains: token, mode: 'insensitive' } },
      { description: { contains: token, mode: 'insensitive' } },
      { unit_type: { contains: token, mode: 'insensitive' } },
    ],
  }));

  const where: any = {
    AND: [
      { deletedAt: null },
      ...searchClauses,
      query.categoryId ? { categoryId: query.categoryId } : {},
    ],
  };

  const [data, total] = await Promise.all([
    (prisma as any).product.findMany({
      where,
      skip: useNoPagination ? undefined : skip,
      take: useNoPagination ? undefined : limit,
      orderBy: useNoPagination ? { name: 'asc' } : { createdAt: 'desc' },
      include: { category: { select: { name: true } } },
    }),
    (prisma as any).product.count({ where }),
  ]);

  // Map to include categoryName in DTO
  const mapped = (data || []).map((p: any) => ({
    ...p,
    categoryName: p.category?.name ?? undefined,
    // remove nested category to avoid sending relation object
    category: undefined,
  }));

  return { data: mapped, page, limit: useNoPagination ? total : limit, total };
};

export const updateProduct = async (id: string, payload: ProductUpdateInput): Promise<ProductDTO> => {
  const updated = await (prisma as any).product.update({
    where: { id },
    data: {
      name: payload.name ?? undefined,
      description: payload.description ?? undefined,
      barcode: payload.barcode ?? undefined,
      unit_type: payload.unit_type ?? undefined,
      product_type: payload.product_type ?? undefined,
      cost_price: payload.cost_price ?? undefined,
      foreigner_price: payload.foreigner_price ?? undefined,
      local_price: payload.local_price ?? undefined,
      low_stock: payload.low_stock ?? undefined,
      categoryId: payload.categoryId ?? undefined,
    },
  });
  return updated;
};

export const deleteProduct = async (id: string): Promise<ProductDTO> => {
  const deleted = await (prisma as any).product.update({ 
    where: { id },
    data: { deletedAt: new Date() }
  });
  return deleted;
};
