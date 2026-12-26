import { apiGetWithMeta, apiPost, ensureCsrfCookie } from './client';
import { mapSnappFoodDiscount, type ApiSnappFoodDiscount, type PageMeta } from './adminOrders';
import type { SnappFoodDiscount } from '../types';

export interface DiscountCampaignTarget {
  mode: 'all' | 'filter' | 'selected';
  customer_ids?: number[];
  gender?: 'male' | 'female' | null;
  birthday_today?: boolean;
}

export interface DiscountCampaignPreview {
  count: number;
  customers: Array<{
    id: number;
    name: string | null;
    phone: string;
    birth_date: string | null;
    gender: string | null;
  }>;
}

export async function fetchAdminDiscountCodes(params?: {
  search?: string;
  status?: 'all' | 'active' | 'used' | 'expired';
  source?: 'all' | 'snappfood' | 'campaign';
  page?: number;
  per_page?: number;
}): Promise<{ discounts: SnappFoodDiscount[]; meta: PageMeta }> {
  await ensureCsrfCookie();
  const q = new URLSearchParams();
  if (params?.search) q.set('search', params.search);
  if (params?.status && params.status !== 'all') q.set('status', params.status);
  if (params?.source && params.source !== 'all') q.set('source', params.source);
  if (params?.page) q.set('page', String(params.page));
  q.set('per_page', String(params?.per_page ?? 50));
  const { data, meta } = await apiGetWithMeta<ApiSnappFoodDiscount[]>(
    `/api/v1/admin/discount-codes?${q.toString()}`,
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

export async function previewDiscountCampaign(
  target: DiscountCampaignTarget,
): Promise<DiscountCampaignPreview> {
  await ensureCsrfCookie();
  return apiPost<DiscountCampaignPreview>('/api/v1/admin/discount-codes/campaign-preview', { target });
}

export async function launchDiscountCampaign(input: {
  title: string;
  type: 'percent' | 'fixed';
  value: number;
  valid_days: number;
  message: string;
  target: DiscountCampaignTarget;
  idempotencyKey: string;
}): Promise<{ couponsCount: number; campaignTitle: string }> {
  await ensureCsrfCookie();
  const { idempotencyKey, ...body } = input;
  const data = await apiPost<{
    campaign: { id: number; title: string; estimated_recipients: number };
    coupons_count: number;
  }>('/api/v1/admin/discount-codes/campaigns', body, {
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  return {
    couponsCount: Number(data.coupons_count ?? 0),
    campaignTitle: data.campaign?.title ?? input.title,
  };
}
