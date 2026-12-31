import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import {
  createEmptyPosInstance,
  deletePosInstance,
  getPosInstance,
  hasUnsavedPosInstance,
  posDraftInstanceId,
  setPosInstance,
  type PosInstanceState,
} from './adminPosInstances';

function instance(overrides: Partial<PosInstanceState> = {}): PosInstanceState {
  return { ...createEmptyPosInstance('pos-test-key-0001'), ...overrides };
}

describe('posDraftInstanceId', () => {
  it('keeps the legacy key for the first POS tab and isolates later tabs', () => {
    assert.equal(posDraftInstanceId('pos-1'), 'default');
    assert.equal(posDraftInstanceId('pos-2'), 'pos-2');
    assert.equal(posDraftInstanceId('pos-12'), 'pos-12');
  });

  it('falls back to the default key for unsafe or malformed tab ids', () => {
    assert.equal(posDraftInstanceId('pos'), 'default');
    assert.equal(posDraftInstanceId('POS-2'), 'default');
    assert.equal(posDraftInstanceId('pos-0'), 'default');
    assert.equal(posDraftInstanceId('../../secret'), 'default');
  });
});

describe('POS draft loss detection', () => {
  it('only treats operator-entered POS data as an unsaved draft', () => {
    assert.equal(hasUnsavedPosInstance(instance()), false);
    assert.equal(hasUnsavedPosInstance(instance({ cart: [{ menuItemId: '10', name: 'پیتزا', price: 250000, quantity: 1, unit: 'count' }] })), true);
    assert.equal(hasUnsavedPosInstance(instance({ customerId: 'customer-1' })), true);
    assert.equal(hasUnsavedPosInstance(instance({ discount: 1000 })), true);
    assert.equal(hasUnsavedPosInstance(instance({ deliveryType: 'delivery' })), true);
    assert.equal(hasUnsavedPosInstance(null), false);
  });
});

describe('successful POS submission cleanup contract', () => {
  it('clears only the active instance after the server confirms the invoice', () => {
    const source = readFileSync(new URL('../components/AdminDashboard.tsx', import.meta.url), 'utf8');
    const confirmed = source.indexOf("// The server confirmed the order. Only this workspace tab's draft is discarded.");
    assert.ok(confirmed >= 0, 'successful server response boundary must be explicit');
    const instanceCleanup = source.indexOf('deletePosInstance(posInstancesRef.current, activeTabId)', confirmed);
    const draftCleanup = source.indexOf('clearAdminPosDraft(adminUserId, undefined, posDraftInstanceId(activeTabId))', confirmed);
    assert.ok(instanceCleanup > confirmed, 'only the active in-memory instance is removed after success');
    assert.ok(draftCleanup > instanceCleanup, 'only the active persisted draft is removed after success');
  });
});

describe('POS workspace instance isolation', () => {
  it('keeps two POS tabs with different customers and carts side by side', () => {
    let map = {};
    const first = instance({
      customerId: 'customer-1',
      cart: [{ menuItemId: '10', name: 'پیتزا', price: 250000, quantity: 1, unit: 'count' }],
      idempotencyKey: 'pos-first-key-0001',
    });
    const second = instance({
      customerId: 'customer-2',
      cart: [{ menuItemId: '20', name: 'نوشابه', price: 30000, quantity: 2, unit: 'count' }],
      discount: 15000,
      paymentMethod: 'cash',
      deferredSettlement: true,
      initialPayment: 20000,
      idempotencyKey: 'pos-second-key-0002',
    });

    map = setPosInstance(map, 'pos-1', first);
    map = setPosInstance(map, 'pos-2', second);

    assert.equal(getPosInstance(map, 'pos-1')?.customerId, 'customer-1');
    assert.equal(getPosInstance(map, 'pos-2')?.customerId, 'customer-2');
    assert.equal(getPosInstance(map, 'pos-1')?.cart[0].menuItemId, '10');
    assert.equal(getPosInstance(map, 'pos-2')?.cart[0].menuItemId, '20');
    assert.equal(getPosInstance(map, 'pos-1')?.discount, 0);
    assert.equal(getPosInstance(map, 'pos-2')?.discount, 15000);
    assert.equal(getPosInstance(map, 'pos-1')?.initialPayment, 0);
    assert.equal(getPosInstance(map, 'pos-2')?.initialPayment, 20000);
    assert.equal(getPosInstance(map, 'pos-1')?.deferredSettlement, false);
    assert.equal(getPosInstance(map, 'pos-2')?.deferredSettlement, true);
    assert.notEqual(
      getPosInstance(map, 'pos-1')?.idempotencyKey,
      getPosInstance(map, 'pos-2')?.idempotencyKey,
    );
  });

  it('returns a fresh snapshot when a tab is captured after editing', () => {
    let map = setPosInstance({}, 'pos-1', instance({ customerId: 'customer-1' }));
    map = setPosInstance(map, 'pos-1', instance({ customerId: 'customer-9' }));

    assert.equal(getPosInstance(map, 'pos-1')?.customerId, 'customer-9');
  });

  it('closing one tab never removes the other tab snapshot', () => {
    let map = setPosInstance({}, 'pos-1', instance({ customerId: 'customer-1' }));
    map = setPosInstance(map, 'pos-2', instance({ customerId: 'customer-2' }));

    map = deletePosInstance(map, 'pos-1');

    assert.equal(getPosInstance(map, 'pos-1'), null);
    assert.equal(getPosInstance(map, 'pos-2')?.customerId, 'customer-2');
  });

  it('returns the same map when deleting an unknown tab', () => {
    const map = setPosInstance({}, 'pos-1', instance());

    assert.equal(deletePosInstance(map, 'pos-3'), map);
  });
});

describe('closing workspace tabs', () => {
  it('clears the live POS form when its owning tab is removed', () => {
    const source = readFileSync(new URL('../components/AdminDashboard.tsx', import.meta.url), 'utf8');
    const start = source.indexOf('const clearPosInstanceState = useCallback((tabId: string) => {');
    const end = source.indexOf('const restorePosState = useCallback', start);
    assert.ok(start >= 0 && end > start, 'POS instance cleanup callback must remain discoverable');
    const cleanup = source.slice(start, end);
    assert.match(cleanup, /posStateTabIdRef\.current === tabId/);
    assert.match(cleanup, /applyPosInstanceState\(tabId, createEmptyPosInstance\(createIdempotencyKey\('pos'\)\)\)/);
  });


  it('exposes stable section identity on workspace tabs for deterministic lifecycle checks', () => {
    const source = readFileSync(new URL('../components/AdminDashboard.tsx', import.meta.url), 'utf8');
    const tabMarkupStart = source.indexOf('role="tab"');
    const tabMarkup = source.slice(tabMarkupStart, tabMarkupStart + 500);
    assert.ok(tabMarkupStart >= 0, 'workspace tab markup must remain discoverable');
    assert.match(tabMarkup, /data-testid="admin-workspace-tab"/);
    assert.match(tabMarkup, /data-tab-id=\{tabKey\}/);
    assert.match(tabMarkup, /data-tab-section=\{tab\.section\}/);
  });

  it('clears all orphaned drafts and the live form when the final POS tab closes', () => {
    const source = readFileSync(new URL('../components/AdminDashboard.tsx', import.meta.url), 'utf8');
    const start = source.indexOf('const closeAdminBrowserTab = useCallback((tabId: string) => {');
    const end = source.indexOf('const closeOtherAdminBrowserTabs', start);
    assert.ok(start >= 0 && end > start, 'POS tab close callback must remain discoverable');
    const closeHandler = source.slice(start, end);
    assert.match(closeHandler, /tabToClose\.section === 'pos' && !result\.tabs\.some\(tab => tab\.section === 'pos'\)/);
    assert.match(closeHandler, /clearAllAdminPosDrafts\(adminUserId\)/);
    assert.match(closeHandler, /applyPosInstanceState\(tabId, createEmptyPosInstance\(createIdempotencyKey\('pos'\)\)\)/);
  });
});
