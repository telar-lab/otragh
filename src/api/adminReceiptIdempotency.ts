export interface ReceiptAttempt {
  signature: string;
  key: string;
}

/**
 * Reuses an idempotency key for an identical retry and creates a new key when
 * the submitted receipt payload changes.
 */
export function resolveReceiptAttempt(
  current: ReceiptAttempt | null,
  signature: string,
  createKey: () => string,
): ReceiptAttempt {
  if (current?.signature === signature) return current;
  return { signature, key: createKey() };
}
