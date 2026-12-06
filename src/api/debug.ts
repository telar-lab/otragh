import { ApiError, apiFetch } from './client';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

export const DEBUG_LOG_MAX_LINES = 1000;

export interface DebugLogsResponse {
  lines: string[];
}

function readCookie(name: string): string | null {
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`));
  if (!match) return null;
  return decodeURIComponent(match.slice(name.length + 1));
}

function toQuery(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') continue;
    search.set(key, String(value));
  }
  const encoded = search.toString();
  return encoded ? `?${encoded}` : '';
}

export async function fetchDebugLogs(input: {
  token: string;
  grep?: string;
  lines?: number;
}): Promise<DebugLogsResponse> {
  const lines = Math.min(Math.max(input.lines ?? 200, 1), DEBUG_LOG_MAX_LINES);
  const path = `/api/v1/_debug/logs${toQuery({
    lines,
    grep: input.grep?.trim() || undefined,
  })}`;

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Debug-Token': input.token,
  };
  const xsrf = readCookie('XSRF-TOKEN');
  if (xsrf) {
    headers['X-XSRF-TOKEN'] = xsrf;
  }

  const response = await apiFetch(`${API_BASE}${path}`, {
    method: 'GET',
    credentials: 'same-origin',
    headers,
  });

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (response.status === 404) {
    throw new ApiError(
      'Debug API is unavailable. Check the token, or that this is a staging host.',
      404,
      'DEBUG_UNAVAILABLE',
    );
  }

  if (!response.ok) {
    const errorBody = (payload ?? {}) as { message?: string; code?: string; request_id?: string };
    throw new ApiError(
      errorBody.message || 'Request failed.',
      response.status,
      errorBody.code || 'HTTP_ERROR',
      undefined,
      errorBody.request_id,
    );
  }

  const body = (payload ?? {}) as DebugLogsResponse;
  return { lines: Array.isArray(body.lines) ? body.lines : [] };
}
