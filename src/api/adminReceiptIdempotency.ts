export interface ReceiptAttempt {
  signature: string;
  key: string;
  createdAt?: number;
}

export interface ReceiptAttemptStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const RECEIPT_ATTEMPT_TTL_MS = 24 * 60 * 60 * 1000;

export function resolveReceiptAttempt(
  current: ReceiptAttempt | null,
  signature: string,
  createKey: () => string,
  now = Date.now(),
): ReceiptAttempt {
  if (current?.signature === signature && (current.createdAt === undefined || now - current.createdAt <= RECEIPT_ATTEMPT_TTL_MS)) {
    return current;
  }
  return { signature, key: createKey(), createdAt: now };
}

export function restoreReceiptAttempt(
  storage: ReceiptAttemptStorage,
  storageKey: string,
  signature: string,
  createKey: () => string,
  now = Date.now(),
): ReceiptAttempt {
  try {
    const raw = storage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as ReceiptAttempt;
      if (parsed && typeof parsed.signature === 'string' && typeof parsed.key === 'string' && parsed.key.length > 0
        && typeof parsed.createdAt === 'number' && now >= parsed.createdAt
        && now - parsed.createdAt <= RECEIPT_ATTEMPT_TTL_MS && parsed.signature === signature) return parsed;
    }
  } catch {
    // Storage may be unavailable or malformed; fall back to a new attempt.
  }
  return resolveReceiptAttempt(null, signature, createKey, now);
}

export function persistReceiptAttempt(storage: ReceiptAttemptStorage, storageKey: string, attempt: ReceiptAttempt): void {
  try { storage.setItem(storageKey, JSON.stringify(attempt)); } catch {
    // In-memory retry protection remains available when storage is blocked.
  }
}

export function clearReceiptAttempt(storage: ReceiptAttemptStorage, storageKey: string): void {
  try { storage.removeItem(storageKey); } catch {
    // Best-effort cleanup.
  }
}
