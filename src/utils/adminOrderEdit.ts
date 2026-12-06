import { ApiError } from '../api/client';

export type InvoiceEditReasonValidation =
  | { ok: true; value: string }
  | { ok: false; code: 'required' | 'too_short' | 'too_long'; message: string };

export function validateInvoiceEditReason(value: string): InvoiceEditReasonValidation {
  const normalized = value.trim();

  if (!normalized) {
    return {
      ok: false,
      code: 'required',
      message: 'وارد کردن دلیل ویرایش الزامی است.',
    };
  }

  const characterCount = Array.from(normalized).length;

  if (characterCount < 3) {
    return {
      ok: false,
      code: 'too_short',
      message: 'دلیل ویرایش باید حداقل ۳ نویسه داشته باشد.',
    };
  }

  if (characterCount > 500) {
    return {
      ok: false,
      code: 'too_long',
      message: 'دلیل ویرایش نباید بیشتر از ۵۰۰ نویسه باشد.',
    };
  }

  return { ok: true, value: normalized };
}

export function getInvoiceEditErrorMessage(error: unknown): string | null {
  if (!(error instanceof ApiError)) return null;

  if (error.status === 409) {
    return 'این فاکتور هم‌زمان تغییر کرده است. صفحه را تازه‌سازی کنید و دوباره ویرایش را انجام دهید.';
  }

  if (error.status !== 422) return null;

  if (error.errors?.reason?.length) {
    return 'دلیل ویرایش معتبر نیست؛ باید بین ۳ تا ۵۰۰ نویسه باشد و خالی نباشد.';
  }

  if (error.errors?.order?.length) {
    return 'این فاکتور به دلیل وضعیت سفارش یا تسویه پرداخت قابل ویرایش نیست.';
  }

  if (error.errors?.version?.length) {
    return 'نسخه فاکتور معتبر نیست. صفحه را تازه‌سازی کنید.';
  }

  return null;
}
