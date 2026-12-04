import { DEMO_MODE_ENABLED, getDemoAdminCredentials } from '../config/features';
import { ApiError, apiDelete, apiGet, apiGetWithMeta, apiPatch, apiPost, ensureCsrfCookie } from './client';
import { fetchMe } from './session';
import { mapApiCategory, mapApiMenuItem, mapApiStoreSettings } from './mappers';
import type { ApiMedia, ApiMenuCategory, ApiMenuItem, ApiStoreSettings, ApiUser } from './types';
import type { Category, MenuItem, StoreSettings, User } from '../types';

interface AdminLoginResponse {
  user: ApiUser;
  role: 'admin';
}

export async function offlineAdminLogin(username: string, password: string): Promise<User> {
  if (!DEMO_MODE_ENABLED) {
    throw new Error('ورود آفلاین در محیط عملیاتی غیرفعال است.');
  }

  const { phone: demoPhone, pass: demoPassword } = getDemoAdminCredentials();

  if (
    demoPhone &&
    demoPassword &&
    password.trim() === demoPassword &&
    (username.trim() === demoPhone || username.trim() === 'admin')
  ) {
    const fallbackUser: User = {
      id: 'demo-admin',
      username: demoPhone,
      name: 'مدیریت دمو',
      phone: demoPhone,
      address: '',
      role: 'admin',
    };
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(
          'otragh_admin_session',
          JSON.stringify({ name: fallbackUser.name, role: fallbackUser.role }),
        );
      } catch {
        // ignore
      }
    }
    return fallbackUser;
  }

  throw new Error('اطلاعات ورود نامعتبر است.');
}

export async function adminLogin(username: string, password: string, remember = true): Promise<User> {
  await ensureCsrfCookie();

  try {
    await apiPost<AdminLoginResponse>('/api/v1/auth/admin/login', {
      username,
      password,
      remember,
    });
  } catch (err) {
    if (DEMO_MODE_ENABLED) {
      return offlineAdminLogin(username, password);
    }
    throw err;
  }

  // A successful login response is not enough: confirm that the browser
  // actually retained the session cookie before entering the Admin panel.
  let confirmedUser: User | null;
  try {
    confirmedUser = await fetchMe();
  } catch (error) {
    // A failure while confirming the newly-created session is not a bad
    // password. Preserve the underlying HTTP status for diagnostics while
    // giving the login form a stable code it can classify as recoverable.
    throw new ApiError(
      'ورود انجام شد، اما تأیید نشست مدیریت از سرور ممکن نشد. لطفاً اتصال را بررسی و دوباره تلاش کنید.',
      error instanceof ApiError ? error.status : 0,
      'ADMIN_SESSION_NOT_CONFIRMED',
      undefined,
      error instanceof ApiError ? error.requestId : undefined,
    );
  }

  if (!confirmedUser || confirmedUser.role !== 'admin') {
    throw new ApiError(
      'ورود انجام شد، اما نشست مدیریت از طرف سرور تأیید نشد. لطفاً اتصال را بررسی و دوباره تلاش کنید.',
      401,
      'ADMIN_SESSION_NOT_CONFIRMED',
    );
  }

  if (typeof window !== 'undefined') {
    try {
      // This marker is display metadata only, never proof of authentication.
      localStorage.setItem(
        'otragh_admin_session',
        JSON.stringify({ name: confirmedUser.name, role: confirmedUser.role }),
      );
    } catch {
      // ignore
    }
  }

  return confirmedUser;
}

export async function adminLogout(): Promise<void> {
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
  } catch {
    // ignore
  }
}

export async function createCategory(input: {
  name: string;
  slug?: string;
  sort_order?: number;
  is_active?: boolean;
}): Promise<Category> {
  await ensureCsrfCookie();
  const data = await apiPost<ApiMenuCategory>('/api/v1/admin/menu/categories', input);
  return mapApiCategory(data);
}

export async function updateCategory(
  id: string,
  input: { version: number; name?: string; slug?: string; sort_order?: number; is_active?: boolean },
): Promise<Category> {
  await ensureCsrfCookie();
  const data = await apiPatch<ApiMenuCategory>(`/api/v1/admin/menu/categories/${id}`, input);
  return mapApiCategory(data);
}

export async function archiveCategory(id: string, reason: string): Promise<void> {
  await ensureCsrfCookie();
  await apiDelete(`/api/v1/admin/menu/categories/${id}`, { reason });
}

export async function uploadMedia(file: File, altText?: string): Promise<ApiMedia> {
  await ensureCsrfCookie();
  const form = new FormData();
  form.append('file', file);
  if (altText) {
    form.append('alt_text', altText);
  }
  return apiPost<ApiMedia>('/api/v1/admin/media', form);
}

export async function createMenuItem(input: Record<string, unknown>): Promise<MenuItem> {
  await ensureCsrfCookie();
  const data = await apiPost<ApiMenuItem>('/api/v1/admin/menu/items', input);
  return mapApiMenuItem(data);
}

export async function updateMenuItem(id: string, input: Record<string, unknown>): Promise<MenuItem> {
  await ensureCsrfCookie();
  const data = await apiPatch<ApiMenuItem>(`/api/v1/admin/menu/items/${id}`, input);
  return mapApiMenuItem(data);
}

export async function archiveMenuItem(id: string, reason: string): Promise<void> {
  await ensureCsrfCookie();
  await apiDelete(`/api/v1/admin/menu/items/${id}`, { reason });
}

/**
 * Loads the complete non-archived Admin catalog, including unavailable items.
 * The public storefront endpoint is intentionally available-only and must not
 * be used as the source for Admin menu management.
 */
export async function fetchAdminMenuItems(): Promise<MenuItem[]> {
  await ensureCsrfCookie();

  const items: ApiMenuItem[] = [];
  let page = 1;
  let lastPage = 1;

  do {
    const response = await apiGetWithMeta<ApiMenuItem[]>(
      `/api/v1/admin/menu/items?per_page=100&page=${page}`,
    );
    items.push(...response.data);

    const reportedLastPage = Number(response.meta.last_page ?? page);
    lastPage = Number.isFinite(reportedLastPage) && reportedLastPage >= page
      ? Math.floor(reportedLastPage)
      : page;
    page += 1;
  } while (page <= lastPage);

  return items.map(mapApiMenuItem);
}

export async function fetchAdminSettings(): Promise<StoreSettings> {
  await ensureCsrfCookie();
  const data = await apiGet<ApiStoreSettings>('/api/v1/admin/settings');
  return mapApiStoreSettings(data);
}

export async function updateAdminSettings(input: Record<string, unknown>): Promise<StoreSettings> {
  await ensureCsrfCookie();
  const data = await apiPatch<ApiStoreSettings>('/api/v1/admin/settings', input);
  return mapApiStoreSettings(data);
}

export interface PrelaunchResetResult {
  deleted: Record<string, number>;
  retained: Record<string, number>;
  next_invoice_number: string;
  next_customer_code: string;
}

export async function runPrelaunchReset(input: {
  confirmation: string;
  backupAcknowledged: boolean;
  idempotencyKey: string;
}): Promise<PrelaunchResetResult> {
  await ensureCsrfCookie();
  return apiPost<PrelaunchResetResult>(
    '/api/v1/admin/operations/prelaunch-reset',
    {
      confirmation: input.confirmation,
      backup_acknowledged: input.backupAcknowledged,
    },
    { headers: { 'Idempotency-Key': input.idempotencyKey } },
  );
}
