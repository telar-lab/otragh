import type { ApiSuccess } from './types';
import { sessionRequestCoordinator } from './sessionRequestCoordinator';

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
 * Concurrent initial requests share one CSRF handshake. The complete
 * handshake is coordinated with login/logout so its Set-Cookie response
 * cannot arrive after a newer session cookie has been issued.
 */
export function ensureCsrfCookie(
  forceRefresh = false,
  allowDuringTransition = false,
): Promise<void> {
  return sessionRequestCoordinator.request(async () => {
    if (csrfCookiePromise) return csrfCookiePromise;

    if (!forceRefresh && typeof document !== 'undefined' && readCookie('XSRF-TOKEN')) {
      return;
    }

    csrfCookiePromise = requestCsrfCookie().finally(() => {
      csrfCookiePromise = null;
    });
    return csrfCookiePromise;
  }, allowDuringTransition);
}

async function parseJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export function refreshCsrfShared(allowDuringTransition = false): Promise<void> {
  return ensureCsrfCookie(true, allowDuringTransition);
}

async function apiRequest<T>(
  method: string,
  path: string,
  body?: unknown,
  init?: RequestInit,
  isRetry = false,
  allowDuringTransition = false,
): Promise<T> {
  return sessionRequestCoordinator.request(async () => {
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

    // Keep the entire 419 refresh-and-retry sequence inside the request
    // lifecycle so an auth transition cannot overtake its Set-Cookie response.
    if (response.status === 419 && !isRetry) {
      await refreshCsrfShared(true);
      return apiRequest<T>(method, path, body, init, true, true);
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
  }, allowDuringTransition);
}

export function apiGet<T>(
  path: string,
  init?: RequestInit,
  allowDuringTransition = false,
): Promise<T> {
  return apiRequest<T>('GET', path, undefined, init, false, allowDuringTransition);
}

/** Like apiGet but also returns envelope meta (pagination, aggregates). */
export async function apiGetWithMeta<T>(
  path: string,
  init?: RequestInit,
  isRetry = false,
  allowDuringTransition = false,
): Promise<{ data: T; meta: Record<string, unknown> }> {
  return sessionRequestCoordinator.request(async () => {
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

    if (response.status === 419 && !isRetry) {
      await refreshCsrfShared(true);
      return apiGetWithMeta<T>(path, init, true, true);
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
  }, allowDuringTransition);
}

export function apiPost<T>(
  path: string,
  body?: unknown,
  init?: RequestInit,
  allowDuringTransition = false,
): Promise<T> {
  return apiRequest<T>('POST', path, body, init, false, allowDuringTransition);
}

export function apiPatch<T>(
  path: string,
  body?: unknown,
  init?: RequestInit,
  allowDuringTransition = false,
): Promise<T> {
  return apiRequest<T>('PATCH', path, body, init, false, allowDuringTransition);
}

export function apiPut<T>(
  path: string,
  body?: unknown,
  init?: RequestInit,
  allowDuringTransition = false,
): Promise<T> {
  return apiRequest<T>('PUT', path, body, init, false, allowDuringTransition);
}

export function apiDelete<T>(
  path: string,
  body?: unknown,
  init?: RequestInit,
  allowDuringTransition = false,
): Promise<T> {
  return apiRequest<T>('DELETE', path, body, init, false, allowDuringTransition);
}

/** Use for exceptional same-origin API endpoints with custom response handling. */
export function apiFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
  allowDuringTransition = false,
): Promise<Response> {
  return sessionRequestCoordinator.request(() => fetch(input, init), allowDuringTransition);
}

/** Run a login/logout operation after all earlier API responses have settled. */
export function withSessionTransition<T>(operation: () => Promise<T>): Promise<T> {
  return sessionRequestCoordinator.transition(operation);
}
