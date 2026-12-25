import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createOrderHistoryScanController,
  isOrderHistorySnapshotCurrent,
  type OrderHistoryScanController,
} from './orderRefreshPolicy';

describe('isOrderHistorySnapshotCurrent', () => {
  it('accepts a full-history snapshot when no local order mutation occurred during the scan', () => {
    assert.equal(isOrderHistorySnapshotCurrent(4, 4), true);
  });

  it('rejects a full-history snapshot when a local order mutation occurred after the scan started', () => {
    assert.equal(isOrderHistorySnapshotCurrent(4, 5), false);
  });
});

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

type Harness = {
  controller: OrderHistoryScanController<string>;
  applied: string[];
  errors: unknown[];
  loadingEvents: boolean[];
  scans: number;
  setMutationVersion: (value: number) => void;
  completeNextScan: (value: string) => void;
  failNextScan: (error: unknown) => void;
  pendingScans: number;
};

function createHarness(): Harness {
  let mutationVersion = 0;
  let scans = 0;
  const applied: string[] = [];
  const errors: unknown[] = [];
  const loadingEvents: boolean[] = [];
  const queue: ReturnType<typeof createDeferred<string>>[] = [];

  const controller = createOrderHistoryScanController<string>({
    scan: () => {
      scans += 1;
      const deferred = createDeferred<string>();
      queue.push(deferred);
      return deferred.promise;
    },
    apply: (snapshot) => {
      applied.push(snapshot);
    },
    onError: (error) => {
      errors.push(error);
    },
    getMutationVersion: () => mutationVersion,
    onLoadingChange: (loading) => {
      loadingEvents.push(loading);
    },
  });

  return {
    controller,
    applied,
    errors,
    loadingEvents,
    get scans() {
      return scans;
    },
    get pendingScans() {
      return queue.length;
    },
    setMutationVersion: (value: number) => {
      mutationVersion = value;
    },
    completeNextScan: (value: string) => {
      const deferred = queue.shift();
      assert.ok(deferred, 'expected a pending scan');
      deferred.resolve(value);
    },
    failNextScan: (error: unknown) => {
      const deferred = queue.shift();
      assert.ok(deferred, 'expected a pending scan');
      deferred.reject(error);
    },
  };
}

async function flush() {
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
}

describe('createOrderHistoryScanController', () => {
  it('applies a full-history snapshot when no mutation happened during the scan', async () => {
    const harness = createHarness();
    const pending = harness.controller.refresh();

    assert.equal(harness.scans, 1);
    harness.completeNextScan('snapshot-1');
    await pending;

    assert.deepEqual(harness.applied, ['snapshot-1']);
    assert.deepEqual(harness.errors, []);
  });

  it('discards a stale snapshot when a mutation lands while the scan is in flight', async () => {
    const harness = createHarness();
    const pending = harness.controller.refresh();

    // A local order mutation (create/edit/void/payment sync) happens mid-scan.
    harness.setMutationVersion(1);
    harness.completeNextScan('stale-snapshot');
    await pending;

    assert.deepEqual(harness.applied, [], 'an older snapshot must never replace newer local state');
    assert.deepEqual(harness.errors, []);
  });

  it('runs exactly one follow-up scan after the stale one, and applies the fresh result', async () => {
    const harness = createHarness();
    const pending = harness.controller.refresh();

    harness.setMutationVersion(1);
    harness.completeNextScan('stale-snapshot');
    await pending;
    await flush();

    assert.equal(harness.scans, 2, 'a follow-up scan must start after the stale one finished');

    harness.completeNextScan('fresh-snapshot');
    await flush();

    assert.deepEqual(harness.applied, ['fresh-snapshot']);
    assert.equal(harness.scans, 2, 'the follow-up must not loop when no new mutation arrives');
  });

  it('keeps a visible loading intent across the follow-up scan', async () => {
    const harness = createHarness();
    const pending = harness.controller.refresh(); // visible (non-silent)

    assert.deepEqual(harness.loadingEvents, [true]);
    harness.setMutationVersion(1);
    harness.completeNextScan('stale-snapshot');
    await pending;
    await flush();

    assert.deepEqual(
      harness.loadingEvents,
      [true],
      'the first scan must keep loading true while the follow-up is pending',
    );

    harness.completeNextScan('fresh-snapshot');
    await flush();

    assert.deepEqual(harness.loadingEvents, [true, false]);
  });

  it('shares one in-flight scan between concurrent callers instead of starting a second one', async () => {
    const harness = createHarness();
    const first = harness.controller.refresh({ silent: true });
    const second = harness.controller.refresh();

    assert.equal(harness.scans, 1, 'concurrent refreshes must reuse the in-flight scan');
    assert.deepEqual(harness.loadingEvents, [false, true], 'a visible caller promotes the loading state');

    harness.completeNextScan('snapshot-1');
    await Promise.all([first, second]);

    assert.deepEqual(harness.applied, ['snapshot-1']);
    assert.deepEqual(harness.loadingEvents, [false, true, false]);
  });

  it('reports a scan failure without applying a partial snapshot and without a follow-up', async () => {
    const harness = createHarness();
    const pending = harness.controller.refresh();
    const failure = new Error('history scan failed');

    harness.failNextScan(failure);
    await pending;
    await flush();

    assert.deepEqual(harness.applied, []);
    assert.deepEqual(harness.errors, [failure]);
    assert.equal(harness.scans, 1, 'a failed scan must not trigger an automatic follow-up loop');
  });
});
