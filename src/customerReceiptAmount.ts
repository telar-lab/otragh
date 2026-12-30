import { validateMoneyInput, type MoneyUnit } from './utils/currency';

export type CustomerReceiptAmountResult =
  | { ok: true; displayAmount: number; apiAmount: number }
  | { ok: false; code: string; message: string };

/** Parse the operator's displayed currency and return the API's canonical Toman amount. */
export function parseCustomerReceiptAmount(raw: string, displayUnit: MoneyUnit): CustomerReceiptAmountResult {
  const parsed = validateMoneyInput(raw, displayUnit, { allowZero: false });
  if (!parsed.ok || parsed.displayAmount === undefined || parsed.apiAmount === undefined) {
    return {
      ok: false,
      code: parsed.code ?? 'numeric',
      message: parsed.message ?? 'لطفاً مبلغ معتبر و بزرگ‌تر از صفر وارد کنید.',
    };
  }

  return {
    ok: true,
    displayAmount: parsed.displayAmount,
    apiAmount: parsed.apiAmount,
  };
}
