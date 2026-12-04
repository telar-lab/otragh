export interface CursorPage<T> {
  items: T[];
  total: number;
  hasMore: boolean;
  nextCursor: string | null;
  snapshot?: string;
}

export interface CompleteCursorCollection<T> {
  items: T[];
  total: number;
  pages: number;
}

/**
 * Collect a cursor-paginated snapshot without silently returning partial data.
 * The first page's total is the snapshot baseline; later pages may report a
 * different live total if new records are created while the scan is running.
 */
export async function collectCursorPages<T>(
  fetchPage: (cursor?: string, snapshot?: string) => Promise<CursorPage<T>>,
  getKey: (item: T) => string,
  maxPages = 100,
): Promise<CompleteCursorCollection<T>> {
  if (!Number.isInteger(maxPages) || maxPages < 1) {
    throw new Error('Cursor pagination requires a positive page limit.');
  }

  const itemsByKey = new Map<string, T>();
  let expectedTotal: number | null = null;
  let cursor: string | undefined;
  let snapshot: string | undefined;

  for (let pageNumber = 1; pageNumber <= maxPages; pageNumber += 1) {
    const page = await fetchPage(cursor, snapshot);

    if (!Number.isInteger(page.total) || page.total < 0) {
      throw new Error('The server returned invalid order-history pagination metadata.');
    }
    if (expectedTotal === null) {
      expectedTotal = page.total;
      snapshot = page.snapshot;
    } else if (snapshot !== page.snapshot) {
      throw new Error('The server changed the order-history snapshot during pagination.');
    }

    page.items.forEach((item) => {
      const key = getKey(item);
      if (key) itemsByKey.set(key, item);
    });

    if (!page.hasMore) {
      if (itemsByKey.size !== expectedTotal) {
        throw new Error(
          `Order history is incomplete: the server reported ${expectedTotal} records but ${itemsByKey.size} unique records were received.`,
        );
      }
      return {
        items: Array.from(itemsByKey.values()),
        total: expectedTotal,
        pages: pageNumber,
      };
    }

    if (!page.nextCursor || page.nextCursor === cursor) {
      throw new Error('The server did not provide a progressing cursor for the next order-history page.');
    }
    if (page.items.length === 0) {
      throw new Error('The server returned an empty order-history page while more pages were reported.');
    }
    cursor = page.nextCursor;
  }

  throw new Error(`Order history exceeded the safety limit of ${maxPages} pages.`);
}
