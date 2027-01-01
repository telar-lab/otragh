import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const dashboardSource = readFileSync(new URL('./components/AdminDashboard.tsx', import.meta.url), 'utf8');

test('customer metrics use one ledger-backed reader for paid display and sorting instead of invoice value', () => {
  assert.match(dashboardSource, /getCustomerPaidAmount\(cust\)/);
  assert.match(dashboardSource, /customerSortField === 'totalSpent'\)\s*\{[\s\S]*?getCustomerPaidAmount\(a\)/);
  assert.match(dashboardSource, /applyLocalOrderToCustomerFinancials\(c, newOrder\)/);
  assert.doesNotMatch(dashboardSource, /totalSpent: c\.totalSpent \+ /);
  assert.match(dashboardSource, /cust\.financialSummary\?\.orderValue/);
  assert.match(dashboardSource, /cust\.financialSummary\?\.outstandingAmount/);
  const helperSource = readFileSync(new URL('./utils/customerFinancials.ts', import.meta.url), 'utf8');
  assert.match(helperSource, /customer\.financialSummary\?\.paidAmount \?\? customer\.totalSpent/);
});

test('customer list distinguishes invoiced value, collected amount and outstanding balance', () => {
  assert.match(dashboardSource, /ارزش فاکتورها/);
  assert.match(dashboardSource, /وصول‌شده/);
  assert.match(dashboardSource, /مانده بدهی/);
});

test('customer directory exposes active consent, missing consent and opt-out states', () => {
  assert.match(dashboardSource, /smsMarketingOptOutAt/);
  assert.match(dashboardSource, /smsMarketingConsentAt/);
  assert.match(dashboardSource, /رضایت معتبر/);
  assert.match(dashboardSource, /رضایت ثبت نشده/);
  assert.match(dashboardSource, /نیازمند تأیید/);
  assert.match(dashboardSource, /smsMarketingConsentIsCurrent/);
  assert.match(dashboardSource, /لغو عضویت/);
});


test('new customer form resets gender to unknown after both API and demo creation', () => {
  const resets = dashboardSource.match(/setNewCustBirthDate\(''\);\s*setNewCustGender\(''\);/g) ?? [];
  assert.ok(resets.length >= 2, 'both creation paths must reset to the unknown gender state');
});


test('customer churn uses server lifecycle fields online and a single-pass recency map offline', () => {
  assert.match(dashboardSource, /latestCompletedPurchaseByCustomer = useMemo\(\(\) =>/);
  assert.match(dashboardSource, /if \(isApiConnected\) return Boolean\(customer\.isChurnRisk\)/);
  assert.match(dashboardSource, /customerChurnDays \* 24 \* 60 \* 60 \* 1000/);
  assert.match(dashboardSource, /metrics\.completedOrders < customerChurnMinOrders/);
  assert.doesNotMatch(dashboardSource, /orders\.filter\(\s*o => o\.status === 'completed' && \(o\.customerId === cust\.id/);
});

test('customer directory exposes the last completed purchase date and sortable lifecycle field', () => {
  assert.match(dashboardSource, /toggleCustomerSort\('lastPurchaseAt'\)/);
  assert.match(dashboardSource, /cust\.lastPurchaseAt \? formatPersianOrderDateTime\(cust\.lastPurchaseAt\)/);
  const adminCustomersSource = readFileSync(new URL('./api/adminCustomers.ts', import.meta.url), 'utf8');
  assert.match(adminCustomersSource, /last_purchase_at\?: string \| null/);
  assert.match(adminCustomersSource, /is_churn_risk\?: boolean/);
  assert.match(adminCustomersSource, /lastPurchaseAt: c\.last_purchase_at/);
  assert.match(adminCustomersSource, /isChurnRisk: Boolean\(c\.is_churn_risk\)/);
});

test('customer directory exposes a sortable reconciled outstanding balance', () => {
  assert.match(dashboardSource, /customerSortField === 'outstanding'/);
  assert.match(dashboardSource, /toggleCustomerSort\('outstanding'\)/);
  assert.match(dashboardSource, /financialSummary\?\.outstandingAmount \?\? 0/);
});

test('store settings map both churn recency and purchase-frequency thresholds', () => {
  const mapperSource = readFileSync(new URL('./api/mappers.ts', import.meta.url), 'utf8');
  const apiTypesSource = readFileSync(new URL('./api/types.ts', import.meta.url), 'utf8');
  assert.match(mapperSource, /customerChurnDays: settings\.customer_churn_days \?\? 90/);
  assert.match(mapperSource, /customerChurnMinOrders: settings\.customer_churn_min_orders \?\? 3/);
  assert.match(apiTypesSource, /customer_churn_min_orders: number/);
});

test('customer financial mapping keeps legacy online tender separate from receivables', () => {
  const customerMapperSource = readFileSync(new URL('./api/adminCustomers.ts', import.meta.url), 'utf8');
  assert.match(customerMapperSource, /legacyOnlineUnreconciledAmount: c\.financial_summary\.legacy_online_unreconciled_amount/);
  assert.match(customerMapperSource, /legacyUnreconciledAmount: c\.financial_summary\.legacy_unreconciled_amount/);
  assert.match(dashboardSource, /legacyOnlineUnreconciledAmount/);
  assert.match(dashboardSource, /روش آنلاین بدون Payment ledger/);
});
