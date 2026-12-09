import type { User } from '../types';
import { ApiError } from './client';

export type SessionBootstrapResult =
  | { status: 'authenticated'; user: User }
  | { status: 'unauthenticated' }
  | { status: 'unavailable'; error: unknown };

export async function bootstrapSession(
  fetchSession: () => Promise<User | null>,
  wait: (milliseconds: number) => Promise<void> = (milliseconds) =>
    new Promise((resolve) => setTimeout(resolve, milliseconds)),
): Promise<SessionBootstrapResult> {
  let unauthenticatedChecks = 0;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const user = await fetchSession();
      if (user) {
        return { status: 'authenticated', user };
      }

      // A single /me 401 can be caused by a transient cookie/session
      // bootstrap race. Confirm it once before allowing the route guard
      // to redirect the user or an Admin endpoint to trigger logout.
      unauthenticatedChecks += 1;
      if (unauthenticatedChecks >= 2 || attempt === 2) {
        return { status: 'unauthenticated' };
      }
      await wait(300);
    } catch (error) {
      // Authorization and non-retryable client errors are not session expiry.
      // Keep them visible without repeatedly issuing the same forbidden request.
      if (
        error instanceof ApiError &&
        error.status >= 400 &&
        error.status < 500 &&
        error.status !== 419 &&
        error.status !== 429
      ) {
        return { status: 'unavailable', error };
      }
      if (attempt === 2) {
        return { status: 'unavailable', error };
      }
      await wait(attempt === 0 ? 300 : 900);
    }
  }
  return { status: 'unavailable', error: new Error('Session bootstrap exhausted.') };
}


export type AdminSessionCheckResult =
  | { status: 'authenticated'; user: User }
  | { status: 'unauthenticated' }
  | { status: 'unavailable'; error: unknown };

/**
 * Re-check the shared server session after an individual Admin endpoint
 * returns 401. Only an explicit /me unauthenticated result authorizes logout;
 * a temporary /me failure must remain recoverable.
 */
export async function checkAdminSession(
  fetchSession: () => Promise<User | null>,
  wait: (milliseconds: number) => Promise<void> = (milliseconds) =>
    new Promise((resolve) => setTimeout(resolve, milliseconds)),
): Promise<AdminSessionCheckResult> {
  try {
    const user = await fetchSession();
    if (user?.role === 'admin') {
      return { status: 'authenticated', user };
    }
    if (user) {
      return { status: 'unauthenticated' };
    }

    // Do not turn one transient /me 401 into an Admin logout.
    await wait(300);
    const confirmation = await fetchSession();
    return confirmation?.role === 'admin'
      ? { status: 'authenticated', user: confirmation }
      : { status: 'unauthenticated' };
  } catch (error) {
    return { status: 'unavailable', error };
  }
}

/**
 * Confirm that a newly-created Admin login is represented by a valid
 * server-side session before the UI accepts the login.
 */
export async function confirmAdminSession(
  fetchSession: () => Promise<User | null>,
  wait: (milliseconds: number) => Promise<void> = (milliseconds) =>
    new Promise((resolve) => setTimeout(resolve, milliseconds)),
): Promise<User> {
  let user: User | null;
  try {
    user = await fetchSession();
    if (!user) {
      // Login has just rotated and persisted the session. A first /me 401
      // can still be a short-lived browser/session-store race; confirm once
      // before rejecting valid credentials and leaving the user at sign-in.
      await wait(300);
      user = await fetchSession();
    }
  } catch (error) {
    throw new ApiError(
      'ورود انجام شد، اما تأیید نشست مدیریت از سرور ممکن نشد. لطفاً اتصال را بررسی و دوباره تلاش کنید.',
      error instanceof ApiError ? error.status : 0,
      'ADMIN_SESSION_NOT_CONFIRMED',
      undefined,
      error instanceof ApiError ? error.requestId : undefined,
    );
  }

  if (!user || user.role !== 'admin') {
    throw new ApiError(
      'ورود انجام شد، اما نشست مدیریت از طرف سرور تأیید نشد. لطفاً اتصال را بررسی و دوباره تلاش کنید.',
      401,
      'ADMIN_SESSION_NOT_CONFIRMED',
    );
  }
  return user;
}


/**
 * Confirm that a customer OTP login created the expected first-party session.
 * The OTP response alone is not proof that the browser can authenticate the
 * next request; /me must identify the same customer before the UI signs in.
 */
export async function confirmCustomerSession(
  fetchSession: () => Promise<User | null>,
  expectedUserId: string,
  wait: (milliseconds: number) => Promise<void> = (milliseconds) =>
    new Promise((resolve) => setTimeout(resolve, milliseconds)),
): Promise<User> {
  let user: User | null;
  try {
    user = await fetchSession();
    if (!user) {
      // The session store/cookie may become visible just after OTP verification.
      // Retry once, matching the Admin login confirmation behavior.
      await wait(300);
      user = await fetchSession();
    }
  } catch (error) {
    throw new ApiError(
      'ورود انجام شد، اما تأیید نشست مشتری از سرور ممکن نشد. لطفاً اتصال را بررسی و دوباره تلاش کنید.',
      error instanceof ApiError ? error.status : 0,
      'CUSTOMER_SESSION_NOT_CONFIRMED',
      undefined,
      error instanceof ApiError ? error.requestId : undefined,
    );
  }

  if (!user || user.role !== 'customer') {
    throw new ApiError(
      'ورود انجام شد، اما نشست مشتری از طرف سرور تأیید نشد. لطفاً دوباره وارد شوید.',
      401,
      'CUSTOMER_SESSION_NOT_CONFIRMED',
    );
  }

  if (String(user.id) !== expectedUserId) {
    throw new ApiError(
      'نشست تأییدشده با حسابی که کد ورود آن را تأیید کردید مطابقت ندارد. لطفاً دوباره وارد شوید.',
      409,
      'CUSTOMER_SESSION_MISMATCH',
    );
  }

  return user;
}
