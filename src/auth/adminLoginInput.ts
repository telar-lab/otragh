import { convertPersianDigitsToEnglish, normalizeIranPhone } from '../utils';

/**
 * Admin login entry point in the sign-in modal.
 *
 * Production parity: the modal has a single "شماره همراه" input. Typing one of the admin
 * triggers switches the form to admin mode (password field) and always authenticates with the
 * configured admin username — never with the raw text the operator typed. Sending the typed
 * phone number to `POST /api/v1/auth/admin/login` broke admin sign-in because the `users.username`
 * column holds `admin`, not a phone number.
 */
export const ADMIN_LOGIN_USERNAME = 'admin';

const ADMIN_TRIGGER_PHONE = '09117400281';

const ADMIN_TRIGGERS = new Set(['ادمین', 'admin', ADMIN_TRIGGER_PHONE, '۰۹۱۱۷۴۰۰۲۸۱']);

export function isAdminLoginTrigger(raw: string): boolean {
  const trimmed = raw.trim().toLocaleLowerCase();
  const converted = convertPersianDigitsToEnglish(raw).trim().toLocaleLowerCase();
  return (
    ADMIN_TRIGGERS.has(trimmed) ||
    ADMIN_TRIGGERS.has(converted) ||
    normalizeIranPhone(converted) === ADMIN_TRIGGER_PHONE
  );
}

/**
 * Normalizes what the operator types in the sign-in identifier field.
 *
 * Only Persian/Arabic-Indic digits are converted to English digits; letters and spaces are kept
 * untouched so `admin` / `ادمین` can be typed on desktop and mobile keyboards. Stripping to digits
 * here (or using a numeric-only input) is what previously made the username field impossible to type
 * into on phones.
 */
export function normalizeLoginIdentifierInput(raw: string): string {
  return convertPersianDigitsToEnglish(raw);
}

/** Resolve any accepted admin trigger (including the admin phone) to the real admin username. */
export function resolveAdminLoginUsername(raw: string): string {
  if (isAdminLoginTrigger(raw)) {
    return ADMIN_LOGIN_USERNAME;
  }

  return convertPersianDigitsToEnglish(raw).trim().toLocaleLowerCase() || ADMIN_LOGIN_USERNAME;
}
