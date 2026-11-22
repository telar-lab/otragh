import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeNextTabsAfterClose } from './utils';

describe('computeNextTabsAfterClose', () => {
  it('focuses the next sibling tab when closing the active first or middle tab', () => {
    const res = computeNextTabsAfterClose({
      openTabs: ['tab-a', 'tab-b', 'tab-c'],
      closedTab: 'tab-b',
      activeTab: 'tab-b',
      isNewTabScreen: false,
    });
    assert.deepEqual(res, {
      changed: true,
      nextOpenTabs: ['tab-a', 'tab-c'],
      nextActiveTab: 'tab-c',
      nextIsNewTabScreen: false,
      shouldNavigateToActive: true,
    });
  });

  it('keeps the active tab unchanged when closing an inactive middle tab', () => {
    const res = computeNextTabsAfterClose({
      openTabs: ['tab-a', 'tab-b', 'tab-c'],
      closedTab: 'tab-b',
      activeTab: 'tab-a',
      isNewTabScreen: false,
    });
    assert.deepEqual(res, {
      changed: true,
      nextOpenTabs: ['tab-a', 'tab-c'],
      nextActiveTab: 'tab-a',
      nextIsNewTabScreen: false,
      shouldNavigateToActive: false,
    });
  });

  it('falls back to the new last tab when closing the active last tab', () => {
    const res = computeNextTabsAfterClose({
      openTabs: ['tab-a', 'tab-b', 'tab-c'],
      closedTab: 'tab-c',
      activeTab: 'tab-c',
      isNewTabScreen: false,
    });
    assert.deepEqual(res, {
      changed: true,
      nextOpenTabs: ['tab-a', 'tab-b'],
      nextActiveTab: 'tab-b',
      nextIsNewTabScreen: false,
      shouldNavigateToActive: true,
    });
  });

  it('switches to new-tab screen without navigating when closing the sole remaining tab', () => {
    const res = computeNextTabsAfterClose({
      openTabs: ['tab-only'],
      closedTab: 'tab-only',
      activeTab: 'tab-only',
      isNewTabScreen: false,
    });
    assert.deepEqual(res, {
      changed: true,
      nextOpenTabs: [],
      nextActiveTab: 'tab-only',
      nextIsNewTabScreen: true,
      shouldNavigateToActive: false,
    });
  });
});
