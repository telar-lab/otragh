import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { ApiError, ensureCsrfCookie } from './api/client';
import { fetchMe } from './api/session';
import { adminLogin } from './api/admin';

const originalFetch = globalThis.fetch;
const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');

function installBrowserGlobals() {
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { cookie: '' },
  });
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {},
  });
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalDocument) {
    Object.defineProperty(globalThis, 'document', originalDocument);
  } else {
    Reflect.deleteProperty(globalThis, 'document');
  }
  if (originalWindow) {
    Object.defineProperty(globalThis, 'window', originalWindow);
  } else {
    Reflect.deleteProperty(globalThis, 'window');
  }
});

describe('CSRF cookie bootstrap coordination', () => {
  it('shares one in-flight CSRF handshake across concurrent callers', async () => {
    installBrowserGlobals();
    let calls = 0;
    globalThis.fetch = async () => {
      calls += 1;
      await new Promise((resolve) => setTimeout(resolve, 10));
      return new Response(null, { status: 204 });
    };

    await Promise.all([ensureCsrfCookie(), ensureCsrfCookie(), ensureCsrfCookie()]);
    assert.equal(calls, 1);
  });

  it('allows a fresh CSRF handshake after the shared request fails', async () => {
    installBrowserGlobals();
    let calls = 0;
    globalThis.fetch = async () => {
      calls += 1;
      if (calls === 1) return new Response(null, { status: 503 });
      return new Response(null, { status: 204 });
    };

    await assert.rejects(ensureCsrfCookie(), (error: unknown) =>
      error instanceof ApiError && error.status === 503,
    );
    await ensureCsrfCookie();
    assert.equal(calls, 2);
  });
});

describe('Admin login session confirmation', () => {
  it('does not classify a failed /me confirmation as invalid credentials', async () => {
    installBrowserGlobals();
    globalThis.fetch = async (input, init) => {
      const url = String(input);
      if (url.endsWith('/sanctum/csrf-cookie')) return new Response(null, { status: 204 });
      if (url.endsWith('/api/v1/auth/admin/login') && init?.method === 'POST') {
        return jsonResponse(200, {
          data: { user: { id: 7, name: 'Admin', username: 'admin' }, role: 'admin' },
        });
      }
      return jsonResponse(403, { message: 'Forbidden', code: 'FORBIDDEN' });
    };

    await assert.rejects(adminLogin('admin', 'test-password'), (error: unknown) =>
      error instanceof ApiError &&
      error.code === 'ADMIN_SESSION_NOT_CONFIRMED' &&
      error.status === 403,
    );
  });
});

describe('fetchMe server-authoritative session handling', () => {
  it('returns the authenticated server user after CSRF initialization', async () => {
    installBrowserGlobals();
    const calls: string[] = [];
    globalThis.fetch = async (input) => {
      const url = String(input);
      calls.push(url);
      if (url.endsWith('/sanctum/csrf-cookie')) return new Response(null, { status: 204 });
      return jsonResponse(200, {
        data: {
          user: { id: 7, name: 'Admin', username: 'admin' },
          role: 'admin',
        },
      });
    };

    const user = await fetchMe();
    assert.equal(user?.id, '7');
    assert.equal(user?.role, 'admin');
    assert.equal(calls.length, 2);
    assert.ok(calls[0].endsWith('/sanctum/csrf-cookie'));
    assert.ok(calls[1].endsWith('/api/v1/me'));
  });

  it('maps only an explicit /me 401 to unauthenticated', async () => {
    installBrowserGlobals();
    globalThis.fetch = async (input) => String(input).endsWith('/sanctum/csrf-cookie')
      ? new Response(null, { status: 204 })
      : jsonResponse(401, { message: 'Unauthenticated' });

    assert.equal(await fetchMe(), null);
  });

  it('preserves a /me 403 as an authorization error', async () => {
    installBrowserGlobals();
    globalThis.fetch = async (input) => String(input).endsWith('/sanctum/csrf-cookie')
      ? new Response(null, { status: 204 })
      : jsonResponse(403, { message: 'Forbidden', code: 'FORBIDDEN' });

    await assert.rejects(fetchMe(), (error: unknown) =>
      error instanceof ApiError && error.status === 403 && error.code === 'FORBIDDEN',
    );
  });

  it('preserves a /me 503 as a temporary server error', async () => {
    installBrowserGlobals();
    globalThis.fetch = async (input) => String(input).endsWith('/sanctum/csrf-cookie')
      ? new Response(null, { status: 204 })
      : jsonResponse(503, { message: 'Service unavailable' });

    await assert.rejects(fetchMe(), (error: unknown) =>
      error instanceof ApiError && error.status === 503,
    );
  });

  it('does not request /me when the CSRF-cookie endpoint fails', async () => {
    installBrowserGlobals();
    const calls: string[] = [];
    globalThis.fetch = async (input) => {
      calls.push(String(input));
      return jsonResponse(503, { message: 'CSRF endpoint unavailable' });
    };

    await assert.rejects(fetchMe(), (error: unknown) =>
      error instanceof ApiError && error.status === 503 && error.code === 'CSRF_COOKIE_FAILED',
    );
    assert.equal(calls.length, 1);
    assert.ok(calls[0].endsWith('/sanctum/csrf-cookie'));
  });
});
