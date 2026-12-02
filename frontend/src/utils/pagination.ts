export interface NormalizedPaginatedResult<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface PaginationQueryHint {
  page?: number;
  limit?: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Normalizes paginated API responses across top-level (`{ data: T[], page, limit, total }`)
 * and nested (`{ data: { items: T[], page, limit, total } }`) backend envelopes.
 */
export function normalizePaginatedResponse<T>(
  response: unknown,
  query: PaginationQueryHint = {}
): NormalizedPaginatedResult<T> {
  const top = isRecord(response) ? response : undefined;
  const dataField = top?.data;
  const nested = isRecord(dataField) ? dataField : undefined;

  let items: T[] = [];
  if (Array.isArray(dataField)) {
    items = dataField as T[];
  } else if (Array.isArray(nested?.items)) {
    items = nested.items as T[];
  } else if (Array.isArray(nested?.data)) {
    items = nested.data as T[];
  } else if (Array.isArray(top?.items)) {
    items = top.items as T[];
  } else if (Array.isArray(response)) {
    items = response as T[];
  }

  const rawPage = top?.page ?? nested?.page ?? query.page ?? 1;
  const pageNum = Number(rawPage);
  const page = Number.isFinite(pageNum) && pageNum > 0 ? pageNum : 1;

  const rawLimit = top?.limit ?? nested?.limit ?? query.limit ?? (items.length || 10);
  const limitNum = Number(rawLimit);
  const limit = Number.isFinite(limitNum) && limitNum > 0 ? limitNum : 10;

  const rawTotal = top?.total ?? nested?.total ?? items.length;
  const totalNum = Number(rawTotal);
  const total = Number.isFinite(totalNum) && totalNum >= 0 ? totalNum : items.length;

  const rawTotalPages = top?.totalPages ?? nested?.totalPages;
  const totalPagesNum = Number(rawTotalPages);
  const totalPages =
    Number.isFinite(totalPagesNum) && totalPagesNum > 0
      ? totalPagesNum
      : Math.max(1, Math.ceil(total / limit));

  return {
    items,
    page,
    limit,
    total,
    totalPages,
  };
}
