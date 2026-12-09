/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Feature Safety Switch for Task 3:
 * Controls the "مشتری اسنپ‌فود" (Snappfood Customer) checkbox and 500-char "توضیحات" (Notes) field.
 *
 * Read from env variable VITE_SNAPFOOD_FIELDS (default: false).
 */
export const SNAPFOOD_CUSTOMER_FIELDS_ENABLED: boolean =
  import.meta.env?.VITE_SNAPFOOD_FIELDS === 'true';

/**
 * Feature Safety Switch for Task 4:
 * Controls Card-to-Card payment capability only. Snappfood POS has its own independent switch.
 *
 * Read from env variable VITE_CARD_TO_CARD (default: false).
 */
export const CARD_TO_CARD_ENABLED: boolean =
  import.meta.env?.VITE_CARD_TO_CARD === 'true';

/**
 * Independent switch for Snappfood POS source classification and its Online/Snappfood contract.
 * This must remain enabled when Card-to-Card is disabled.
 */
export function isSnappfoodPosEnabled(value: string | undefined): boolean {
  return value === 'true';
}

export const SNAPFOOD_POS_ENABLED: boolean =
  isSnappfoodPosEnabled(import.meta.env?.VITE_SNAPFOOD_POS);

/**
 * Feature Safety Switch for Task R (Payment Links):
 * Controls invoice payment link buttons/badges in Admin, AdminPaymentLinkModal loading,
 * and the /pay/:token public payment page (shows unavailable message & fires zero API calls when false).
 *
 * Read from env variable VITE_PAYMENT_LINKS (default: false).
 */
export const PAYMENT_LINKS_ENABLED: boolean =
  import.meta.env?.VITE_PAYMENT_LINKS === 'true';

/**
 * Feature Safety Switch for Task R (Online Payment Checkout):
 * Controls the new online checkout verification/retry flow in PublicView.
 * When false, restores pre-payment-work online checkout behavior.
 *
 * Read from env variable VITE_ONLINE_PAYMENT (default: false).
 */
export const ONLINE_PAYMENT_ENABLED: boolean =
  import.meta.env?.VITE_ONLINE_PAYMENT === 'true';

/**
 * Polling Constants & Safety Switch for Task C:
 * Automatic background polling for incoming orders in Admin Dashboard.
 */
export const ORDERS_POLL_INTERVAL_MS = 30000;
export const ORDERS_POLL_MAX_BACKOFF_MS = 300000;
export const ORDERS_POLL_PAGE_SIZE = 50;

/**
 * Feature Switch for Background Polling:
 * Enabled by default; disabled ONLY when VITE_ORDERS_POLLING === 'false'.
 */
export const ORDERS_POLLING_ENABLED: boolean =
  import.meta.env?.VITE_ORDERS_POLLING !== 'false';

/**
 * Feature Safety Switch for Task G:
 * Controls whether demo/mock data and offline fallback mode are enabled.
 * Default: false.
 * Only when VITE_DEMO_MODE === 'true', mock data and offline operation are active (for local dev).
 */
export const DEMO_MODE_ENABLED: boolean =
  import.meta.env?.VITE_DEMO_MODE === 'true';

/**
 * Demo Admin Credentials (Task H & Task J):
 * Only active when DEMO_MODE_ENABLED === true.
 * No hardcoded defaults; dynamic runtime access prevents static inlining in production builds.
 */
export function getDemoAdminCredentials(): { phone: string; pass: string } {
  if (!DEMO_MODE_ENABLED) {
    return { phone: '', pass: '' };
  }
  const rawEnv = ((import.meta as unknown as { env?: Record<string, string | undefined> }).env) ?? {};
  const phone = (rawEnv['VITE_DEMO_ADMIN_' + 'PHONE'] ?? '').trim();
  const pass = (rawEnv['VITE_DEMO_ADMIN_' + 'PASSWORD'] ?? '').trim();
  return { phone, pass };
}


