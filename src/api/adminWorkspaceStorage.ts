import type { AdminWorkspaceTab, AdminTabSection } from './adminWorkspaceTabs';
import { isAdminTabSection, isAdminWorkspaceTabId } from './adminWorkspaceTabs';

export interface AdminWorkspaceSnapshot {
  version: 1;
  updatedAt: number;
  tabs: AdminWorkspaceTab[];
  activeTabId: string;
  isNewTabScreen: boolean;
}

export type WorkspaceStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export const ADMIN_WORKSPACE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const KEY_PREFIX = 'otragh:admin:workspace:v1:';

export function adminWorkspaceStorageKey(adminUserId: string): string {
  return `${KEY_PREFIX}${encodeURIComponent(adminUserId)}`;
}

function validTabs(value: unknown): AdminWorkspaceTab[] | null {
  if (!Array.isArray(value) || value.length > 12) return null;
  const ids = new Set<string>();
  const tabs: AdminWorkspaceTab[] = [];
  for (const candidate of value) {
    if (!candidate || typeof candidate !== 'object') return null;
    const item = candidate as Record<string, unknown>;
    if (typeof item.id !== 'string' || !isAdminWorkspaceTabId(item.id)
      || typeof item.section !== 'string' || !isAdminTabSection(item.section)
      || !item.id.startsWith(`${item.section}-`) || ids.has(item.id)) return null;
    ids.add(item.id);
    tabs.push({ id: item.id, section: item.section as AdminTabSection });
  }
  return tabs;
}

export function readAdminWorkspace(
  adminUserId: string,
  fallbackSection: AdminTabSection,
  now = Date.now(),
  storage: WorkspaceStorage | null = typeof window === 'undefined' ? null : (() => {
    try { return window.sessionStorage; } catch { return null; }
  })(),
): AdminWorkspaceSnapshot {
  const fallback: AdminWorkspaceSnapshot = {
    version: 1, updatedAt: now,
    tabs: [{ id: `${fallbackSection}-1`, section: fallbackSection }],
    activeTabId: `${fallbackSection}-1`, isNewTabScreen: false,
  };
  if (!adminUserId || !storage) return fallback;
  try {
    const raw = storage.getItem(adminWorkspaceStorageKey(adminUserId));
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    const item = parsed as Record<string, unknown>;
    const tabs = validTabs(item.tabs);
    if (item.version !== 1 || typeof item.updatedAt !== 'number'
      || !Number.isFinite(item.updatedAt) || item.updatedAt > now + 300000
      || now - item.updatedAt > ADMIN_WORKSPACE_TTL_MS || !tabs
      || typeof item.activeTabId !== 'string'
      || typeof item.isNewTabScreen !== 'boolean'
      || (tabs.length === 0 ? (!item.isNewTabScreen || item.activeTabId !== '') : !tabs.some(tab => tab.id === item.activeTabId))) return fallback;
    return { version: 1, updatedAt: item.updatedAt, tabs, activeTabId: item.activeTabId, isNewTabScreen: item.isNewTabScreen };
  } catch { return fallback; }
}

export function saveAdminWorkspace(
  adminUserId: string,
  snapshot: Omit<AdminWorkspaceSnapshot, 'version' | 'updatedAt'>,
  now = Date.now(),
  storage: WorkspaceStorage | null = typeof window === 'undefined' ? null : (() => {
    try { return window.sessionStorage; } catch { return null; }
  })(),
): void {
  if (!adminUserId || !storage) return;
  const tabs = validTabs(snapshot.tabs);
  if (!tabs || (tabs.length === 0 ? (!snapshot.isNewTabScreen || snapshot.activeTabId !== '') : !tabs.some(tab => tab.id === snapshot.activeTabId))) return;
  try {
    storage.setItem(adminWorkspaceStorageKey(adminUserId), JSON.stringify({
      version: 1, updatedAt: now, tabs, activeTabId: snapshot.activeTabId,
      isNewTabScreen: Boolean(snapshot.isNewTabScreen),
    } satisfies AdminWorkspaceSnapshot));
  } catch { /* Workspace persistence must never block admin actions. */ }
}

export function clearAdminWorkspace(
  adminUserId: string,
  storage: WorkspaceStorage | null = typeof window === 'undefined' ? null : (() => {
    try { return window.sessionStorage; } catch { return null; }
  })(),
): void {
  if (!adminUserId || !storage) return;
  try { storage.removeItem(adminWorkspaceStorageKey(adminUserId)); } catch { /* best effort */ }
}
