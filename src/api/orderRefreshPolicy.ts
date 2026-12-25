/**
 * Freshness policy for the Admin full-history order scan.
 *
 * The page-1 polling path already rejects responses that started before a local
 * mutation. The full-history cursor scan must use the same rule: a snapshot that
 * started before a local order-affecting mutation is older than the local state,
 * so it must never overwrite it.
 */
export function isOrderHistorySnapshotCurrent(
  mutationVersionAtStart: number,
  currentMutationVersion: number,
): boolean {
  return mutationVersionAtStart === currentMutationVersion;
}

export type RefreshOptions = { silent?: boolean };

export interface OrderHistoryScanController<T> {
  /**
   * Runs one full-history scan. Concurrent callers share the in-flight scan.
   * A visible (non-silent) caller promotes the loading state of a silent scan.
   */
  refresh(options?: RefreshOptions): Promise<void>;
}

export interface OrderHistoryScanControllerDeps<T> {
  /** Fetches the complete order history. Rejecting means "no usable snapshot". */
  scan: () => Promise<T>;
  /** Commits a snapshot that is still fresh. */
  apply: (snapshot: T) => void;
  /** Called when a scan fails. The last known complete list stays untouched. */
  onError: (error: unknown) => void;
  /** Monotonic counter that increases on every local order-affecting mutation. */
  getMutationVersion: () => number;
  /** Loading state of the visible refresh. */
  onLoadingChange: (loading: boolean) => void;
  /** Defers the follow-up scan until the current one is fully released. */
  scheduleFollowUp?: (task: () => void) => void;
}

/**
 * Serializes full-history scans, drops stale snapshots and runs at most one
 * follow-up scan so the visible list always ends up on the newest truth.
 */
export function createOrderHistoryScanController<T>(
  deps: OrderHistoryScanControllerDeps<T>,
): OrderHistoryScanController<T> {
  const scheduleFollowUp =
    deps.scheduleFollowUp ?? ((task: () => void) => { void Promise.resolve().then(task); });

  let inFlight: Promise<void> | null = null;
  let loadingVisible = false;
  let loadingReported = false;
  let followUpRequested = false;

  const reportLoading = (visible: boolean, force = false) => {
    loadingVisible = visible;
    if (!force && loadingReported === visible) return;
    loadingReported = visible;
    deps.onLoadingChange(visible);
  };

  const start = (silent: boolean, forceReport: boolean): Promise<void> => {
    if (inFlight) {
      if (!silent) reportLoading(true);
      return inFlight;
    }

    reportLoading(!silent, forceReport);

    const run = (async () => {
      try {
        const mutationVersionAtStart = deps.getMutationVersion();
        let snapshot: T;
        try {
          snapshot = await deps.scan();
        } catch (error) {
          deps.onError(error);
          return;
        }

        if (!isOrderHistorySnapshotCurrent(mutationVersionAtStart, deps.getMutationVersion())) {
          // A local mutation landed while this cursor scan was in flight.
          // Never let an older snapshot overwrite the newer order state.
          followUpRequested = true;
          return;
        }

        deps.apply(snapshot);
      } finally {
        if (inFlight === run) {
          inFlight = null;
          const shouldFollowUp = followUpRequested;
          const followUpVisible = loadingVisible;
          followUpRequested = false;
          if (shouldFollowUp) {
            // Start only after the current in-flight scan has been released.
            // A visible refresh request stays visible across the follow-up, so
            // the loader never flashes off and on between the two scans.
            scheduleFollowUp(() => {
              void start(!followUpVisible, false);
            });
          } else {
            reportLoading(false);
          }
        }
      }
    })();

    inFlight = run;
    return run;
  };

  const refresh = (options?: RefreshOptions): Promise<void> =>
    start(Boolean(options?.silent), true);

  return { refresh };
}
