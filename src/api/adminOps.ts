import { apiGet, apiGetWithMeta, apiPost, ensureCsrfCookie } from './client';
import type { SMSCampaign } from '../types';

export interface AdminDashboardData {
  range: { from: string; to: string };
  sales: {
    total_amount: number;
    orders_count: number;
    average_ticket: number;
  };
  payments: { paid_amount: number };
  customers: { new_count: number };
  top_items: Array<{ name: string; quantity: number; revenue: number }>;
}

export interface ApiSmsCampaign {
  id: number;
  title: string;
  message: string | null;
  segment: string;
  status: string;
  scheduled_at: string | null;
  estimated_recipients: number;
  sent_count: number;
  failed_count: number;
  cancelled_at: string | null;
  created_at: string | null;
  version: number;
}

function mapSmsStatus(status: string): SMSCampaign['status'] {
  if (status === 'queued' || status === 'sending') return 'pending';
  return 'sent';
}

export function mapSmsCampaign(c: ApiSmsCampaign): SMSCampaign {
  const segment = c.segment;
  let targetGroup: SMSCampaign['targetGroup'] = 'all';
  if (segment === 'inactive' || segment === 'churn' || segment === 'loyal' || segment === 'birthday_today') {
    targetGroup = segment;
  }
  return {
    id: String(c.id),
    title: c.title,
    message: c.message ?? '',
    recipientCount: c.sent_count || c.estimated_recipients || 0,
    targetGroup,
    sentAt: c.created_at ?? '',
    status: mapSmsStatus(c.status),
  };
}

export async function fetchAdminDashboard(range?: string): Promise<AdminDashboardData> {
  await ensureCsrfCookie();
  const suffix = range ? `?range=${encodeURIComponent(range)}` : '';
  return apiGet<AdminDashboardData>(`/api/v1/admin/dashboard${suffix}`);
}

export async function fetchSmsCampaigns(params?: {
  page?: number;
  per_page?: number;
}): Promise<{ campaigns: SMSCampaign[]; total: number }> {
  await ensureCsrfCookie();
  const q = new URLSearchParams();
  if (params?.page) q.set('page', String(params.page));
  q.set('per_page', String(params?.per_page ?? 50));
  const suffix = q.toString() ? `?${q}` : '';
  const { data, meta } = await apiGetWithMeta<ApiSmsCampaign[]>(`/api/v1/admin/sms/campaigns${suffix}`);
  return {
    campaigns: data.map(mapSmsCampaign),
    total: Number(meta.total ?? data.length),
  };
}

export async function createSmsCampaign(input: {
  title: string;
  message: string;
  segment: 'all' | 'birthday_today' | 'inactive' | 'churn';
  dry_run?: boolean;
  idempotencyKey: string;
}): Promise<SMSCampaign> {
  await ensureCsrfCookie();
  const { idempotencyKey, ...body } = input;
  const data = await apiPost<ApiSmsCampaign>('/api/v1/admin/sms/campaigns', body, {
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  return mapSmsCampaign(data);
}

export async function cancelSmsCampaign(id: string | number, reason?: string): Promise<SMSCampaign> {
  await ensureCsrfCookie();
  const data = await apiPost<ApiSmsCampaign>(`/api/v1/admin/sms/campaigns/${id}/cancel`, {
    reason: reason ?? 'cancelled_by_admin',
  });
  return mapSmsCampaign(data);
}
