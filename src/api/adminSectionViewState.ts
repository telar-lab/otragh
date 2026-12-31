/**
 * Per-tab view state for non-POS Admin workspace sections (#269).
 *
 * AdminDashboard keeps one shared set of React state hooks for the visible
 * section. When two tabs of the same section are open (for example two
 * Customers tabs), each tab must keep its own filters, search, sort and page.
 * This module stores an isolated snapshot per workspace tab id; the component
 * captures the current values before a tab switch and restores the target
 * tab's snapshot (or fresh defaults) afterwards.
 */

export type CustomerSortField =
  | 'newest'
  | 'membershipCode'
  | 'customerCode'
  | 'name'
  | 'totalOrders'
  | 'totalSpent'
  | 'joinDate'
  | 'lastPurchaseAt'
  | 'outstanding';
export type SortOrder = 'asc' | 'desc';
export type DashboardDateFilter = 'all' | 'today' | 'yesterday' | 'last7' | 'last30' | 'single_day' | 'custom';

export interface CustomersSectionState {
  sortField: CustomerSortField;
  sortOrder: SortOrder;
  page: number;
  filter: 'all' | 'churn';
  search: string;
}

export interface HistorySectionState {
  dateFilter: 'all' | 'today' | 'yesterday' | 'last7' | 'custom';
  startDate: string;
  endDate: string;
  statusFilter: string;
  paymentFilter: string;
  channelFilter: 'all' | 'snappfood' | 'direct';
  paymentStatusFilter: 'all' | 'paid' | 'unpaid' | 'pending' | 'failed';
  debtFilter: 'all' | 'open' | 'deferred' | 'paid';
  orderTypeFilter: 'all' | 'normal' | 'preorder';
  invoiceSmsFilter: 'all' | 'sent' | 'unsent';
  searchQuery: string;
  page: number;
}

export interface ReportsSectionState {
  dateFilter: DashboardDateFilter;
  singleDate: string;
  startDate: string;
  endDate: string;
  appliedSingleDate: string;
  appliedStartDate: string;
  appliedEndDate: string;
  soldItemsViewMode: 'all' | 'top5';
  soldItemsSortBy: 'quantity' | 'revenue';
  soldItemsPage: number;
  dashboardOrdersPage: number;
}

export interface MenuSectionState {
  search: string;
  categoryFilter: string;
}

export type AdminSectionViewSnapshot =
  | { section: 'customers'; state: CustomersSectionState }
  | { section: 'history'; state: HistorySectionState }
  | { section: 'reports'; state: ReportsSectionState }
  | { section: 'menu'; state: MenuSectionState };

export type AdminSectionViewStateMap = Record<string, AdminSectionViewSnapshot>;

export function createDefaultAdminSectionViewState(
  section: 'customers' | 'history' | 'reports' | 'menu',
  today: string,
): AdminSectionViewSnapshot {
  switch (section) {
    case 'customers':
      return { section: 'customers', state: { sortField: 'customerCode', sortOrder: 'asc', page: 1, filter: 'all', search: '' } };
    case 'history':
      return {
        section: 'history',
        state: {
          dateFilter: 'all', startDate: today, endDate: today, statusFilter: 'all',
          paymentFilter: 'all', channelFilter: 'all', paymentStatusFilter: 'all',
          debtFilter: 'all', orderTypeFilter: 'all', invoiceSmsFilter: 'all', searchQuery: '', page: 1,
        },
      };
    case 'reports':
      return {
        section: 'reports',
        state: {
          dateFilter: 'all', singleDate: today, startDate: today, endDate: today,
          appliedSingleDate: today, appliedStartDate: today, appliedEndDate: today,
          soldItemsViewMode: 'all', soldItemsSortBy: 'quantity', soldItemsPage: 1, dashboardOrdersPage: 1,
        },
      };
    case 'menu':
      return { section: 'menu', state: { search: '', categoryFilter: 'all' } };
  }
}

export function setAdminSectionViewState(
  map: AdminSectionViewStateMap,
  tabId: string,
  snapshot: AdminSectionViewSnapshot,
): AdminSectionViewStateMap {
  return { ...map, [tabId]: { section: snapshot.section, state: { ...snapshot.state } } as AdminSectionViewSnapshot };
}

export function getAdminSectionViewState(map: AdminSectionViewStateMap, tabId: string): AdminSectionViewSnapshot | undefined {
  return map[tabId];
}

export function deleteAdminSectionViewState(map: AdminSectionViewStateMap, tabId: string): AdminSectionViewStateMap {
  if (!(tabId in map)) return map;
  const next = { ...map };
  delete next[tabId];
  return next;
}
