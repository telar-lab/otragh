export interface PosDraftItem {
  menuItemId: string;
  quantity: number;
}

export interface AdminPosDraft {
  version: 1;
  updatedAt: number;
  customerId: string;
  items: PosDraftItem[];
  idempotencyKey: string;
}

export type PosDraftStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export const ADMIN_POS_DRAFT_TTL_MS = 12 * 60 * 60 * 1000;

const STORAGE_KEY_PREFIX = 'otragh:admin:pos-draft:v1:';
const MAX_DRAFT_ITEMS = 100;
const MAX_ID_LENGTH = 64;
const MAX_IDEMPOTENCY_KEY_LENGTH = 128;

function getSessionStorage(): PosDraftStorage | null {
  if (typeof window === 'undefined') return null;

  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function adminPosDraftStorageKey(adminUserId: string): string {
  return `${STORAGE_KEY_PREFIX}${encodeURIComponent(adminUserId)}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeItems(value: unknown): PosDraftItem[] | null {
  if (!Array.isArray(value) || value.length > MAX_DRAFT_ITEMS) return null;

  const items: PosDraftItem[] = [];
  const seen = new Set<string>();

  for (const candidate of value) {
    if (!isRecord(candidate)) return null;
    const menuItemId = candidate.menuItemId;
    const quantity = candidate.quantity;

    if (
      typeof menuItemId !== 'string'
      || menuItemId.length === 0
      || menuItemId.length > MAX_ID_LENGTH
      || seen.has(menuItemId)
      || typeof quantity !== 'number'
      || !Number.isFinite(quantity)
      || quantity <= 0
      || quantity > 1000
    ) {
      return null;
    }

    seen.add(menuItemId);
    items.push({ menuItemId, quantity });
  }

  return items;
}

function sanitizeIdempotencyKey(value: unknown): string | null {
  if (
    typeof value !== 'string'
    || value.length > MAX_IDEMPOTENCY_KEY_LENGTH
    || !/^pos-[A-Za-z0-9-]{8,120}$/.test(value)
  ) {
    return null;
  }

  return value;
}

export function readAdminPosDraft(
  adminUserId: string,
  now = Date.now(),
  storage: PosDraftStorage | null = getSessionStorage(),
): AdminPosDraft | null {
  if (!adminUserId || !storage) return null;

  const key = adminPosDraftStorageKey(adminUserId);
  let raw: string | null;

  try {
    raw = storage.getItem(key);
  } catch {
    return null;
  }

  if (!raw) return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) throw new Error('Invalid POS draft');

    const updatedAt = parsed.updatedAt;
    const customerId = parsed.customerId;
    const idempotencyKey = sanitizeIdempotencyKey(parsed.idempotencyKey);
    const items = sanitizeItems(parsed.items);
    if (items === null) throw new Error('Invalid POS draft items');

    if (
      parsed.version !== 1
      || typeof updatedAt !== 'number'
      || !Number.isFinite(updatedAt)
      || updatedAt > now + 5 * 60 * 1000
      || now - updatedAt > ADMIN_POS_DRAFT_TTL_MS
      || typeof customerId !== 'string'
      || customerId.length > MAX_ID_LENGTH
      || !idempotencyKey
      || (!customerId && items.length === 0)
    ) {
      throw new Error('Expired or invalid POS draft');
    }

    return {
      version: 1,
      updatedAt,
      customerId,
      items,
      idempotencyKey,
    };
  } catch {
    try {
      storage.removeItem(key);
    } catch {
      // Ignore unavailable session storage.
    }
    return null;
  }
}

export function saveAdminPosDraft(
  adminUserId: string,
  draft: Pick<AdminPosDraft, 'customerId' | 'items' | 'idempotencyKey'>,
  now = Date.now(),
  storage: PosDraftStorage | null = getSessionStorage(),
): void {
  if (!adminUserId || !storage) return;

  const key = adminPosDraftStorageKey(adminUserId);
  const customerId = typeof draft.customerId === 'string'
    ? draft.customerId.slice(0, MAX_ID_LENGTH)
    : '';
  const items = sanitizeItems(draft.items);
  const idempotencyKey = sanitizeIdempotencyKey(draft.idempotencyKey);

  if (items === null || (!customerId && items.length === 0) || !idempotencyKey) {
    try {
      storage.removeItem(key);
    } catch {
      // Ignore unavailable session storage.
    }
    return;
  }

  const value: AdminPosDraft = {
    version: 1,
    updatedAt: now,
    customerId,
    items,
    idempotencyKey,
  };

  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Draft persistence is best-effort; it must never block POS interaction.
  }
}

export function clearAdminPosDraft(
  adminUserId: string,
  storage: PosDraftStorage | null = getSessionStorage(),
): void {
  if (!adminUserId || !storage) return;

  try {
    storage.removeItem(adminPosDraftStorageKey(adminUserId));
  } catch {
    // Ignore unavailable session storage.
  }
}
