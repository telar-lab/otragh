import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const dashboardSource = readFileSync(new URL('./components/AdminDashboard.tsx', import.meta.url), 'utf8');
const scrollerSource = readFileSync(new URL('./components/AdminTableScroller.tsx', import.meta.url), 'utf8');
const stylesheet = readFileSync(new URL('./index.css', import.meta.url), 'utf8');

test('customer directory exposes a keyboard-accessible two-axis scroll region', () => {
  assert.match(dashboardSource, /<AdminTableScroller ariaLabel="فهرست مشتریان">[\s\S]*?<table className="min-w-\[1000px\] w-full/);
});

test('sales history exposes a keyboard-accessible two-axis scroll region', () => {
  assert.match(dashboardSource, /<AdminTableScroller ariaLabel="سوابق فروش و فاکتورها">[\s\S]*?<table className="min-w-\[1180px\] w-full/);
});

test('wide admin tables render the horizontal scrollbar above the table region', () => {
  assert.match(scrollerSource, /className="admin-table-top-scroll"/);
  assert.match(scrollerSource, /className="admin-data-table-scroll"\s+role="region"\s+aria-label=\{ariaLabel\}\s+tabIndex=\{0\}/);
  assert.ok(
    scrollerSource.indexOf('admin-table-top-scroll') < scrollerSource.indexOf('admin-data-table-scroll'),
    'the horizontal scrollbar must render before the table region',
  );
  assert.match(scrollerSource, /scroller\.scrollLeft = top\.scrollLeft/);
  assert.match(scrollerSource, /top\.scrollLeft = scroller\.scrollLeft/);
  assert.match(stylesheet, /\.admin-table-top-scroll\s*\{[^}]*overflow-x:\s*auto/s);
  assert.match(stylesheet, /\.admin-table-scroll-shell\s*\{[^}]*width:\s*100%/s);
});

test('admin data table scroller contains both axes and keeps headers visible', () => {
  assert.match(stylesheet, /\.admin-data-table-scroll\s*\{[^}]*overflow-y:\s*visible/s);
  assert.match(stylesheet, /@media\s*\(min-width:\s*768px\)[\s\S]*?\.admin-data-table-scroll\s*\{[^}]*overflow-y:\s*auto/s);
  assert.match(stylesheet, /\.admin-data-table-scroll\s*\{[^}]*overflow-x:\s*auto/s);
  assert.match(stylesheet, /\.admin-data-table-scroll\s*\{[^}]*touch-action:\s*pan-x pan-y/s);
  assert.match(stylesheet, /\.admin-data-table-scroll\s*\{[^}]*overscroll-behavior:\s*contain/s);
  assert.match(stylesheet, /\.admin-data-table-scroll\s*\{[^}]*max-height:\s*none/s);
  assert.match(stylesheet, /@media\s*\(min-width:\s*768px\)[\s\S]*?\.admin-data-table-scroll\s*\{[^}]*max-height:\s*min\(65vh,\s*42rem\)/s);
  assert.match(stylesheet, /\.admin-data-table-scroll thead th\s*\{[^}]*position:\s*sticky/s);
  assert.match(stylesheet, /scrollbar-color:\s*#[0-9a-f]{6}\s+#[0-9a-f]{6}/i);
});

test('recent orders and daily Z-report print tables remain outside the new scroller', () => {
  const scrollerUses = dashboardSource.match(/<AdminTableScroller /g) || [];
  assert.equal(scrollerUses.length, 2, 'only the customer directory and sales history should use the new scroller');

  assert.match(
    dashboardSource,
    /آخرین سفارشات ثبت‌شده[\s\S]*?<div className="overflow-x-auto">\s*<table className="w-full text-right text-xs">/,
    'the recent-orders table must retain its existing horizontal-scroll wrapper',
  );
  assert.match(
    dashboardSource,
    /<div className="print-only-container">[\s\S]*?<table className="w-full text-right text-\[9px\]">/,
    'the daily Z-report print table must remain in its dedicated print container',
  );
});


test('customer and sales history pages show ten rows before pagination', () => {
  assert.match(dashboardSource, /const customerPageSize = 10;/);
  assert.match(dashboardSource, /const historyOrdersPageSize = 10;/);
});

test('sales history does not duplicate the customer dossier link', () => {
  const historyTable = dashboardSource.match(/<AdminTableScroller ariaLabel="سوابق فروش و فاکتورها">([\\s\\S]*?)<\\/AdminTableScroller>/)?.[1] ?? '';
  assert.doesNotMatch(historyTable, /پرونده و فاکتورهای مشتری/);
});
