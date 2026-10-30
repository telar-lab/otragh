import { apiDelete, apiGet, apiGetWithMeta, apiPatch, apiPost, ensureCsrfCookie } from './client';
import type { Customer } from '../types';
import { formatNumericIdentifier, formatOrderDateTime } from '../utils';

export interface ApiAdminCustomer {
  id: number;
  name: string | null;
  phone: string;
  membership_code: string;
  customer_code: string;
  customer_code_is_manual?: boolean;
  birth_date: string | null;
  gender?: 'male' | 'female' | null;
  notes?: string | null;
  created_by_admin: boolean;
  is_claimed?: boolean;
  claimed_at: string | null;
  total_orders: number;
  total_spent: number;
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
  return {
    id: String(c.id),
    name: c.name ?? '',
    phone: c.phone,
    address: primary?.address_line ?? '',
    addresses: c.addresses?.map((a) => a.address_line) ?? (primary ? [primary.address_line] : []),
    joinDate: formatOrderDateTime(c.created_at ?? c.claimed_at) || c.created_at || c.claimed_at || '',
    totalOrders: c.total_orders,
    totalSpent: c.total_spent,
    membershipCode: formatNumericIdentifier(c.membership_code),
    customerCode: formatNumericIdentifier(c.customer_code),
    customerCodeIsManual: Boolean(c.customer_code_is_manual),
    birthDate: c.birth_date ?? undefined,
    gender: c.gender ?? undefined,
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
}): Promise<{ customers: Customer[]; meta: PageMeta }> {
  await ensureCsrfCookie();
  const { data, meta } = await apiGetWithMeta<ApiAdminCustomer[]>(
    `/api/v1/admin/customers${toQuery({
      search: params?.search,
      segment: params?.segment === 'all' ? undefined : params?.segment,
      include_archived: params?.include_archived ? '1' : undefined,
      page: params?.page,
      per_page: params?.per_page ?? 50,
      sort: params?.sort,
      direction: params?.direction,
    })}`,
  );
  return {
    customers: data.map(mapAdminCustomer),
    meta: {
      page: Number(meta.page ?? 1),
      per_page: Number(meta.per_page ?? 50),
      total: Number(meta.total ?? data.length),
      last_page: Number(meta.last_page ?? 1),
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
    notes: input.notes ?? null,
  };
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
    notes: input.notes,
  };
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
