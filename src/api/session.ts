import { apiGet, apiPost, ensureCsrfCookie, ApiError } from './client';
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

async function hydrateCustomerAddresses(user: User): Promise<User> {
  if (user.role !== 'customer' || user.address.trim()) {
    return user;
  }
  try {
    const addresses = await apiGet<ApiCustomerAddress[]>('/api/v1/customer/addresses');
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

export async function fetchMe(): Promise<User | null> {
  await ensureCsrfCookie();
  try {
    const data = await apiGet<MeResponse>('/api/v1/me');
    return hydrateCustomerAddresses(mapMeToUser(data));
  } catch (err) {
    // If the server explicitly responded with 401 or 403, the session is expired or invalid.
    // Purge stale local cache and return null so the user is cleanly prompted to log in.
    if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
      if (typeof window !== 'undefined') {
        try {
          localStorage.removeItem('otragh_admin_session');
        } catch {
          // ignore
        }
      }
      return null;
    }

    // Only fallback to local cached admin session for network/offline errors:
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('otragh_admin_session');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.role === 'admin') {
            return {
              id: 'admin',
              username: 'admin',
              name: parsed.name || 'مدیریت',
              phone: '',
              address: '',
              role: 'admin',
            };
          }
        }
      } catch {
        // ignore
      }
    }
    if (err instanceof ApiError) {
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
