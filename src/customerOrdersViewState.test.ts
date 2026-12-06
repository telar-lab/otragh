import assert from 'node:assert/strict';
import test from 'node:test';

import { resolveCustomerOrdersViewState } from './customerOrdersViewState';

test('keeps the loading state while the customer orders request is pending', () => {
  assert.equal(
    resolveCustomerOrdersViewState({ loading: true, error: null, orderCount: 0 }),
    'loading',
  );
});

test('shows the empty state only after a successful response with no orders', () => {
  assert.equal(
    resolveCustomerOrdersViewState({ loading: false, error: null, orderCount: 0 }),
    'empty',
  );
});

test('shows orders after a successful non-empty response', () => {
  assert.equal(
    resolveCustomerOrdersViewState({ loading: false, error: null, orderCount: 2 }),
    'orders',
  );
});

test('does not misrepresent a failed orders request as an empty account', () => {
  assert.equal(
    resolveCustomerOrdersViewState({
      loading: false,
      error: 'دریافت سفارش‌ها ناموفق بود.',
      orderCount: 0,
    }),
    'error',
  );
});

test('keeps previously loaded orders visible during a refresh or after a refresh failure', () => {
  assert.equal(
    resolveCustomerOrdersViewState({ loading: true, error: null, orderCount: 2 }),
    'orders',
  );
  assert.equal(
    resolveCustomerOrdersViewState({
      loading: false,
      error: 'دریافت سفارش‌ها ناموفق بود.',
      orderCount: 2,
    }),
    'orders',
  );
});
