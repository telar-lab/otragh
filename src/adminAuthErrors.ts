export type AdminApiFailureKind = 'unauthenticated' | 'forbidden' | 'retry';

export interface AdminApiFailureClassification {
  kind: AdminApiFailureKind;
  message: string | null;
}

/**
 * Distinguish an expired/missing authentication session from an authenticated
 * request that is not authorized. HTTP 419 is retried by the API client; other
 * non-auth failures should use the caller's retry/degraded-mode policy.
 */
export function classifyAdminApiFailure(status: number | null): AdminApiFailureClassification {
  if (status === 401) {
    return {
      kind: 'unauthenticated',
      message: 'نشست مدیریت معتبر نیست. دوباره وارد شوید.',
    };
  }

  if (status === 403) {
    return {
      kind: 'forbidden',
      message: 'دسترسی به این بخش برای حساب مدیریت مجاز نیست.',
    };
  }

  return { kind: 'retry', message: null };
}
