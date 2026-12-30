import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const dashboardSource = readFileSync(new URL('./components/AdminDashboard.tsx', import.meta.url), 'utf8');
const start = dashboardSource.indexOf('const handleAdminReorder = async (order: Order) => {');
const end = dashboardSource.indexOf('// Today\'s EOD data calculated from active in-memory orders', start);
const handler = dashboardSource.slice(start, end);

test('reorder focuses the destination POS tab before applying the restored invoice draft', () => {
  assert.ok(start >= 0 && end > start, 'the reorder handler must remain discoverable');
  assert.ok(
    handler.indexOf("focusAdminBrowserTab('pos')") < handler.indexOf('setPosCart(reordered)'),
    'POS tab restoration must happen before the copied customer and cart are applied',
  );
});

test('reorder starts a fresh POS invoice and does not inherit old settlement or campaign state', () => {
  assert.match(handler, /setPosIdempotencyKey\(createIdempotencyKey\('pos'\)\)/);
  assert.match(handler, /setPosPaymentMethod\(preserveSnappfood \? 'online' : 'pos'\)/);
  assert.match(handler, /setPosDeferredSettlement\(!preserveSnappfood\)/);
  assert.doesNotMatch(handler, /setPosPaymentMethod\(sourceOrder\.paymentMethod\)/);
  assert.match(handler, /setPosInitialPayment\(0\)/);
  assert.match(handler, /setPosCouponCode\(''\)/);
  assert.match(handler, /setPosIsSnappfood\(preserveSnappfood\)/);
  assert.match(handler, /setPosDeliveryType\(reorderContext\.deliveryType\)/);
  assert.match(handler, /setPosDeliveryFee\(reorderContext\.deliveryFee\)/);
  assert.match(handler, /setPosPackagingType\(reorderContext\.packagingType\)/);
});


test('reorder and POS draft preserve item option snapshots through the API boundary', () => {
  assert.match(handler, /const reordered: OrderItem\[\] = \[\]/);
  assert.match(handler, /fetchAdminMenuItemDetails\(item\.menuItemId\)/);
  assert.match(handler, /reconcileReorderOptionSelection\(/);
  assert.match(handler, /price: menuItem\.price \+ optionDelta/);
  assert.match(dashboardSource, /items: posCart\.map\(\(\{ menuItemId, quantity, options \}\) => \(\{ menuItemId, quantity, options \}\)\)/);
  assert.match(dashboardSource, /options: \(it\.options \?\? \[\]\)\.map\(\(option\) => \(\{ value_id: option\.valueId \}\)\)/);
});


test('reorder refuses to silently omit deleted or non-replayable option snapshots', () => {
  assert.match(handler, /item\.unrestorableOptionsCount \?\? 0/);
  assert.match(handler, /گزینه‌های قدیمی قابل بازیابی نیستند/);
});

test('online reorder uses current server item details before consulting the cached catalog', () => {
  const detailLookup = handler.indexOf('fetchAdminMenuItemDetails(item.menuItemId)');
  const cachedLookup = handler.indexOf("menuItems.find((candidate) => candidate.id === item.menuItemId)");
  assert.ok(detailLookup >= 0, 'online reorder must load authoritative current menu item details');
  assert.ok(cachedLookup > detailLookup, 'the in-memory catalog is only a fallback after the authoritative API path');
  assert.match(handler, /The mounted Admin catalog is a UI cache and may be stale/);
});
