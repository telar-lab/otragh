import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const opsSource = readFileSync(new URL('./api/adminOps.ts', import.meta.url), 'utf8');
const dashboardSource = readFileSync(new URL('./components/AdminDashboard.tsx', import.meta.url), 'utf8');
const dashboardServiceSource = readFileSync(new URL('../backend/app/Services/Dashboard/DashboardService.php', import.meta.url), 'utf8');
const reportServiceSource = readFileSync(new URL('../backend/app/Services/Report/ReportService.php', import.meta.url), 'utf8');

test('dashboard API types expose completed invoice value and receivables breakdown', () => {
  assert.match(opsSource, /completed_total_amount\?: number/);
  assert.match(opsSource, /receivables\?: \{[\s\S]*?open_amount\?: number;[\s\S]*?legacy_unreconciled_amount\?: number;/);
});

test('dashboard UI labels distinguish invoice value, completed sales, receivables and unreconciled legacy amounts', () => {
  assert.match(dashboardSource, /completedSalesTotal: dashboardApi\.sales\?\.completed_total_amount/);
  assert.match(dashboardSource, /openReceivables: dashboardApi\.receivables\?\.open_amount/);
  assert.match(dashboardSource, /legacyUnreconciled: dashboardApi\.receivables\?\.legacy_unreconciled_amount/);
  assert.match(dashboardSource, /فروش فاکتورهای تکمیل‌شده/);
  assert.match(dashboardSource, /طلب باز فاکتورها/);
  assert.match(dashboardSource, /تطبیق‌نشده قدیمی/);
});

test('dashboard service computes completed invoice value and receivables server-side', () => {
  assert.match(dashboardServiceSource, /completed_total_amount/);
  assert.match(dashboardServiceSource, /legacy_unreconciled_amount/);
  assert.match(dashboardServiceSource, /receivablesSummary/);
});

test('repeat customer report derives from order history instead of cached total_orders', () => {
  assert.doesNotMatch(reportServiceSource, /where\('total_orders', '>=', 2\)/);
  assert.match(reportServiceSource, /authoritative order history/);
});
