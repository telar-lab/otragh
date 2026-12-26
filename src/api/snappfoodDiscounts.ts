import { apiGet, apiGetWithMeta, ensureCsrfCookie } from './client';
import { mapSnappFoodDiscount, type ApiSnappFoodDiscount, type PageMeta } from './adminOrders';
import type { SnappFoodDiscount } from '../types';

export async function fetchAdminSnappFoodDiscounts(params?: {
  search?: string;
  status?: 'all' | 'active' | 'used' | 'expired';
  page?: number;
  per_page?: number;
}): Promise<{ discounts: SnappFoodDiscount[]; meta: PageMeta }> {
  await ensureCsrfCookie();
  const q = new URLSearchParams();
  if (params?.search) q.set('search', params.search);
  if (params?.status && params.status !== 'all') q.set('status', params.status);
  if (params?.page) q.set('page', String(params.page));
  q.set('per_page', String(params?.per_page ?? 50));
  const { data, meta } = await apiGetWithMeta<ApiSnappFoodDiscount[]>(
    `/api/v1/admin/snappfood-discounts?${q.toString()}`,
  );
  return {
    discounts: data.map(mapSnappFoodDiscount),
    meta: {
      page: Number(meta.page ?? 1),
      per_page: Number(meta.per_page ?? 50),
      total: Number(meta.total ?? data.length),
      last_page: Number(meta.last_page ?? 1),
    },
  };
}

export async function fetchCustomerActiveSnappFoodDiscount(
  customerId: string | number,
): Promise<SnappFoodDiscount | null> {
  await ensureCsrfCookie();
  const data = await apiGet<{ discount: ApiSnappFoodDiscount | null }>(
    `/api/v1/admin/customers/${customerId}/snappfood-discount`,
  );
  return data.discount ? mapSnappFoodDiscount(data.discount) : null;
}
