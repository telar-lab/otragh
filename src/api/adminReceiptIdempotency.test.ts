import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  clearReceiptAttempt,
  persistReceiptAttempt,
  resolveReceiptAttempt,
  restoreReceiptAttempt,
  type ReceiptAttemptStorage,
} from './adminReceiptIdempotency';

class MemoryStorage implements ReceiptAttemptStorage {
  private values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}

describe('customer receipt idempotency attempts (#382)', () => {
  it('reuses the key when retrying the same payload after an ambiguous failure', () => {
    const first = resolveReceiptAttempt(null, 'same-payload', () => 'key-1', 100);
    const retry = resolveReceiptAttempt(first, 'same-payload', () => 'key-2', 200);
    assert.equal(retry.key, 'key-1');
    assert.equal(retry, first);
  });

  it('creates a new key when the receipt payload changes', () => {
    const first = resolveReceiptAttempt(null, 'payload-a', () => 'key-1', 100);
    const changed = resolveReceiptAttempt(first, 'payload-b', () => 'key-2', 200);
    assert.equal(changed.key, 'key-2');
    assert.equal(changed.signature, 'payload-b');
  });

  it('creates a fresh key after the successful attempt is cleared', () => {
    const first = resolveReceiptAttempt(null, 'payload-a', () => 'key-1', 100);
    const nextAttempt = resolveReceiptAttempt(null, 'payload-a', () => 'key-2', 200);
    assert.notEqual(nextAttempt.key, first.key);
  });

  it('restores the same key after a refresh for the identical payload', () => {
    const storage = new MemoryStorage();
    const first = resolveReceiptAttempt(null, 'payload-a', () => 'key-1', 100);
    persistReceiptAttempt(storage, 'customer-1', first);
    const restored = restoreReceiptAttempt(storage, 'customer-1', 'payload-a', () => 'key-2', 200);
    assert.equal(restored.key, 'key-1');
  });

  it('does not reuse a stored key for a changed or expired payload', () => {
    const storage = new MemoryStorage();
    const first = resolveReceiptAttempt(null, 'payload-a', () => 'key-1', 100);
    persistReceiptAttempt(storage, 'customer-1', first);
    assert.equal(restoreReceiptAttempt(storage, 'customer-1', 'payload-b', () => 'key-2', 200).key, 'key-2');
    assert.equal(restoreReceiptAttempt(storage, 'customer-1', 'payload-a', () => 'key-3', 86400101).key, 'key-3');
  });

  it('clears a stored attempt after a confirmed success', () => {
    const storage = new MemoryStorage();
    const first = resolveReceiptAttempt(null, 'payload-a', () => 'key-1', 100);
    persistReceiptAttempt(storage, 'customer-1', first);
    clearReceiptAttempt(storage, 'customer-1');
    assert.equal(restoreReceiptAttempt(storage, 'customer-1', 'payload-a', () => 'key-2', 200).key, 'key-2');
  });
});
