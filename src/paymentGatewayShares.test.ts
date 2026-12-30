import assert from 'node:assert/strict';
import { test } from 'node:test';

import { computePaymentGatewayShares } from './utils';

test('payment gateway shares include unreconciled amounts without attributing them to a tender', () => {
  const shares = computePaymentGatewayShares({
    pos: 40_000,
    cash: 50_000,
    online: 0,
    cardToCard: 0,
    unclassified: 10_000,
  }, false);

  assert.deepEqual(shares.map(({ key }) => key), ['pos', 'cash', 'unclassified']);
  assert.deepEqual(shares.map(({ value }) => value), [40_000, 50_000, 10_000]);
  assert.deepEqual(shares.map(({ percent }) => percent), [40, 50, 10]);
  assert.equal(shares[2]?.name, 'نامشخص / نیازمند تطبیق');
});

test('zero unclassified amounts do not add an empty chart slice', () => {
  const shares = computePaymentGatewayShares({
    pos: 0,
    cash: 0,
    online: 100_000,
    cardToCard: 0,
    unclassified: 0,
  }, false);

  assert.deepEqual(shares.map(({ key }) => key), ['online']);
});
