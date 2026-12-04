import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { collectCursorPages } from './orderPagination';

interface Item { id: string; value: number }

describe('collectCursorPages', () => {
  it('collects a complete cursor snapshot and deduplicates repeated records', async () => {
    const cursors: Array<string | undefined> = [];
    const snapshots: Array<string | undefined> = [];
    const result = await collectCursorPages<Item>(async (cursor, snapshot) => {
      cursors.push(cursor);
      snapshots.push(snapshot);
      if (!cursor) {
        return {
          items: [{ id: '3', value: 3 }, { id: '2', value: 2 }],
          total: 3,
          hasMore: true,
          nextCursor: 'cursor-2',
          snapshot: '3',
        };
      }
      return {
        items: [{ id: '2', value: 22 }, { id: '1', value: 1 }],
        total: 4, // A new record appeared after page one; snapshot total stays stable.
        hasMore: false,
        nextCursor: null,
        snapshot: '3',
      };
    }, (item) => item.id);

    assert.deepEqual(cursors, [undefined, 'cursor-2']);
    assert.deepEqual(snapshots, [undefined, '3']);
    assert.equal(result.total, 3);
    assert.equal(result.pages, 2);
    assert.deepEqual(result.items.map((item) => item.id), ['3', '2', '1']);
    assert.equal(result.items[1].value, 22);
  });

  it('rejects a partial collection instead of returning it as complete', async () => {
    await assert.rejects(
      collectCursorPages<Item>(async () => ({
        items: [{ id: '1', value: 1 }],
        total: 2,
        hasMore: false,
        nextCursor: null,
      }), (item) => item.id),
      /Order history is incomplete/,
    );
  });

  it('rejects missing or non-progressing cursors', async () => {
    await assert.rejects(
      collectCursorPages<Item>(async () => ({
        items: [{ id: '1', value: 1 }],
        total: 2,
        hasMore: true,
        nextCursor: null,
      }), (item) => item.id),
      /progressing cursor/,
    );
    await assert.rejects(
      collectCursorPages<Item>(async () => ({
        items: [{ id: '1', value: 1 }],
        total: 2,
        hasMore: true,
        nextCursor: 'same',
      }), (item) => item.id).then(() => undefined),
      /progressing cursor/,
    );
  });

  it('propagates page failures and enforces the maximum page count', async () => {
    await assert.rejects(
      collectCursorPages<Item>(async () => { throw new Error('temporary API failure'); }, (item) => item.id),
      /temporary API failure/,
    );
    await assert.rejects(
      collectCursorPages<Item>(async () => ({
        items: [{ id: '1', value: 1 }],
        total: 2,
        hasMore: true,
        nextCursor: 'next',
      }), (item) => item.id, 1),
      /safety limit/,
    );
  });
});
