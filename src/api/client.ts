import type { ApiSuccess } from './types';

const API_BASE = (import.meta.env?.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly errors?: Record<string, string[]>;
  readonly requestId?: string;

  constructor(
    message: string,
    status: number,
    code: string,
    errors?: Record<string, string[]>,
    requestId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.errors = errors;
    this.requestId = requestId;
  }
}

function readCookie(name: string): string | null {
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`));
  if (!match) return null;
  return decodeURIComponent(match.slice(name.length + 1));
}

let csrfCookiePromise: Promise<void> | null = null;

async function requestCsrfCookie(): Promise<void> {
  const response = await fetch(`${API_BASE}/sanctum/csrf-cookie`, {
    method: 'GET',
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new ApiError(
      'دریافت توکن امنیتی نشست از سرور ناموفق بود.',
      response.status,
      'CSRF_COOKIE_FAILED',
    );
  }
}

/**
 * Concurrent initial Admin requests must share one CSRF-cookie handshake.
 * Issuing several parallel Sanctum cookie requests can race cookie updates
 * while the dashboard is bootstrapping its independent data resources.
 */
export function ensureCsrfCookie(forceRefresh = false): Promise<void> {
  // Join an active handshake first, including a forced refresh after 419.
  if (csrfCookiePromise) return csrfCookiePromise;

  // Sanctum's XSRF cookie is readable by the browser and remains valid until
  // expiry. Avoid issuing a fresh cookie request for every parallel GET or
  // mutation; a real 419 response explicitly forces a refresh below.
  if (!forceRefresh && typeof document !== 'undefined' && readCookie('XSRF-TOKEN')) {
    return Promise.resolve();
  }

  csrfCookiePromise = requestCsrfCookie().finally(() => {
    csrfCookiePromise = null;
  });
  return csrfCookiePromise;
}

async function parseJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export function refreshCsrfShared(): Promise<void> {
  return ensureCsrfCookie(true);
}

async function apiRequest<T>(
  method: string,
  path: string,
  body?: unknown,
  init?: RequestInit,
  isRetry = false,
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(init?.headers as Record<string, string> | undefined),
  };

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  const xsrf = readCookie('XSRF-TOKEN');
  if (xsrf) {
    headers['X-XSRF-TOKEN'] = xsrf;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'same-origin',
    ...init,
    method,
    headers,
    body: body === undefined
      ? undefined
      : isFormData
        ? (body as FormData)
        : JSON.stringify(body),
  });

  // If 419 (CSRF token expired / mismatch), refresh token once and retry
  if (response.status === 419 && !isRetry) {
    await refreshCsrfShared();
    return apiRequest<T>(method, path, body, init, true);
  }

  const payload = await parseJson(response);

  if (!response.ok) {
    const errorBody = (payload ?? {}) as {
      message?: string;
      code?: string;
      errors?: Record<string, string[]>;
      request_id?: string;
    };
    throw new ApiError(
      errorBody.message || 'Request failed.',
      response.status,
      errorBody.code || 'HTTP_ERROR',
      errorBody.errors,
      errorBody.request_id,
    );
  }

  if (payload === null || payload === undefined) {
    return undefined as T;
  }

  const success = payload as ApiSuccess<T>;
  return success.data;
}

export function apiGet<T>(path: string, init?: RequestInit): Promise<T> {
  return apiRequest<T>('GET', path, undefined, init);
}

/** Like apiGet but also returns envelope meta (pagination, aggregates). */
export async function apiGetWithMeta<T>(
  path: string,
  init?: RequestInit,
  isRetry = false,
): Promise<{ data: T; meta: Record<string, unknown> }> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(init?.headers as Record<string, string> | undefined),
  };
  const xsrf = readCookie('XSRF-TOKEN');
  if (xsrf) {
    headers['X-XSRF-TOKEN'] = xsrf;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'same-origin',
    ...init,
    method: 'GET',
    headers,
  });

  // If 419 (CSRF token expired / mismatch), refresh token once and retry
  if (response.status === 419 && !isRetry) {
    await refreshCsrfShared();
    return apiGetWithMeta<T>(path, init, true);
  }

  const payload = await parseJson(response);
  if (!response.ok) {
    const errorBody = (payload ?? {}) as {
      message?: string;
      code?: string;
      errors?: Record<string, string[]>;
      request_id?: string;
    };
    throw new ApiError(
      errorBody.message || 'Request failed.',
      response.status,
      errorBody.code || 'HTTP_ERROR',
      errorBody.errors,
      errorBody.request_id,
    );
  }

  const success = (payload ?? {}) as ApiSuccess<T>;
  return { data: success.data, meta: success.meta ?? {} };
}

export function apiPost<T>(path: string, body?: unknown, init?: RequestInit): Promise<T> {
  return apiRequest<T>('POST', path, body, init);
}

export function apiPatch<T>(path: string, body?: unknown, init?: RequestInit): Promise<T> {
  return apiRequest<T>('PATCH', path, body, init);
}

export function apiPut<T>(path: string, body?: unknown, init?: RequestInit): Promise<T> {
  return apiRequest<T>('PUT', path, body, init);
}

export function apiDelete<T>(path: string, body?: unknown, init?: RequestInit): Promise<T> {
  return apiRequest<T>('DELETE', path, body, init);
}
