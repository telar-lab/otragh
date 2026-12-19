import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isOrderHistorySnapshotCurrent } from './orderRefreshPolicy';

describe('isOrderHistorySnapshotCurrent', () => {
  it('accepts a full-history snapshot when no local order mutation occurred during the scan', () => {
    assert.equal(isOrderHistorySnapshotCurrent(4, 4), true);
  });

  it('rejects a full-history snapshot when a local order mutation occurred after the scan started', () => {
    assert.equal(isOrderHistorySnapshotCurrent(4, 5), false);
  });

  it('accepts a snapshot started after the most recent local mutation', () => {
    assert.equal(isOrderHistorySnapshotCurrent(5, 5), true);
  });
});
