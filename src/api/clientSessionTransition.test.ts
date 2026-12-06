import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { apiGet, apiPost, withSessionTransition } from './client';

async function waitUntil(check: () => boolean): Promise<void> {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (check()) return;
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  assert.fail('Timed out waiting for the expected API request.');
}

function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

describe('API session transition barrier', () => {
  it('does not send logout until earlier API responses have settled', async () => {
    const previousDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: { cookie: '' },
    });

    const pendingAdminResponse = deferred<Response>();
    const requestOrder: string[] = [];
    const fetchMock = mock.method(
      globalThis,
      'fetch',
      async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/api/v1/auth/logout')) {
          requestOrder.push('logout');
          return new Response(JSON.stringify({ success: true, data: { logged_out: true } }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        requestOrder.push('admin-request');
        return pendingAdminResponse.promise;
      },
    );

    try {
      const earlierRequest = apiGet('/api/v1/admin/orders');
      await waitUntil(() => requestOrder.includes('admin-request'));

      const logout = withSessionTransition(async () => {
        requestOrder.push('logout-transition-started');
        await apiPost('/api/v1/auth/logout', undefined, undefined, true);
      });

      await Promise.resolve();
      assert.deepEqual(requestOrder, ['admin-request']);

      pendingAdminResponse.resolve(new Response(JSON.stringify({ success: true, data: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }));

      await Promise.all([earlierRequest, logout]);
      assert.deepEqual(requestOrder, ['admin-request', 'logout-transition-started', 'logout']);
    } finally {
      fetchMock.mock.restore();
      if (previousDocument) {
        Object.defineProperty(globalThis, 'document', previousDocument);
      } else {
        Reflect.deleteProperty(globalThis, 'document');
      }
    }
  });

  it('queues ordinary API requests until the new session is confirmed', async () => {
    const previousDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: { cookie: '' },
    });

    const releaseLogin = deferred<void>();
    const requestOrder: string[] = [];
    const fetchMock = mock.method(
      globalThis,
      'fetch',
      async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/api/v1/auth/admin/login')) {
          requestOrder.push('login');
          await releaseLogin.promise;
          return new Response(JSON.stringify({ success: true, data: { role: 'admin' } }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        requestOrder.push('ordinary-api');
        return new Response(JSON.stringify({ success: true, data: {} }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      },
    );

    try {
      const transition = withSessionTransition(async () => {
        await apiPost('/api/v1/auth/admin/login', {}, undefined, true);
      });

      await waitUntil(() => requestOrder.includes('login'));
      const ordinaryRequest = apiGet('/api/v1/storefront');
      await Promise.resolve();

      assert.deepEqual(requestOrder, ['login']);

      releaseLogin.resolve();
      await Promise.all([transition, ordinaryRequest]);
      assert.deepEqual(requestOrder, ['login', 'ordinary-api']);
    } finally {
      fetchMock.mock.restore();
      if (previousDocument) {
        Object.defineProperty(globalThis, 'document', previousDocument);
      } else {
        Reflect.deleteProperty(globalThis, 'document');
      }
    }
  });
});
