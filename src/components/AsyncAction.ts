import { useState, useRef, useCallback } from 'react';

/**
 * Generates an RFC-4122 v4 UUID or fallback collision-resistant key for idempotency headers.
 */
export function createIdempotencyKey(prefix = 'idem'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Shared async button/form action locker.
 * Synchronously locks via ref on the very first tick (immune to rapid multi-clicks in <1ms)
 * and maintains reactive `isLoading` state to disable buttons with standard project styling.
 */
export function useAsyncAction<TArgs extends any[] = any[], TResult = any>(
  action: (...args: TArgs) => Promise<TResult>,
) {
  const inFlightRef = useRef(false);
  const [isLoading, setIsLoading] = useState(false);

  const execute = useCallback(
    async (...args: TArgs): Promise<TResult | undefined> => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      setIsLoading(true);
      try {
        return await action(...args);
      } finally {
        inFlightRef.current = false;
        setIsLoading(false);
      }
    },
    [action],
  );

  return { isLoading, execute, inFlightRef };
}

/**
 * Row-scoped async locker for tables.
 * Ensures clicking a status transition or action on row A only locks row A and leaves row B active.
 */
export function useRowAsyncAction() {
  const inFlightRowsRef = useRef<Set<string>>(new Set());
  const [loadingRowKeys, setLoadingRowKeys] = useState<Record<string, boolean>>({});

  const isRowLocked = useCallback(
    (key: string) => Boolean(loadingRowKeys[key]),
    [loadingRowKeys],
  );

  const executeRow = useCallback(
    async <T>(key: string, action: () => Promise<T>): Promise<T | undefined> => {
      if (inFlightRowsRef.current.has(key)) return;
      inFlightRowsRef.current.add(key);
      setLoadingRowKeys((prev) => ({ ...prev, [key]: true }));
      try {
        return await action();
      } finally {
        inFlightRowsRef.current.delete(key);
        setLoadingRowKeys((prev) => {
          const next = { ...prev };
          delete next[key];
          return next;
        });
      }
    },
    [],
  );

  return { isRowLocked, executeRow, loadingRowKeys };
}
