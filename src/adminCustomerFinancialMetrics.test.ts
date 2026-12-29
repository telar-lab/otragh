import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const dashboardSource = readFileSync(new URL('./components/AdminDashboard.tsx', import.meta.url), 'utf8');

test('customer metrics preserve server financial summary instead of replacing paid amount with invoice value', () => {
  assert.match(dashboardSource, /cust\.financialSummary\?\.paidAmount/);
  assert.match(dashboardSource, /cust\.financialSummary\?\.orderValue/);
  assert.match(dashboardSource, /cust\.financialSummary\?\.outstandingAmount/);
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
  const resets = dashboardSource.match(/setNewCustBirthDate\(''\);\\s*setNewCustGender\(''\);/g) ?? [];
  assert.ok(resets.length >= 2, 'both creation paths must reset to the unknown gender state');
});
