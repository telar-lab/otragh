import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const dashboardSource = readFileSync(new URL('./components/AdminDashboard.tsx', import.meta.url), 'utf8');
const stylesheet = readFileSync(new URL('./index.css', import.meta.url), 'utf8');

test('customer directory exposes a keyboard-accessible two-axis scroll region', () => {
  assert.match(dashboardSource, /className="admin-data-table-scroll" role="region" aria-label="فهرست مشتریان" tabIndex=\{0\}>[\s\S]*?<table className="min-w-\[1000px\] w-full/);
});

test('sales history exposes a keyboard-accessible two-axis scroll region', () => {
  assert.match(dashboardSource, /className="admin-data-table-scroll" role="region" aria-label="سوابق فروش و فاکتورها" tabIndex=\{0\}>[\s\S]*?<table className="min-w-\[1180px\] w-full/);
});

test('admin data table scroller contains both axes and keeps headers visible', () => {
  assert.match(stylesheet, /\.admin-data-table-scroll\s*\{[^}]*overflow:\s*auto/s);
  assert.match(stylesheet, /\.admin-data-table-scroll\s*\{[^}]*overscroll-behavior:\s*contain/s);
  assert.match(stylesheet, /\.admin-data-table-scroll thead th\s*\{[^}]*position:\s*sticky/s);
  assert.match(stylesheet, /scrollbar-color:\s*#[0-9a-f]{6}\s+#[0-9a-f]{6}/i);
});

test('recent orders and daily Z-report print tables remain outside the new scroller', () => {
  const scrollerUses = dashboardSource.match(/className="admin-data-table-scroll"/g) || [];
  assert.equal(scrollerUses.length, 2, 'only the customer directory and sales history should use the new scroller');

  assert.match(
    dashboardSource,
    /آخرین سفارشات ثبت‌شده[\\s\\S]*?<div className="overflow-x-auto">\\s*<table className="w-full text-right text-xs">/,
    'the recent-orders table must retain its existing horizontal-scroll wrapper',
  );
  assert.match(
    dashboardSource,
    /<div className="print-only-container">[\\s\\S]*?<table className="w-full text-right text-\\[9px\\]">/,
    'the daily Z-report print table must remain in its dedicated print container',
  );
});
