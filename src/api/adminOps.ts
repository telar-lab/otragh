import { apiGet, apiGetWithMeta, apiPost, ensureCsrfCookie } from './client';
import type { SMSCampaign, SmsDelivery } from '../types';

export interface AdminDashboardData {
  range: { from: string; to: string };
  sales: {
    total_amount: number;
    completed_total_amount?: number;
    orders_count: number;
    average_ticket: number;
  };
  orders?: {
    completed_count?: number;
    pending_count?: number;
  };
  payments: {
    paid_amount: number;
    by_method?: Record<string, number>;
  };
  receivables?: {
    open_amount?: number;
    legacy_unreconciled_amount?: number;
  };
  customers: { new_count: number };
  top_items: Array<{ name: string; quantity: number; revenue: number; unit?: string }>;
}

export type SmsCampaignSegment = 'all' | 'birthday_today' | 'inactive' | 'churn' | 'loyal';

export interface ApiSmsCampaign {
  id: number;
  title: string;
  message: string | null;
  segment: string;
  status: string;
  scheduled_at: string | null;
  dry_run?: boolean;
  estimated_recipients: number;
  estimated_cost?: number;
  sent_count: number;
  failed_count: number;
  cancelled_at: string | null;
  created_at: string | null;
  version: number;
}

interface ApiSmsMessage {
  id: number;
  sms_campaign_id: number | null;
  normalized_phone: string;
  status: string;
  failure_reason: string | null;
  provider_message_id: string | null;
  sent_at: string | null;
}

function mapSmsStatus(c: ApiSmsCampaign): SMSCampaign['status'] {
  if (c.dry_run) return 'preview';
  if (c.status === 'queued' || c.status === 'sending') return 'pending';
  if (c.status === 'failed') return 'failed';
  if (c.status === 'cancelled') return 'cancelled';
  if (c.status === 'completed') return 'sent';
  return 'pending';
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
    recipientCount: c.estimated_recipients || c.sent_count || 0,
    estimatedCost: c.estimated_cost,
    sentCount: c.sent_count,
    failedCount: c.failed_count,
    targetGroup,
    sentAt: c.created_at ?? '',
    status: mapSmsStatus(c),
    dryRun: Boolean(c.dry_run),
  };
}

export function mapSmsDelivery(m: ApiSmsMessage): SmsDelivery {
  return {
    id: String(m.id),
    campaignId: String(m.sms_campaign_id ?? ''),
    phone: m.normalized_phone,
    status: m.status,
    failureReason: m.failure_reason,
    providerMessageId: m.provider_message_id,
    sentAt: m.sent_at,
  };
}

export async function fetchAdminDashboard(range?: string, from?: string, to?: string): Promise<AdminDashboardData> {
  await ensureCsrfCookie();
  const params = new URLSearchParams();
  if (range) params.set('range', range);
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const suffix = params.toString() ? `?${params.toString()}` : '';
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

export async function fetchSmsMessages(params: {
  campaignId: string | number;
  per_page?: number;
}): Promise<{ messages: SmsDelivery[]; total: number }> {
  await ensureCsrfCookie();
  const q = new URLSearchParams();
  q.set('campaign_id', String(params.campaignId));
  q.set('per_page', String(params.per_page ?? 50));
  const { data, meta } = await apiGetWithMeta<ApiSmsMessage[]>(`/api/v1/admin/sms/messages?${q}`);
  return {
    messages: data.map(mapSmsDelivery),
    total: Number(meta.total ?? data.length),
  };
}

export async function createSmsCampaign(input: {
  title: string;
  message: string;
  segment: SmsCampaignSegment;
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
