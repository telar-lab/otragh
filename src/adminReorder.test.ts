import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const dashboardSource = readFileSync(new URL('./components/AdminDashboard.tsx', import.meta.url), 'utf8');
const start = dashboardSource.indexOf('const handleAdminReorder = async (order: Order) => {');
const end = dashboardSource.indexOf('// Today\'s EOD data calculated from active in-memory orders', start);
const handler = dashboardSource.slice(start, end);

test('reorder persists the complete draft to the destination POS tab before applying it', () => {
  assert.ok(start >= 0 && end > start, 'the reorder handler must remain discoverable');
  const focusIndex = handler.indexOf("const targetPosTabId = focusAdminBrowserTab('pos')");
  const persistIndex = handler.indexOf('posInstancesRef.current = setPosInstance(posInstancesRef.current, targetPosTabId, reorderedPosState)');
  const applyIndex = handler.indexOf('applyPosInstanceState(targetPosTabId, reorderedPosState)');
  assert.ok(focusIndex >= 0, 'reorder must resolve the destination POS tab');
  assert.ok(persistIndex > focusIndex, 'the complete draft must be stored under the destination tab id');
  assert.ok(applyIndex > persistIndex, 'the same persisted snapshot must then be applied to the live POS editor');
});

test('reorder creates a fresh unpaid POS snapshot without inheriting old settlement or campaign state', () => {
  assert.match(handler, /const reorderedPosState: PosInstanceState = \{/);
  assert.match(handler, /idempotencyKey: createIdempotencyKey\('pos'\)/);
  assert.match(handler, /paymentMethod: preserveSnappfood \? 'online' : 'pos'/);
  assert.match(handler, /deferredSettlement: !preserveSnappfood/);
  assert.doesNotMatch(handler, /paymentMethod: sourceOrder\.paymentMethod/);
  assert.match(handler, /initialPayment: 0/);
  assert.match(handler, /couponCode: ''/);
  assert.match(handler, /isSnappfood: preserveSnappfood/);
  assert.match(handler, /deliveryType: reorderContext\.deliveryType/);
  assert.match(handler, /deliveryFee: reorderContext\.deliveryFee/);
  assert.match(handler, /packagingType: reorderContext\.packagingType/);
});


test('reorder and POS draft preserve item option snapshots through the API boundary', () => {
  assert.match(handler, /const reordered: OrderItem\[\] = \[\]/);
  assert.match(handler, /fetchAdminMenuItemDetails\(item\.menuItemId\)/);
  assert.match(handler, /menuItem = mapApiMenuItem\(currentItem\)/);
  assert.match(handler, /paginated Admin catalog may not contain an older invoice item/);
  assert.match(handler, /reconcileReorderOptionSelection\(/);
  assert.match(handler, /price: menuItem\.price \+ optionDelta/);
  assert.match(dashboardSource, /items: posCart\.map\(\(\{ menuItemId, quantity, options \}\) => \(\{ menuItemId, quantity, options \}\)\)/);
  assert.match(dashboardSource, /options: \(it\.options \?\? \[\]\)\.map\(\(option\) => \(\{ value_id: option\.valueId \}\)\)/);
});


test('reorder refuses to silently omit deleted or non-replayable option snapshots', () => {
  assert.match(handler, /item\.unrestorableOptionsCount \?\? 0/);
  assert.match(handler, /گزینه‌های قدیمی قابل بازیابی نیستند/);
});
