import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ApiError } from './api/client';
import { bootstrapSession, checkAdminSession, confirmAdminSession } from './api/sessionBootstrap';
import type { User } from './types';

const admin: User = {
  id: '42',
  username: 'admin',
  name: 'مدیریت',
  phone: '',
  address: '',
  role: 'admin',
};

describe('checkAdminSession', () => {
  it('confirms an active Admin session', async () => {
    const result = await checkAdminSession(async () => admin);
    assert.deepEqual(result, { status: 'authenticated', user: admin });
  });

  it('confirms an initial missing identity once before declaring the Admin session unauthenticated', async () => {
    let calls = 0;
    const delays: number[] = [];
    const result = await checkAdminSession(async () => {
      calls += 1;
      return null;
    }, async (milliseconds) => { delays.push(milliseconds); });
    assert.deepEqual(result, { status: 'unauthenticated' });
    assert.equal(calls, 2);
    assert.deepEqual(delays, [300]);
  });

  it('recovers an Admin session when the first /me check returns 401 but confirmation succeeds', async () => {
    let calls = 0;
    const delays: number[] = [];
    const result = await checkAdminSession(async () => {
      calls += 1;
      return calls === 1 ? null : admin;
    }, async (milliseconds) => { delays.push(milliseconds); });
    assert.deepEqual(result, { status: 'authenticated', user: admin });
    assert.equal(calls, 2);
    assert.deepEqual(delays, [300]);
  });

  it('does not retry a confirmed non-Admin identity', async () => {
    let calls = 0;
    const result = await checkAdminSession(async () => {
      calls += 1;
      return { ...admin, role: 'customer' };
    }, async () => {});
    assert.deepEqual(result, { status: 'unauthenticated' });
    assert.equal(calls, 1);
  });

  it('preserves transient session-check failures as unavailable, not logout', async () => {
    const error = new ApiError('Service unavailable', 503, 'HTTP_ERROR', undefined, 'req-503');
    const result = await checkAdminSession(async () => { throw error; });
    assert.deepEqual(result, { status: 'unavailable', error });
  });
});

describe('confirmAdminSession', () => {
  it('re-confirms a successful login when the first /me request returns 401', async () => {
    let calls = 0;
    const delays: number[] = [];
    const result = await confirmAdminSession(async () => {
      calls += 1;
      return calls === 1 ? null : admin;
    }, async (milliseconds) => { delays.push(milliseconds); });
    assert.deepEqual(result, admin);
    assert.equal(calls, 2);
    assert.deepEqual(delays, [300]);
  });

  it('rejects login when both bounded session confirmations are unauthenticated', async () => {
    let calls = 0;
    const delays: number[] = [];
    await assert.rejects(
      () => confirmAdminSession(async () => {
        calls += 1;
        return null;
      }, async (milliseconds) => { delays.push(milliseconds); }),
      (error: unknown) => error instanceof ApiError
        && error.status === 401
        && error.code === 'ADMIN_SESSION_NOT_CONFIRMED',
    );
    assert.equal(calls, 2);
    assert.deepEqual(delays, [300]);
  });
});

describe('bootstrapSession', () => {
  it('returns authenticated only after the server confirms a user', async () => {
    const result = await bootstrapSession(async () => admin, async () => {});
    assert.deepEqual(result, { status: 'authenticated', user: admin });
  });

  it('re-confirms one initial 401 before declaring the session unauthenticated', async () => {
    let calls = 0;
    const delays: number[] = [];
    const result = await bootstrapSession(async () => {
      calls += 1;
      return null;
    }, async (milliseconds) => { delays.push(milliseconds); });
    assert.deepEqual(result, { status: 'unauthenticated' });
    assert.equal(calls, 2);
    assert.deepEqual(delays, [300]);
  });

  it('recovers when the first session check is unauthenticated but the confirmation succeeds', async () => {
    let calls = 0;
    const delays: number[] = [];
    const result = await bootstrapSession(async () => {
      calls += 1;
      return calls === 1 ? null : admin;
    }, async (milliseconds) => { delays.push(milliseconds); });
    assert.deepEqual(result, { status: 'authenticated', user: admin });
    assert.equal(calls, 2);
    assert.deepEqual(delays, [300]);
  });

  it('retries transient failures with bounded delays before returning unavailable', async () => {
    let calls = 0;
    const delays: number[] = [];
    const result = await bootstrapSession(async () => {
      calls += 1;
      throw new Error('temporary server failure');
    }, async (milliseconds) => { delays.push(milliseconds); });
    assert.equal(result.status, 'unavailable');
    assert.equal(calls, 3);
    assert.deepEqual(delays, [300, 900]);
  });

  it('does not retry a 403 authorization response or convert it to logout', async () => {
    let calls = 0;
    const result = await bootstrapSession(async () => {
      calls += 1;
      throw new ApiError('Forbidden', 403, 'FORBIDDEN');
    }, async () => {});
    assert.equal(result.status, 'unavailable');
    assert.equal(calls, 1);
  });

  it('recovers when a later attempt confirms the session', async () => {
    let calls = 0;
    const result = await bootstrapSession(async () => {
      calls += 1;
      if (calls === 1) throw new Error('temporary network failure');
      return admin;
    }, async () => {});
    assert.deepEqual(result, { status: 'authenticated', user: admin });
    assert.equal(calls, 2);
  });
});
