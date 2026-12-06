import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SessionRequestCoordinator } from './sessionRequestCoordinator';

async function waitUntil(check: () => boolean): Promise<void> {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (check()) return;
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  assert.fail('Timed out waiting for the expected request lifecycle event.');
}

function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('SessionRequestCoordinator', () => {
  it('waits for requests already in flight before running an auth transition', async () => {
    const coordinator = new SessionRequestCoordinator();
    const response = deferred<string>();
    const order: string[] = [];

    const pendingRequest = coordinator.request(async () => {
      order.push('request-started');
      return response.promise;
    });
    await waitUntil(() => order.includes('request-started'));
    const transition = coordinator.transition(async () => {
      order.push('transition-started');
    });

    await Promise.resolve();
    assert.deepEqual(order, ['request-started']);

    response.resolve('response-received');
    await Promise.all([pendingRequest, transition]);

    assert.deepEqual(order, ['request-started', 'transition-started']);
  });

  it('holds new ordinary API requests until the auth transition has completed', async () => {
    const coordinator = new SessionRequestCoordinator();
    const entered = deferred<void>();
    const release = deferred<void>();
    let requestStarted = false;

    const transition = coordinator.transition(async () => {
      entered.resolve();
      await release.promise;
    });
    await entered.promise;

    const queuedRequest = coordinator.request(async () => {
      requestStarted = true;
    });

    await Promise.resolve();
    assert.equal(requestStarted, false);

    release.resolve();
    await Promise.all([transition, queuedRequest]);
    assert.equal(requestStarted, true);
  });

  it('allows the transition operation to issue its own authenticated requests', async () => {
    const coordinator = new SessionRequestCoordinator();
    const release = deferred<void>();
    let authRequestCompleted = false;

    const transition = coordinator.transition(async () => {
      await coordinator.request(async () => {
        authRequestCompleted = true;
      }, true);
      await release.promise;
    });

    await waitUntil(() => authRequestCompleted);
    assert.equal(authRequestCompleted, true);
    release.resolve();
    await transition;
  });

  it('continues the transition when an earlier request fails', async () => {
    const coordinator = new SessionRequestCoordinator();
    const pendingRequest = coordinator.request(async () => {
      throw new Error('network failure');
    });

    const transition = coordinator.transition(async () => 'logout-completed');

    await assert.rejects(pendingRequest, /network failure/);
    assert.equal(await transition, 'logout-completed');
  });

  it('serializes overlapping auth transitions', async () => {
    const coordinator = new SessionRequestCoordinator();
    const firstRelease = deferred<void>();
    const order: string[] = [];

    const first = coordinator.transition(async () => {
      order.push('first-start');
      await firstRelease.promise;
      order.push('first-end');
    });
    const second = coordinator.transition(async () => {
      order.push('second-start');
      order.push('second-end');
    });

    await waitUntil(() => order.includes('first-start'));
    assert.deepEqual(order, ['first-start']);

    firstRelease.resolve();
    await Promise.all([first, second]);

    assert.deepEqual(order, ['first-start', 'first-end', 'second-start', 'second-end']);
  });
});
