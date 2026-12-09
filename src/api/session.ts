import { apiGet, apiPost, ensureCsrfCookie, ApiError, withSessionTransition } from './client';
import type { ApiCustomer, ApiCustomerAddress, ApiUser } from './types';
import type { User } from '../types';
import { formatNumericIdentifier } from '../utils';

export interface MeResponse {
  user: ApiUser & { customer?: ApiCustomer | null };
  role: 'admin' | 'customer';
  customer?: ApiCustomer | null;
}

function primaryFromAddresses(addresses: ApiCustomerAddress[] | undefined): {
  address: string;
  addresses: string[] | undefined;
} {
  if (!Array.isArray(addresses) || addresses.length === 0) {
    return { address: '', addresses: undefined };
  }
  const preferred = addresses.find((row) => row.is_default) ?? addresses[0];
  return {
    address: preferred?.address_line?.trim() || '',
    addresses: addresses.map((row) => row.address_line).filter(Boolean),
  };
}

export function mapMeToUser(data: MeResponse): User {
  const customer = data.customer ?? data.user.customer ?? null;
  const phone = data.user.phone ?? customer?.phone ?? '';
  const fromCustomer = primaryFromAddresses(customer?.addresses);
  return {
    id: String(data.user.id),
    username: data.user.username ?? phone,
    name: data.user.name,
    phone,
    address: fromCustomer.address,
    addresses: fromCustomer.addresses,
    role: data.role,
    membershipCode: customer?.membership_code ? formatNumericIdentifier(customer.membership_code) : undefined,
    customerCode: customer?.customer_code ? formatNumericIdentifier(customer.customer_code) : undefined,
    birthDate: customer?.birth_date ?? undefined,
    gender: customer?.gender === 'male' || customer?.gender === 'female' ? customer.gender : undefined,
  };
}

async function hydrateCustomerAddresses(user: User, allowDuringTransition = false): Promise<User> {
  if (user.role !== 'customer' || user.address.trim()) {
    return user;
  }
  try {
    const addresses = await apiGet<ApiCustomerAddress[]>('/api/v1/customer/addresses', undefined, allowDuringTransition);
    const mapped = primaryFromAddresses(addresses);
    if (!mapped.address) {
      return user;
    }
    return {
      ...user,
      address: mapped.address,
      addresses: mapped.addresses,
    };
  } catch {
    return user;
  }
}

function clearCachedAdminMarker(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem('otragh_admin_session');
  } catch {
    // Storage is optional; the server remains the source of truth.
  }
}

/**
 * The server is the sole authority for authentication. Only an explicit 401
 * means there is no authenticated session; authorization and transient errors
 * must remain distinguishable to callers.
 */
export async function fetchMe(allowDuringTransition = false): Promise<User | null> {
  await ensureCsrfCookie(false, allowDuringTransition);
  try {
    const data = await apiGet<MeResponse>('/api/v1/me', undefined, allowDuringTransition);
    return hydrateCustomerAddresses(mapMeToUser(data), allowDuringTransition);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      clearCachedAdminMarker();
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

  await withSessionTransition(async () => {
    await ensureCsrfCookie(false, true);
    try {
      await apiPost('/api/v1/auth/logout', undefined, undefined, true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        return;
      }
      throw err;
    }
  });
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
