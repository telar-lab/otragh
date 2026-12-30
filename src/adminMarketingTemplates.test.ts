import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const marketingSource = readFileSync(new URL('./components/AdminDiscountCodes.tsx', import.meta.url), 'utf8');
const dashboardSource = readFileSync(new URL('./components/AdminDashboard.tsx', import.meta.url), 'utf8');

test('campaign title and reusable template name are independent fields', () => {
  assert.match(marketingSource, /const \[campaignTitle, setCampaignTitle\] = useState\(''\)/);
  assert.match(marketingSource, /const \[templateName, setTemplateName\] = useState\(''\)/);
  assert.match(marketingSource, /title: templateName\.trim\(\)/);
  assert.match(marketingSource, /title: campaignTitle\.trim\(\)/);
  assert.match(marketingSource, /value=\{templateName\}/);
});

test('marketing module is named by its business purpose, not only discount codes', () => {
  assert.match(marketingSource, /بازاریابی و کمپین‌ها/);
  assert.match(dashboardSource, /بازاریابی و کمپین‌ها/);
});
