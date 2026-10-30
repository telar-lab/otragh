import { apiGet, apiPost, ensureCsrfCookie, ApiError } from './client';
import type { ApiCustomer, ApiUser } from './types';
import type { User } from '../types';
import { formatNumericIdentifier } from '../utils';

export interface MeResponse {
  user: ApiUser & { customer?: ApiCustomer | null };
  role: 'admin' | 'customer';
  customer?: ApiCustomer | null;
}

export function mapMeToUser(data: MeResponse): User {
  const customer = data.customer ?? data.user.customer ?? null;
  const phone = data.user.phone ?? customer?.phone ?? '';
  const addresses = customer?.addresses;
  const preferred = Array.isArray(addresses)
    ? (addresses.find((row) => row.is_default) ?? addresses[0])
    : undefined;
  const address = preferred?.address_line?.trim() || '';
  return {
    id: String(data.user.id),
    username: data.user.username ?? phone,
    name: data.user.name,
    phone,
    address,
    addresses: Array.isArray(addresses)
      ? addresses.map((row) => row.address_line).filter(Boolean)
      : undefined,
    role: data.role,
    membershipCode: customer?.membership_code ? formatNumericIdentifier(customer.membership_code) : undefined,
    customerCode: customer?.customer_code ? formatNumericIdentifier(customer.customer_code) : undefined,
    birthDate: customer?.birth_date ?? undefined,
    gender: customer?.gender === 'male' || customer?.gender === 'female' ? customer.gender : undefined,
  };
}

export async function fetchMe(): Promise<User | null> {
  await ensureCsrfCookie();
  try {
    const data = await apiGet<MeResponse>('/api/v1/me');
    return mapMeToUser(data);
  } catch (err) {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('otragh_admin_session');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.role === 'admin') {
            return parsed;
          }
        }
      } catch {
        // ignore
      }
    }
    if (err instanceof ApiError && (err.status === 401 || err.status === 403 || err.status === 500)) {
      return null;
    }
    throw err;
  }
}

export async function logout(): Promise<void> {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem('otragh_admin_session');
    } catch {
      // ignore
    }
  }
  await ensureCsrfCookie();
  try {
    await apiPost('/api/v1/auth/logout');
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      return;
    }
    throw err;
  }
}

export const LEGACY_STORAGE_KEYS = [
  'beryoon_db_version',
  'beryoon_categories',
  'beryoon_menu',
  'pachini_customers',
  'beryoon_customers',
  'beryoon_orders',
  'beryoon_settings',
  'pachini_current_user',
  'beryoon_current_user',
  'pachini_users',
  'beryoon_users',
  'beryoon_next_customer_code',
  'beryoon_next_order_number',
] as const;

export function purgeLegacyLocalStorage(): void {
  if (typeof window === 'undefined') return;
  for (const key of LEGACY_STORAGE_KEYS) {
    localStorage.removeItem(key);
  }
}
