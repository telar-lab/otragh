import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const opsSource = readFileSync(new URL('./api/adminOps.ts', import.meta.url), 'utf8');
const dashboardSource = readFileSync(new URL('./components/AdminDashboard.tsx', import.meta.url), 'utf8');
const dashboardServiceSource = readFileSync(new URL('../backend/app/Services/Dashboard/DashboardService.php', import.meta.url), 'utf8');
const utilsSource = readFileSync(new URL('./utils.ts', import.meta.url), 'utf8');

test('dashboard sends applied custom dates to the server report API', () => {
  assert.match(opsSource, /fetchAdminDashboard\(range\?: string, from\?: string, to\?: string\)/);
  assert.match(opsSource, /params\.set\('from', from\)/);
  assert.match(opsSource, /params\.set\('to', to\)/);
  assert.match(dashboardSource, /fetchAdminDashboard\(rangeParam,\s*fromParam\s*\?\?\s*undefined,\s*toParam\s*\?\?\s*undefined\)/);
  assert.match(dashboardSource, /appliedDashboardStartDate/);
  assert.match(dashboardSource, /appliedDashboardEndDate/);
});

test('dashboard payment method cards use server-confirmed receipts for every date range', () => {
  assert.match(dashboardSource, /salesCash: dashboardApi\.payments\?\.by_method\?\.cash/);
  assert.match(dashboardSource, /salesPOS: dashboardApi\.payments\?\.by_method\?\.pos/);
  assert.doesNotMatch(dashboardSource, /isAllTime \? \(dashboardApi\.payments\?\.by_method/);
});

test('dashboard API returns the complete item set for frontend pagination', () => {
  assert.doesNotMatch(dashboardServiceSource, /when\(\$range !== 'all',[\s\S]*?limit\(10\)/);
});

test('dashboard labels distinguish invoiced value, new customers and cash receipts', () => {
  assert.match(dashboardSource, /جمع مبلغ فاکتورهای صادرشده/);
  assert.match(dashboardSource, /مشتریان جدید ثبت‌شده در بازه/);
  assert.match(dashboardSource, /تفکیک مبالغ وصول‌شده/);
  assert.match(dashboardSource, /روش ثبت اولیه/);
});


test('dashboard distinguishes total collected from invoice sales and exposes unclassified tender', () => {
  assert.match(dashboardSource, /salesUnclassified: dashboardApi\.payments\?\.by_method\?\.unclassified/);
  assert.match(dashboardSource, /totalCollected: dashboardApi\.payments\?\.paid_amount/);
  assert.match(dashboardSource, /جمع کل وصول‌شده: \{formatMoney\(stats\.totalCollected/);
  assert.match(utilsSource, /key: 'pos' \| 'cash' \| 'online' \| 'card_to_card' \| 'unclassified'/);
  assert.match(utilsSource, /name: 'نامشخص \/ نیازمند تطبیق'/);
});
