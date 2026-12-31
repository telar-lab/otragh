import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createDefaultAdminSectionViewState,
  deleteAdminSectionViewState,
  getAdminSectionViewState,
  setAdminSectionViewState,
  type AdminSectionViewStateMap,
} from './adminSectionViewState';

const TODAY = '2026-12-31';

describe('admin section view state isolation (#269)', () => {
  it('creates independent default snapshots for duplicate non-POS sections', () => {
    const customersA = createDefaultAdminSectionViewState('customers', TODAY);
    const customersB = createDefaultAdminSectionViewState('customers', TODAY);
    assert.deepEqual(customersA, customersB);
    assert.notEqual(customersA, customersB);
    assert.equal(customersA.section, 'customers');
    assert.equal(customersB.section, 'customers');
    if (customersA.section !== 'customers' || customersB.section !== 'customers') return;
    customersA.state.page = 3;
    customersA.state.search = 'علی';
    assert.equal(customersB.state.page, 1);
    assert.equal(customersB.state.search, '');
  });

  it('keeps duplicate history instances separate from each other and other sections', () => {
    let map: AdminSectionViewStateMap = {};
    const a = createDefaultAdminSectionViewState('history', TODAY);
    const b = createDefaultAdminSectionViewState('history', TODAY);
    assert.equal(a.section, 'history');
    assert.equal(b.section, 'history');
    if (a.section !== 'history' || b.section !== 'history') return;
    a.state.statusFilter = 'completed';
    a.state.page = 4;
    b.state.dateFilter = 'today';

    map = setAdminSectionViewState(map, 'history-1', a);
    map = setAdminSectionViewState(map, 'history-2', b);

    assert.deepEqual(getAdminSectionViewState(map, 'history-1'), a);
    assert.deepEqual(getAdminSectionViewState(map, 'history-2'), b);
    assert.notEqual(getAdminSectionViewState(map, 'history-1'), getAdminSectionViewState(map, 'history-2'));

    const customers = createDefaultAdminSectionViewState('customers', TODAY);
    assert.equal(customers.section, 'customers');
    if (customers.section !== 'customers') return;
    customers.state.sortField = 'outstanding';
    map = setAdminSectionViewState(map, 'customers-2', customers);
    assert.deepEqual(getAdminSectionViewState(map, 'history-2'), b);
  });

  it('returns fresh defaults for a duplicate tab without a snapshot and after deletion', () => {
    let map: AdminSectionViewStateMap = {};
    const reports = createDefaultAdminSectionViewState('reports', TODAY);
    assert.equal(reports.section, 'reports');
    if (reports.section !== 'reports') return;
    reports.state.soldItemsViewMode = 'top5';
    reports.state.dashboardOrdersPage = 2;
    map = setAdminSectionViewState(map, 'reports-2', reports);
    assert.equal(getAdminSectionViewState(map, 'reports-1'), undefined);
    assert.deepEqual(getAdminSectionViewState(map, 'reports-2'), reports);

    map = deleteAdminSectionViewState(map, 'reports-2');
    assert.equal(getAdminSectionViewState(map, 'reports-2'), undefined);

    const fresh = createDefaultAdminSectionViewState('reports', TODAY);
    assert.equal(fresh.section, 'reports');
    if (fresh.section !== 'reports') return;
    assert.equal(fresh.state.soldItemsViewMode, 'all');
    assert.equal(fresh.state.dashboardOrdersPage, 1);
  });

  it('does not alias caller state into the snapshot map', () => {
    const customers = createDefaultAdminSectionViewState('customers', TODAY);
    assert.equal(customers.section, 'customers');
    if (customers.section !== 'customers') return;
    customers.state.search = 'initial';
    const map = setAdminSectionViewState({}, 'customers-1', customers);
    customers.state.search = 'mutated-after-set';
    const stored = getAdminSectionViewState(map, 'customers-1');
    assert.equal(stored?.section, 'customers');
    if (stored?.section !== 'customers') return;
    assert.equal(stored.state.search, 'initial');
  });
});
