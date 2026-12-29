import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveReceiptAttempt } from './adminReceiptIdempotency';

describe('customer receipt idempotency attempts (#382)', () => {
  it('reuses the key when retrying the same payload after an ambiguous failure', () => {
    const first = resolveReceiptAttempt(null, 'same-payload', () => 'key-1');
    const retry = resolveReceiptAttempt(first, 'same-payload', () => 'key-2');
    assert.equal(retry.key, 'key-1');
    assert.equal(retry, first);
  });

  it('creates a new key when the receipt payload changes', () => {
    const first = resolveReceiptAttempt(null, 'payload-a', () => 'key-1');
    const changed = resolveReceiptAttempt(first, 'payload-b', () => 'key-2');
    assert.equal(changed.key, 'key-2');
    assert.equal(changed.signature, 'payload-b');
  });

  it('creates a fresh key after the successful attempt is cleared', () => {
    const first = resolveReceiptAttempt(null, 'payload-a', () => 'key-1');
    const nextAttempt = resolveReceiptAttempt(null, 'payload-a', () => 'key-2');
    assert.notEqual(nextAttempt.key, first.key);
  });
});
