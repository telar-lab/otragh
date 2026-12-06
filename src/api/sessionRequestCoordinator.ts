type BrowserLockManager = {
  request<T>(
    name: string,
    options: { mode: 'shared' | 'exclusive' },
    callback: () => Promise<T>,
  ): Promise<T>;
};

const SESSION_COOKIE_LOCK = 'otragh-session-cookie-transition';

export class SessionRequestCoordinator {
  private activeTransition: Promise<void> | null = null;
  private readonly inFlightRequests = new Set<Promise<void>>();

  private browserLockManager(): BrowserLockManager | null {
    if (typeof navigator === 'undefined') return null;
    return (navigator as Navigator & { locks?: BrowserLockManager }).locks ?? null;
  }

  /**
   * Run a same-origin API request. Where Web Locks are supported, shared
   * locks coordinate requests across tabs; the local queue is the fallback.
   * Auth-transition requests explicitly bypass the lock they already own.
   */
  async request<T>(
    run: () => Promise<T>,
    allowDuringTransition = false,
  ): Promise<T> {
    while (!allowDuringTransition && this.activeTransition) {
      await this.activeTransition;
    }

    if (allowDuringTransition) {
      return run();
    }

    const browserLocks = this.browserLockManager();
    if (browserLocks) {
      return browserLocks.request(SESSION_COOKIE_LOCK, { mode: 'shared' }, run);
    }

    let request: Promise<T>;
    try {
      request = run();
    } catch (error) {
      request = Promise.reject(error);
    }
    const settled = request.then(
      () => undefined,
      () => undefined,
    );

    this.inFlightRequests.add(settled);
    void settled.then(() => {
      this.inFlightRequests.delete(settled);
    });

    return request;
  }

  /**
   * Serialize a login/logout transition after all earlier API responses have
   * settled. Web Locks extend this guarantee across same-origin tabs.
   */
  async transition<T>(run: () => Promise<T>): Promise<T> {
    while (this.activeTransition) {
      await this.activeTransition;
    }

    let release!: () => void;
    const transition = new Promise<void>((resolve) => {
      release = resolve;
    });
    this.activeTransition = transition;

    try {
      const browserLocks = this.browserLockManager();
      if (browserLocks) {
        return await browserLocks.request(SESSION_COOKIE_LOCK, { mode: 'exclusive' }, run);
      }

      await this.waitForInFlightRequests();
      return await run();
    } finally {
      if (this.activeTransition === transition) {
        this.activeTransition = null;
      }
      release();
    }
  }

  private async waitForInFlightRequests(): Promise<void> {
    while (this.inFlightRequests.size > 0) {
      await Promise.all([...this.inFlightRequests]);
    }
  }
}

export const sessionRequestCoordinator = new SessionRequestCoordinator();
