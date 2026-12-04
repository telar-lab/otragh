import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ApiError } from './api/client';
import { bootstrapSession } from './api/sessionBootstrap';
import type { User } from './types';

const admin: User = {
  id: '42',
  username: 'admin',
  name: 'مدیریت',
  phone: '',
  address: '',
  role: 'admin',
};

describe('bootstrapSession', () => {
  it('returns authenticated only after the server confirms a user', async () => {
    const result = await bootstrapSession(async () => admin, async () => {});
    assert.deepEqual(result, { status: 'authenticated', user: admin });
  });

  it('preserves an explicit unauthenticated result without retrying', async () => {
    let calls = 0;
    const result = await bootstrapSession(async () => {
      calls += 1;
      return null;
    }, async () => {});
    assert.deepEqual(result, { status: 'unauthenticated' });
    assert.equal(calls, 1);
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
