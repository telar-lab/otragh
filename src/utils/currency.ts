import type { StoreSettings } from '../types';
import { convertPersianDigitsToEnglish } from '../utils';

export type MoneyUnit = 'toman' | 'rial';

/** Backend / DB storage & API wire unit confirmed in ApiStoreSettings + Laravel contracts. */
export const API_MONEY_UNIT: MoneyUnit = 'toman';

/** Default frontend presentation unit after currency unification. */
export const DEFAULT_DISPLAY_MONEY_UNIT: MoneyUnit = 'rial';

export function resolveDisplayMoneyUnit(
  settings?: Pick<StoreSettings, 'displayMoneyUnit'> | null,
): MoneyUnit {
  if (settings?.displayMoneyUnit === 'toman' || settings?.displayMoneyUnit === 'rial') {
    return settings.displayMoneyUnit;
  }
  return DEFAULT_DISPLAY_MONEY_UNIT;
}

function finiteAmount(amount: number | null | undefined): number {
  const num = Number(amount ?? 0);
  return Number.isFinite(num) ? num : 0;
}

export function tomanToRial(amountInToman: number): number {
  return Math.round(finiteAmount(amountInToman) * 10);
}

export function rialToToman(amountInRial: number, mode: 'exact' | 'round' = 'round'): number {
  const safe = finiteAmount(amountInRial);
  const raw = safe / 10;
  return mode === 'exact' ? raw : Math.round(raw);
}

export function convertMoney(amount: number, from: MoneyUnit, to: MoneyUnit): number {
  const safe = finiteAmount(amount);
  if (from === to) return Math.round(safe);
  return to === 'rial' ? tomanToRial(safe) : rialToToman(safe, 'round');
}

export function fromApiMoney(
  amountInApiUnit: number | null | undefined,
  displayUnit: MoneyUnit = DEFAULT_DISPLAY_MONEY_UNIT,
): number {
  return convertMoney(finiteAmount(amountInApiUnit), API_MONEY_UNIT, displayUnit);
}

export function toApiMoney(
  amountInDisplayUnit: number | null | undefined,
  displayUnit: MoneyUnit = DEFAULT_DISPLAY_MONEY_UNIT,
): number {
  return convertMoney(finiteAmount(amountInDisplayUnit), displayUnit, API_MONEY_UNIT);
}

export function currencyLabel(unit: MoneyUnit = DEFAULT_DISPLAY_MONEY_UNIT): string {
  return unit === 'toman' ? 'تومان' : 'ریال';
}

export function shortCurrencyLabel(unit: MoneyUnit = DEFAULT_DISPLAY_MONEY_UNIT): string {
  return unit === 'toman' ? 'ت' : 'ریال';
}

/** Formats an already-converted display-unit number with Persian digits and thousand separators. */
export function formatDisplayMoneyValue(amountInDisplayUnit: number | null | undefined): string {
  return Math.round(finiteAmount(amountInDisplayUnit)).toLocaleString('fa-IR');
}

/** Formats an already-converted display-unit number with currency label. */
export function formatDisplayMoney(
  amountInDisplayUnit: number | null | undefined,
  displayUnit: MoneyUnit = DEFAULT_DISPLAY_MONEY_UNIT,
): string {
  return `${formatDisplayMoneyValue(amountInDisplayUnit)} ${currencyLabel(displayUnit)}`;
}

/** Converts an API-unit (Toman) amount to `displayUnit` and formats digits only. */
export function formatMoneyValue(
  amountInApiUnit: number | null | undefined,
  displayUnit: MoneyUnit = DEFAULT_DISPLAY_MONEY_UNIT,
): string {
  return formatDisplayMoneyValue(fromApiMoney(amountInApiUnit, displayUnit));
}

/** Converts an API-unit (Toman) amount to `displayUnit` and formats with currency label. */
export function formatMoney(
  amountInApiUnit: number | null | undefined,
  displayUnit: MoneyUnit = DEFAULT_DISPLAY_MONEY_UNIT,
): string {
  return `${formatMoneyValue(amountInApiUnit, displayUnit)} ${currencyLabel(displayUnit)}`;
}

/** Formats an API-unit (Toman) amount into a plain ASCII numeric string for `<input>` initial drafts. */
export function formatInputMoneyValue(
  amountInApiUnit: number | null | undefined,
  displayUnit: MoneyUnit = DEFAULT_DISPLAY_MONEY_UNIT,
): string {
  if (amountInApiUnit === null || amountInApiUnit === undefined || Number.isNaN(Number(amountInApiUnit))) {
    return '';
  }
  return String(fromApiMoney(amountInApiUnit, displayUnit));
}

export type ParseMoneyFailure = 'empty' | 'numeric' | 'negative' | 'decimal' | 'zero' | 'not_multiple_of_10';

export interface ParseMoneyResult {
  ok: boolean;
  value?: number;
  code?: 'empty' | 'numeric' | 'negative' | 'decimal';
  message?: string;
}

export function parseMoneyInput(raw: string): ParseMoneyResult {
  const normalized = convertPersianDigitsToEnglish(raw)
    .replace(/[\s,،٬_\u200c\u00a0]/g, '')
    .trim();

  if (!normalized) {
    return { ok: false, code: 'empty', message: 'لطفاً مبلغ را وارد کنید.' };
  }
  if (normalized.startsWith('-')) {
    return { ok: false, code: 'negative', message: 'مبلغ نمی‌تواند منفی باشد.' };
  }
  if (normalized.includes('.') || normalized.includes('٫')) {
    return { ok: false, code: 'decimal', message: 'مبلغ باید عدد صحیح بدون اعشار باشد.' };
  }
  if (!/^\d+$/.test(normalized)) {
    return { ok: false, code: 'numeric', message: 'لطفاً فقط رقم معتبر وارد کنید.' };
  }

  const value = Number.parseInt(normalized, 10);
  if (!Number.isSafeInteger(value)) {
    return { ok: false, code: 'numeric', message: 'مبلغ واردشده خارج از محدوده مجاز است.' };
  }

  return { ok: true, value };
}

export interface ValidateMoneyResult {
  ok: boolean;
  displayAmount?: number;
  apiAmount?: number;
  code?: ParseMoneyFailure;
  message?: string;
}

export function validateMoneyInput(
  raw: string,
  displayUnit: MoneyUnit = DEFAULT_DISPLAY_MONEY_UNIT,
  options?: { allowZero?: boolean; allowEmptyAsZero?: boolean },
): ValidateMoneyResult {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed && options?.allowEmptyAsZero) {
    return { ok: true, displayAmount: 0, apiAmount: 0 };
  }

  const parsed = parseMoneyInput(trimmed);
  if (!parsed.ok || parsed.value === undefined) {
    return {
      ok: false,
      code: parsed.code ?? 'numeric',
      message: parsed.message ?? 'لطفاً فقط رقم معتبر وارد کنید.',
    };
  }

  if (options?.allowZero === false && parsed.value === 0) {
    return { ok: false, code: 'zero', message: 'مبلغ باید بیشتر از صفر باشد.' };
  }

  if (displayUnit === 'rial' && parsed.value % 10 !== 0) {
    return {
      ok: false,
      code: 'not_multiple_of_10',
      message: 'مبلغ به ریال باید مضرب ۱۰ باشد تا بدون گردشدن با سرور ثبت شود.',
    };
  }

  return {
    ok: true,
    displayAmount: parsed.value,
    apiAmount: displayUnit === 'rial' ? parsed.value / 10 : parsed.value,
  };
}

export function parseMoneyInputToApi(
  raw: string,
  displayUnit: MoneyUnit = DEFAULT_DISPLAY_MONEY_UNIT,
  options?: { allowZero?: boolean; allowEmptyAsZero?: boolean },
): number | null {
  const result = validateMoneyInput(raw, displayUnit, options);
  return result.ok ? result.apiAmount : null;
}
