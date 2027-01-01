import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildCustomerStatementQuery } from './customerStatement';

test('customer statement query omits empty filters and preserves Tehran date filters', () => {
  assert.equal(
    buildCustomerStatementQuery({ from: '2026-12-21', to: '2026-12-22', event_type: 'invoice', page: 2, per_page: 100 }),
    '?from=2026-12-21&to=2026-12-22&event_type=invoice&page=2&per_page=100',
  );
});

test('customer statement query encodes document search and omits empty values', () => {
  assert.equal(
    buildCustomerStatementQuery({ document: 'POS/۱۴۰۵-۱۲', status: '', page: 1 }),
    '?document=POS%2F%DB%B1%DB%B4%DB%B0%DB%B5-%DB%B1%DB%B2&page=1',
  );
});

test('customer statement query supports an unfiltered request', () => {
  assert.equal(buildCustomerStatementQuery(), '');
});
