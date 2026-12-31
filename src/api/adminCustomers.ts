import { apiDelete, apiGet, apiGetWithMeta, apiPatch, apiPost, ensureCsrfCookie } from './client';
import type { Customer } from '../types';
import { formatNumericIdentifier, formatOrderDateTime } from '../utils';

import { SNAPFOOD_CUSTOMER_FIELDS_ENABLED } from '../config/features';

export interface ApiAdminCustomer {
  id: number;
  name: string | null;
  phone: string;
  membership_code: string;
  customer_code: string;
  customer_code_is_manual?: boolean;
  sms_marketing_consent_at?: string | null;
  sms_marketing_opt_out_at?: string | null;
  sms_marketing_consent_source?: string | null;
  sms_marketing_consent_is_current?: boolean;
  birth_date: string | null;
  gender?: 'male' | 'female' | null;
  notes?: string | null;
  source?: string | null;
  customer_source?: string | null;
  is_snappfood?: boolean;
  created_by_admin: boolean;
  is_claimed?: boolean;
  claimed_at: string | null;
  total_orders: number;
  total_spent: number;
  last_purchase_at?: string | null;
  is_churn_risk?: boolean;
  financial_summary?: {
    currency: string;
    order_count: number;
    order_value: number;
    paid_amount: number;
    outstanding_amount: number;
    legacy_pos_unreconciled_amount: number;
    legacy_online_unreconciled_amount: number;
    legacy_unreconciled_amount: number;
    aging?: {
      age_0_30: number;
      age_31_60: number;
      age_61_90: number;
      over_90: number;
    };
  };
  archived_at?: string | null;
  version: number;
  created_at?: string | null;
  addresses?: Array<{
    id: number;
    label: string;
    recipient_name: string;
    recipient_phone: string;
    address_line: string;
    postal_code: string | null;
    is_default: boolean;
  }>;
}

export interface PageMeta {
  page: number;
  per_page: number;
  total: number;
  last_page: number;
}

export type CustomerSegment = 'all' | 'birthday_today' | 'inactive' | 'churn';

export function mapAdminCustomer(c: ApiAdminCustomer): Customer {
  const primary = c.addresses?.find((a) => a.is_default) ?? c.addresses?.[0];
  const customerSource = c.customer_source ?? c.source ?? undefined;
  const isSnappfood = customerSource !== undefined && customerSource !== null
    ? customerSource === 'snappfood'
    : undefined;

  return {
    id: String(c.id),
    name: c.name ?? '',
    phone: c.phone,
    address: primary?.address_line ?? '',
    addresses: c.addresses?.map((a) => a.address_line) ?? (primary ? [primary.address_line] : []),
    joinDate: formatOrderDateTime(c.created_at ?? c.claimed_at) || c.created_at || c.claimed_at || '',
    totalOrders: c.total_orders,
    totalSpent: c.total_spent,
    lastPurchaseAt: c.last_purchase_at ?? null,
    isChurnRisk: Boolean(c.is_churn_risk),
    archivedAt: c.archived_at ?? null,
    financialSummary: c.financial_summary ? {
      currency: c.financial_summary.currency,
      orderCount: c.financial_summary.order_count,
      orderValue: c.financial_summary.order_value,
      paidAmount: c.financial_summary.paid_amount,
      outstandingAmount: c.financial_summary.outstanding_amount,
      legacyPosUnreconciledAmount: c.financial_summary.legacy_pos_unreconciled_amount,
      legacyOnlineUnreconciledAmount: c.financial_summary.legacy_online_unreconciled_amount,
      legacyUnreconciledAmount: c.financial_summary.legacy_unreconciled_amount,
      ...(c.financial_summary.aging ? { aging: c.financial_summary.aging } : {}),
    } : undefined,
    membershipCode: formatNumericIdentifier(c.membership_code),
    customerCode: formatNumericIdentifier(c.customer_code),
    customerCodeIsManual: Boolean(c.customer_code_is_manual),
    smsMarketingConsentAt: c.sms_marketing_consent_at ?? null,
    smsMarketingOptOutAt: c.sms_marketing_opt_out_at ?? null,
    smsMarketingConsentSource: c.sms_marketing_consent_source ?? null,
    smsMarketingConsentIsCurrent: Boolean(c.sms_marketing_consent_is_current),
    birthDate: c.birth_date ?? undefined,
    gender: c.gender ?? undefined,
    notes: c.notes ? c.notes : undefined,
    source: customerSource,
    isSnappfood,
    version: c.version,
  };
}

function toQuery(params: Record<string, string | number | boolean | undefined>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === '') continue;
    q.set(k, String(v));
  }
  const s = q.toString();
  return s ? `?${s}` : '';
}

export async function fetchAdminCustomers(params?: {
  search?: string;
  segment?: CustomerSegment;
  include_archived?: boolean;
  page?: number;
  per_page?: number;
  sort?: string;
  direction?: 'asc' | 'desc';
  signal?: AbortSignal;
}): Promise<{ customers: Customer[]; meta: PageMeta }> {
  await ensureCsrfCookie();
  const requestedPerPage = params?.per_page ?? 50;
  const { data, meta } = await apiGetWithMeta<ApiAdminCustomer[]>(
    `/api/v1/admin/customers${toQuery({
      search: params?.search,
      segment: params?.segment === 'all' ? undefined : params?.segment,
      include_archived: params?.include_archived ? '1' : undefined,
      page: params?.page,
      per_page: requestedPerPage,
      sort: params?.sort,
      direction: params?.direction,
    })}`,
    params?.signal ? { signal: params.signal } : undefined,
  );
  const reportedPerPage = Number(meta.per_page ?? (meta as any).perPage ?? requestedPerPage);
  const reportedTotal = Number(
    meta.total ??
    (meta as any).count ??
    (meta as any).total_count ??
    data.length
  );
  const computedLastPage = Number(
    meta.last_page ??
    (meta as any).lastPage ??
    (reportedTotal > 0 && reportedPerPage > 0 ? Math.ceil(reportedTotal / reportedPerPage) : 1)
  );

  return {
    customers: data.map(mapAdminCustomer),
    meta: {
      page: Number(meta.page ?? (meta as any).current_page ?? 1),
      per_page: reportedPerPage,
      total: reportedTotal,
      last_page: Math.max(1, computedLastPage),
    },
  };
}

export async function createAdminCustomer(input: {
  name: string;
  phone: string;
  birth_date?: string | null;
  gender?: 'male' | 'female' | null;
  customer_code?: string | null;
  notes?: string | null;
  is_snappfood?: boolean;
  customer_source?: string | null;
  address?: {
    label?: string;
    recipient_name: string;
    recipient_phone: string;
    address_line: string;
  };
}): Promise<Customer> {
  await ensureCsrfCookie();
  const body: Record<string, unknown> = {
    name: input.name,
    phone: input.phone,
    birth_date: input.birth_date ?? null,
    gender: input.gender ?? null,
  };
  if (SNAPFOOD_CUSTOMER_FIELDS_ENABLED) {
    if (input.notes !== undefined && input.notes !== null) {
      body.notes = input.notes.trim() || null;
    }
    if (input.customer_source !== undefined && input.customer_source !== null) {
      body.customer_source = input.customer_source;
    } else if (input.is_snappfood !== undefined) {
      body.customer_source = input.is_snappfood ? 'snappfood' : 'direct';
    }
  }
  if (input.customer_code) {
    body.customer_code = input.customer_code;
  }
  if (input.address) {
    body.address = {
      label: input.address.label ?? 'منزل',
      recipient_name: input.address.recipient_name,
      recipient_phone: input.address.recipient_phone,
      address_line: input.address.address_line,
    };
  }
  const data = await apiPost<ApiAdminCustomer>('/api/v1/admin/customers', body);
  return mapAdminCustomer(data);
}

export async function updateAdminCustomer(
  id: string | number,
  input: {
    version: number;
    name?: string;
    phone?: string;
    birth_date?: string | null;
    gender?: 'male' | 'female' | null;
    customer_code?: string | null;
    notes?: string | null;
    is_snappfood?: boolean;
    customer_source?: string | null;
    address?: {
      label?: string;
      recipient_name?: string;
      recipient_phone?: string;
      address_line: string;
    };
  },
): Promise<Customer> {
  await ensureCsrfCookie();
  const body: Record<string, unknown> = {
    version: input.version,
    name: input.name,
    phone: input.phone,
    birth_date: input.birth_date,
    gender: input.gender,
    customer_code: input.customer_code,
  };
  if (SNAPFOOD_CUSTOMER_FIELDS_ENABLED) {
    if (input.notes !== undefined) {
      body.notes = input.notes ? input.notes.trim() : null;
    }
    if (input.customer_source !== undefined && input.customer_source !== null) {
      body.customer_source = input.customer_source;
    } else if (input.is_snappfood !== undefined) {
      body.customer_source = input.is_snappfood ? 'snappfood' : 'direct';
    }
  }
  if (input.address?.address_line?.trim()) {
    body.address = {
      label: input.address.label ?? 'منزل',
      recipient_name: input.address.recipient_name,
      recipient_phone: input.address.recipient_phone,
      address_line: input.address.address_line.trim(),
    };
  }
  const data = await apiPatch<ApiAdminCustomer>(`/api/v1/admin/customers/${id}`, body);
  return mapAdminCustomer(data);
}

export async function archiveAdminCustomer(
  id: string | number,
  version: number,
  reason: string,
): Promise<Customer> {
  await ensureCsrfCookie();
  const data = await apiDelete<{ archived: boolean; customer: ApiAdminCustomer }>(
    `/api/v1/admin/customers/${id}`,
    { version, reason },
  );
  return mapAdminCustomer(data.customer);
}

export async function fetchAdminCustomer(id: string | number): Promise<Customer> {
  await ensureCsrfCookie();
  const data = await apiGet<ApiAdminCustomer>(`/api/v1/admin/customers/${id}`);
  return mapAdminCustomer(data);
}
