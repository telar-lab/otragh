import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const dashboardSource = readFileSync(new URL('./components/AdminDashboard.tsx', import.meta.url), 'utf8');
const customerApiSource = readFileSync(new URL('./api/adminCustomers.ts', import.meta.url), 'utf8');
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

test('reorder completes first POS hydration before navigation so the empty draft cannot overwrite it', () => {
  const hydrationIndex = handler.indexOf('initialPosWorkspaceHydratedRef.current = true;');
  const workspaceReadyIndex = handler.indexOf('setPosWorkspaceHydrated(true);');
  const pendingResetIndex = handler.indexOf('setPosDraftRestorePending(false)');
  const blockedResetIndex = handler.indexOf('setPosDraftRestoreBlocked(false)');
  const focusIndex = handler.indexOf("focusAdminBrowserTab('pos')");
  assert.ok(hydrationIndex >= 0, 'reorder must close the first-hydration race');
  assert.ok(workspaceReadyIndex > hydrationIndex, 'POS draft persistence must be enabled after hydration is marked complete');
  assert.ok(pendingResetIndex > workspaceReadyIndex, 'a stale pending restore must not block the replacement draft');
  assert.ok(blockedResetIndex > pendingResetIndex, 'a stale restore warning must be cleared for the new draft');
  assert.ok(focusIndex > blockedResetIndex, 'hydration and stale restore guards must be resolved before navigating to POS');
});

test('reorder starts a fresh POS invoice and recalculates settlement, discounts and delivery fee', () => {
  assert.match(handler, /setPosIdempotencyKey\(createIdempotencyKey\('pos'\)\)/);
  assert.match(handler, /setPosPaymentMethod\(preserveSnappfood \? 'online' : 'pos'\)/);
  assert.match(handler, /setPosDeferredSettlement\(!preserveSnappfood\)/);
  assert.doesNotMatch(handler, /setPosPaymentMethod\(sourceOrder\.paymentMethod\)/);
  assert.match(handler, /setPosInitialPayment\(0\)/);
  assert.match(handler, /setPosCouponCode\(''\)/);
  assert.match(handler, /setPosIsSnappfood\(preserveSnappfood\)/);
  assert.match(handler, /setPosDeliveryType\(reorderContext\.deliveryType\)/);
  assert.match(handler, /setPosDeliveryFee\(currentDeliveryFee\)/);
  assert.match(handler, /settings\.deliveryFee/);
  assert.match(handler, /هزینه ارسال از نرخ پیش‌فرض فعلی فروشگاه بارگذاری شده است/);
  assert.doesNotMatch(handler, /reorderContext\.deliveryFee/);
  assert.match(handler, /setPosPackagingType\(reorderContext\.packagingType\)/);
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


test('reorder blocks archived customers before mutating the destination POS draft', () => {
  assert.match(customerApiSource, /archivedAt: c\\.archived_at \\?\\? null/);
  const archivedGuard = handler.indexOf('if (reorderCust.archivedAt)');
  const cartMutation = handler.indexOf('setPosCart(reordered)');
  assert.ok(archivedGuard >= 0 && archivedGuard < cartMutation, 'archived customer must be rejected before destination draft mutation');
  assert.match(handler, /fetchAdminCustomer\\(reorderContext\\.customerId\\)/);
});

test('reorder refuses to silently omit deleted, unavailable or non-replayable source lines', () => {
  assert.match(handler, /item\.unrestorableOptionsCount \?\? 0/);
  assert.match(handler, /گزینه‌های قدیمی قابل بازیابی نیستند/);
  const unavailableGuard = handler.indexOf('if (unavailable.length > 0) {');
  const cartMutation = handler.indexOf('setPosCart(reordered)');
  assert.ok(unavailableGuard >= 0 && unavailableGuard < cartMutation, 'any unavailable source line must abort before the destination draft is mutated');
  assert.match(handler.slice(unavailableGuard, cartMutation), /alert\([\s\S]*?\);[\s\S]*?return;/);
  assert.match(handler, /menuItem\.dailyStock < item\.quantity/);
});
