import { clearAdminWorkspace } from './adminWorkspaceStorage';
import { clearAllAdminPosDrafts } from '../utils/posDraftStorage';

/**
 * Clear all browser-session state owned by an Admin when that identity exits
 * or changes. Workspace metadata and every per-tab POS draft share the same
 * authenticated identity boundary.
 */
export function clearAdminWorkspaceSession(
  adminUserId: string,
  storage: Storage | null = (() => {
    if (typeof window === 'undefined') return null;
    try {
      return window.sessionStorage;
    } catch {
      return null;
    }
  })(),
): void {
  if (!adminUserId || !storage) return;

  clearAdminWorkspace(adminUserId, storage);
  clearAllAdminPosDrafts(adminUserId, storage);
}
