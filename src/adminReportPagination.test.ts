import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paginateReportItems } from './utils/paginateReportItems';

test('report item lists show ten rows per page with stable ranges', () => {
  const rows = Array.from({ length: 25 }, (_, index) => index + 1);
  const page = paginateReportItems(rows, 2);
  assert.deepEqual(page.items, rows.slice(10, 20));
  assert.equal(page.page, 2);
  assert.equal(page.totalPages, 3);
  assert.equal(page.start, 11);
  assert.equal(page.end, 20);
  assert.equal(page.total, 25);
});

test('report pagination clamps out-of-range pages and handles empty data', () => {
  const rows = Array.from({ length: 21 }, (_, index) => index + 1);
  const last = paginateReportItems(rows, 99);
  assert.deepEqual(last.items, [21]);
  assert.equal(last.page, 3);
  assert.equal(last.start, 21);
  assert.equal(last.end, 21);

  const empty = paginateReportItems([], 1);
  assert.deepEqual(empty.items, []);
  assert.equal(empty.totalPages, 1);
  assert.equal(empty.start, 0);
  assert.equal(empty.end, 0);
});

import { readFileSync } from 'node:fs';

const dashboardSource = readFileSync(new URL('./components/AdminDashboard.tsx', import.meta.url), 'utf8');

test('dashboard sold-item report uses ten-row pagination and no nested vertical scroll', () => {
  assert.match(dashboardSource, /paginateReportItems(?:<[^>]+>)?\(reportItems, soldItemsPage, 10\)/);
  assert.doesNotMatch(dashboardSource, /max-h-\[420px\] overflow-y-auto/);
});

test('dashboard feedback feed paginates ten cards without a nested vertical scroller', () => {
  assert.match(dashboardSource, /paginateReportItems(?:<[^>]+>)?\(filteredFeedbacks, feedbackPage, 10\)/);
  assert.doesNotMatch(dashboardSource, /max-h-\[350px\] overflow-y-auto/);
});
