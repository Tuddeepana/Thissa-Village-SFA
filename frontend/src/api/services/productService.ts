import api from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import { normalizePaginatedResponse } from '@/utils/pagination';
import type { ApiResponse } from '@/types/user.types';
import type { Product, CreateProductPayload, UpdateProductPayload, ProductListQuery, PaginatedResult } from '@/types/product.types';

export const productService = {
  async list(query: ProductListQuery = {}) {
    const res = await api.get<
      | PaginatedResult<Product>
      | ApiResponse<{
          items: Product[];
          page: number;
          limit: number;
          total: number;
          totalPages?: number;
        }>
    >(
      ENDPOINTS.products,
      { params: query, meta: { showLoader: 'local', loaderKey: 'products' } }
    );
    return normalizePaginatedResponse<Product>(res.data, query);
  },

  async getById(id: string) {
    const res = await api.get<ApiResponse<Product>>(`${ENDPOINTS.products}/${id}`);
    return (res.data as any).data ?? res.data;
  },

  async create(payload: CreateProductPayload) {
    const res = await api.post<ApiResponse<Product>>(ENDPOINTS.products, payload);
    return (res.data as any).data ?? res.data;
  },

  async update(id: string, payload: UpdateProductPayload) {
    const res = await api.put<ApiResponse<Product>>(`${ENDPOINTS.products}/${id}`, payload);
    return (res.data as any).data ?? res.data;
  },

  async delete(id: string) {
    const res = await api.delete<ApiResponse<Product>>(`${ENDPOINTS.products}/${id}`);
    return (res.data as any).data ?? res.data;
  },
};
