import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { ApiError, ensureCsrfCookie, refreshCsrfShared } from './api/client';
import { fetchMe } from './api/session';
import { confirmAdminSession } from './api/sessionBootstrap';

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

  it('reuses an existing XSRF cookie without another network handshake', async () => {
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: { cookie: 'XSRF-TOKEN=existing-token' },
    });
    let calls = 0;
    globalThis.fetch = async () => {
      calls += 1;
      return new Response(null, { status: 204 });
    };

    await ensureCsrfCookie();
    assert.equal(calls, 0);
  });

  it('forces a new handshake after a CSRF mismatch even when a cookie exists', async () => {
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: { cookie: 'XSRF-TOKEN=stale-token' },
    });
    let calls = 0;
    globalThis.fetch = async () => {
      calls += 1;
      return new Response(null, { status: 204 });
    };

    await refreshCsrfShared();
    assert.equal(calls, 1);
  });

  it('makes ordinary callers wait for an in-flight forced CSRF refresh', async () => {
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: { cookie: 'XSRF-TOKEN=stale-token' },
    });
    let calls = 0;
    let resolveRequest!: (response: Response) => void;
    globalThis.fetch = () => {
      calls += 1;
      return new Promise<Response>((resolve) => { resolveRequest = resolve; });
    };

    const forcedRefresh = refreshCsrfShared();
    const regularCaller = ensureCsrfCookie();
    assert.equal(calls, 1);
    resolveRequest(new Response(null, { status: 204 }));
    await Promise.all([forcedRefresh, regularCaller]);
    assert.equal(calls, 1);
  });

});

describe('Admin login session confirmation', () => {
  it('does not classify a failed /me confirmation as invalid credentials', async () => {
    await assert.rejects(
      confirmAdminSession(async () => {
        throw new ApiError('Forbidden', 403, 'FORBIDDEN', undefined, 'req-test-403');
      }),
      (error: unknown) =>
        error instanceof ApiError &&
        error.code === 'ADMIN_SESSION_NOT_CONFIRMED' &&
        error.status === 403 &&
        error.requestId === 'req-test-403',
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
