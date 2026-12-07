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

/**
 * Prefer the value that is actually visible in the field over React state.
 * Password managers fill the DOM node directly and Firefox dispatches no input
 * event for those fills, so `useState` can stay empty (or stale) while the field
 * shows the typed/saved value.
 */
export function preferLiveFieldValue(stateValue: string, domValue?: string | null): string {
  return typeof domValue === 'string' && domValue.trim() !== '' ? domValue : stateValue;
}

export interface LoginSubmission {
  identifier: string;
  password: string;
  isAdmin: boolean;
}

/**
 * Resolve the credentials the operator actually submitted.
 *
 * Regression: in the main Firefox profile a saved login is auto-filled into the
 * sign-in fields, but Firefox does not fire the events React binds to. The form
 * then looked correctly filled while the component state was empty, so every
 * admin sign-in was rejected on the sign-in screen itself. Firefox never
 * auto-fills saved logins in private windows, which is why the same account
 * worked there. The DOM value is the source of truth because it is exactly what
 * the operator sees and what the browser would submit natively.
 */
export function resolveLoginSubmission(input: {
  stateIdentifier: string;
  statePassword: string;
  stateAdminMode: boolean;
  domIdentifier?: string | null;
  domPassword?: string | null;
}): LoginSubmission {
  const identifier = preferLiveFieldValue(input.stateIdentifier, input.domIdentifier);
  const password = preferLiveFieldValue(input.statePassword, input.domPassword);
  const isAdmin =
    isAdminLoginTrigger(identifier) ||
    (input.stateAdminMode && isAdminLoginTrigger(input.stateIdentifier));

  return { identifier, password, isAdmin };
}

/** Resolve any accepted admin trigger (including the admin phone) to the real admin username. */
export function resolveAdminLoginUsername(raw: string): string {
  if (isAdminLoginTrigger(raw)) {
    return ADMIN_LOGIN_USERNAME;
  }

  return convertPersianDigitsToEnglish(raw).trim().toLocaleLowerCase() || ADMIN_LOGIN_USERNAME;
}
