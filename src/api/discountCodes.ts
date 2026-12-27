import { apiDelete, apiGet, apiGetWithMeta, apiPatch, apiPost, ensureCsrfCookie } from './client';
import { mapSnappFoodDiscount, type ApiSnappFoodDiscount, type PageMeta } from './adminOrders';
import type { SnappFoodDiscount } from '../types';

export type DiscountCampaignSegment = 'all' | 'birthday_today' | 'loyal' | 'inactive' | 'churn';

export interface DiscountCampaignTarget {
  mode: 'all' | 'filter' | 'selected';
  customer_ids?: number[];
  gender?: 'male' | 'female' | null;
  birthday_today?: boolean;
  segment?: DiscountCampaignSegment | null;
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

export interface MarketingTemplate {
  id: number;
  title: string;
  message: string;
  mode: 'coupon' | 'sms';
  discount_type: 'percent' | 'fixed' | null;
  discount_value: number | null;
  valid_days: number | null;
  segment: DiscountCampaignSegment | null;
  is_builtin: boolean;
  sort_order: number;
}

export interface AdminCouponValidation {
  valid: boolean;
  subtotal: number;
  discount_amount: number;
  rejection_reason: string | null;
  free_delivery: boolean;
  coupon: {
    code: string;
    type: string;
    value: number;
    label: string | null;
    source: string | null;
  } | null;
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
  include_coupon?: boolean;
  type?: 'percent' | 'fixed';
  value?: number;
  valid_days?: number;
  message: string;
  target: DiscountCampaignTarget;
  idempotencyKey: string;
}): Promise<{ couponsCount: number; campaignTitle: string; estimatedRecipients: number }> {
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
    estimatedRecipients: Number(data.campaign?.estimated_recipients ?? 0),
  };
}

export async function validateAdminCoupon(input: {
  code: string;
  customer_id: number;
  items: Array<{ menu_item_id: number; quantity: number }>;
}): Promise<AdminCouponValidation> {
  await ensureCsrfCookie();
  return apiPost<AdminCouponValidation>('/api/v1/admin/coupons/validate', input);
}

export async function fetchMarketingTemplates(): Promise<MarketingTemplate[]> {
  await ensureCsrfCookie();
  return apiGet<MarketingTemplate[]>('/api/v1/admin/discount-codes/templates');
}

export async function createMarketingTemplate(input: {
  title: string;
  message: string;
  mode: 'coupon' | 'sms';
  discount_type?: 'percent' | 'fixed' | null;
  discount_value?: number | null;
  valid_days?: number | null;
  segment?: DiscountCampaignSegment | null;
}): Promise<MarketingTemplate> {
  await ensureCsrfCookie();
  return apiPost<MarketingTemplate>('/api/v1/admin/discount-codes/templates', input);
}

export async function updateMarketingTemplate(
  id: number,
  input: Partial<{
    title: string;
    message: string;
    mode: 'coupon' | 'sms';
    discount_type: 'percent' | 'fixed' | null;
    discount_value: number | null;
    valid_days: number | null;
    segment: DiscountCampaignSegment | null;
  }>,
): Promise<MarketingTemplate> {
  await ensureCsrfCookie();
  return apiPatch<MarketingTemplate>(`/api/v1/admin/discount-codes/templates/${id}`, input);
}

export async function deleteMarketingTemplate(id: number): Promise<void> {
  await ensureCsrfCookie();
  await apiDelete<{ deleted: boolean }>(`/api/v1/admin/discount-codes/templates/${id}`);
}
