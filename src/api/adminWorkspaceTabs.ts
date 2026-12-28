/**
 * Workspace tab identity for the Admin panel (#269).
 *
 * The legacy tab strip identified a tab by its section only, so two POS tabs
 * could not exist at the same time. A workspace tab now carries a stable
 * instance id, which lets several tabs of one section live side by side and
 * gives each of them its own draft-storage key.
 */

export type AdminTabSection =
  | 'reports'
  | 'pos'
  | 'customers'
  | 'history'
  | 'menu'
  | 'sms'
  | 'club'
  | 'logs'
  | 'coupons'
  | 'settings';

export interface AdminWorkspaceTab {
  /** Unique instance id inside the workspace, e.g. `pos-2`. */
  id: string;
  section: AdminTabSection;
}

export const MAX_WORKSPACE_TABS = 12;
const MAX_TAB_ID_LENGTH = 32;
const TAB_ID_PATTERN = /^[a-z][a-z-]{0,15}-[1-9][0-9]{0,3}$/;
const ADMIN_TAB_SECTIONS: readonly AdminTabSection[] = [
  'reports',
  'pos',
  'customers',
  'history',
  'menu',
  'sms',
  'club',
  'logs',
  'coupons',
  'settings',
];

/**
 * Guards workspace navigation inputs. A tab instance id such as `pos-2` is
 * not a section: using it as a route target produced `/admin/pos-2` and the
 * SPA 404 page (#269 follow-up).
 */
export function isAdminTabSection(value: string): value is AdminTabSection {
  return (ADMIN_TAB_SECTIONS as readonly string[]).includes(value);
}

export function isAdminWorkspaceTabId(value: string): boolean {
  return value.length <= MAX_TAB_ID_LENGTH && TAB_ID_PATTERN.test(value);
}

function nextInstanceId(tabs: AdminWorkspaceTab[], section: AdminTabSection): string {
  let highest = 0;

  for (const tab of tabs) {
    if (tab.section !== section) continue;
    const match = /-([1-9][0-9]{0,3})$/.exec(tab.id);
    if (match) highest = Math.max(highest, Number(match[1]));
  }

  return `${section}-${highest + 1}`;
}

export function sectionOfTab(tabs: AdminWorkspaceTab[], tabId: string): AdminTabSection | null {
  return tabs.find((tab) => tab.id === tabId)?.section ?? null;
}

/**
 * Opens one more instance of a section. The first instance keeps the plain
 * `<section>-1` id so route links and stored drafts stay predictable.
 */
export function openSectionTab(
  tabs: AdminWorkspaceTab[],
  section: AdminTabSection,
): { tabs: AdminWorkspaceTab[]; tabId: string } {
  const tabId = nextInstanceId(tabs, section);

  return { tabs: [...tabs, { id: tabId, section }], tabId };
}

/**
 * Focuses the first instance of a section, or opens it when no tab shows that
 * section yet. Route navigation must not create duplicate tabs on every click.
 */
export function focusSectionTab(
  tabs: AdminWorkspaceTab[],
  section: AdminTabSection,
): { tabs: AdminWorkspaceTab[]; tabId: string } {
  const existing = tabs.find((tab) => tab.section === section);
  if (existing) return { tabs, tabId: existing.id };

  return openSectionTab(tabs, section);
}

export function closeTab(
  tabs: AdminWorkspaceTab[],
  tabId: string,
): { tabs: AdminWorkspaceTab[]; nextTabId: string | null } {
  const index = tabs.findIndex((tab) => tab.id === tabId);
  if (index === -1) return { tabs, nextTabId: tabs[0]?.id ?? null };

  const rest = tabs.filter((tab) => tab.id !== tabId);

  return { tabs: rest, nextTabId: rest[index]?.id ?? rest[index - 1]?.id ?? null };
}

export function reorderTabs(
  tabs: AdminWorkspaceTab[],
  sourceTabId: string,
  targetTabId: string,
): AdminWorkspaceTab[] {
  if (sourceTabId === targetTabId) return tabs;

  const from = tabs.findIndex((tab) => tab.id === sourceTabId);
  const to = tabs.findIndex((tab) => tab.id === targetTabId);
  if (from === -1 || to === -1) return tabs;

  const next = [...tabs];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);

  return next;
}

/** Number of open instances of a section, used for the tab label. */
export function countSectionTabs(tabs: AdminWorkspaceTab[], section: AdminTabSection): number {
  return tabs.filter((tab) => tab.section === section).length;
}

/**
 * Tab label. The first instance keeps the plain section title; later
 * instances get a Persian ordinal suffix so the operator can tell them apart.
 */
export function tabLabel(
  tabs: AdminWorkspaceTab[],
  tab: AdminWorkspaceTab,
  sectionTitles: Record<AdminTabSection, string>,
): string {
  const title = sectionTitles[tab.section];
  const instances = tabs.filter((candidate) => candidate.section === tab.section);
  if (instances.length < 2) return title;

  const ordinal = instances.findIndex((candidate) => candidate.id === tab.id) + 1;

  return `${title} (${toPersianDigits(ordinal)})`;
}

function toPersianDigits(value: number): string {
  return String(value).replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
}

export function canOpenMoreTabs(tabs: AdminWorkspaceTab[]): boolean {
  return tabs.length < MAX_WORKSPACE_TABS;
}
