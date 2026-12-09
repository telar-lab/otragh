import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ApiError } from './client';
import { confirmCustomerSession } from './sessionBootstrap';
import type { User } from '../types';

const customer = {
  id: 'customer-17',
  username: '09120000017',
  name: 'Test Customer',
  phone: '09120000017',
  address: '',
  role: 'customer',
} as User;

describe('confirmCustomerSession', () => {
  it('accepts only the customer returned by the authenticated server session', async () => {
    let calls = 0;
    const result = await confirmCustomerSession(async () => {
      calls += 1;
      return customer;
    }, customer.id, async () => undefined);

    assert.equal(result.id, customer.id);
    assert.equal(result.role, 'customer');
    assert.equal(calls, 1);
  });

  it('rechecks once when the first /me request has not observed the new session', async () => {
    let calls = 0;
    let waits = 0;
    const result = await confirmCustomerSession(async () => {
      calls += 1;
      return calls === 1 ? null : customer;
    }, customer.id, async () => {
      waits += 1;
    });

    assert.equal(result.id, customer.id);
    assert.equal(calls, 2);
    assert.equal(waits, 1);
  });

  it('rejects login when the server does not confirm a customer session', async () => {
    let calls = 0;
    await assert.rejects(
      confirmCustomerSession(async () => {
        calls += 1;
        return null;
      }, customer.id, async () => undefined),
      (error: unknown) => error instanceof ApiError
        && error.status === 401
        && error.code === 'CUSTOMER_SESSION_NOT_CONFIRMED',
    );
    assert.equal(calls, 2);
  });

  it('rejects a session authenticated as another role', async () => {
    const admin = { ...customer, role: 'admin' } as User;
    await assert.rejects(
      confirmCustomerSession(async () => admin, customer.id, async () => undefined),
      (error: unknown) => error instanceof ApiError
        && error.status === 401
        && error.code === 'CUSTOMER_SESSION_NOT_CONFIRMED',
    );
  });

  it('rejects a different customer session instead of accepting a stale account', async () => {
    const otherCustomer = { ...customer, id: 'customer-99' } as User;
    await assert.rejects(
      confirmCustomerSession(async () => otherCustomer, customer.id, async () => undefined),
      (error: unknown) => error instanceof ApiError
        && error.status === 409
        && error.code === 'CUSTOMER_SESSION_MISMATCH',
    );
  });
});
