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
