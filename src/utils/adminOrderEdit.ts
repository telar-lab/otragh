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


export type InvoiceEditPaymentMethod = 'cash' | 'pos' | 'online' | 'card_to_card';

export interface InvoiceEditItemSnapshot {
  menuItemId: string | number;
  quantity: number;
  price: number;
}

export interface InvoiceEditChangeSetInput {
  currentItems: InvoiceEditItemSnapshot[];
  nextItems: InvoiceEditItemSnapshot[];
  currentDiscount: number;
  nextDiscount: number;
  currentDeliveryFee: number;
  nextDeliveryFee: number;
  currentPaymentMethod: InvoiceEditPaymentMethod;
  nextPaymentMethod: InvoiceEditPaymentMethod;
  currentIsSnappfood: boolean;
  nextIsSnappfood: boolean;
  includeSnappfood: boolean;
  paymentReconciliationRequired: boolean;
  isLegacySnappfoodPayment: boolean;
}

export interface InvoiceEditChangeSet {
  itemsChanged: boolean;
  discountChanged: boolean;
  deliveryFeeChanged: boolean;
  isSnappChanged: boolean;
  shouldSendPaymentMethod: boolean;
  financialChanged: boolean;
  contentChanged: boolean;
}

/**
 * Separates source metadata corrections from financial invoice changes.
 * A source-only correction must never trigger implicit payment reconciliation.
 */
export function getInvoiceEditChangeSet(input: InvoiceEditChangeSetInput): InvoiceEditChangeSet {
  const normalizeItems = (items: InvoiceEditItemSnapshot[]) =>
    items.map((item) => ({
      id: item.menuItemId,
      q: item.quantity,
      p: item.price,
    }));

  const itemsChanged =
    JSON.stringify(normalizeItems(input.nextItems)) !== JSON.stringify(normalizeItems(input.currentItems));
  const discountChanged = input.nextDiscount !== input.currentDiscount;
  const deliveryFeeChanged = input.nextDeliveryFee !== input.currentDeliveryFee;
  const isSnappChanged = input.includeSnappfood && input.nextIsSnappfood !== input.currentIsSnappfood;
  const shouldSendPaymentMethod =
    input.nextPaymentMethod !== input.currentPaymentMethod
    || (!isSnappChanged
      && input.paymentReconciliationRequired
      && !input.isLegacySnappfoodPayment
      && (input.nextPaymentMethod === 'cash' || input.nextPaymentMethod === 'pos'));
  const financialChanged =
    itemsChanged
    || discountChanged
    || deliveryFeeChanged
    || shouldSendPaymentMethod;

  return {
    itemsChanged,
    discountChanged,
    deliveryFeeChanged,
    isSnappChanged,
    shouldSendPaymentMethod,
    financialChanged,
    contentChanged: financialChanged || isSnappChanged,
  };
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
    return 'این فاکتور تسویه شده یا در وضعیت محدود است؛ اطلاعات غیرمالی قابل اصلاح است، اما اصلاح اقلام و مبلغ در مسیر تعدیل مالی انجام می‌شود که هنوز در حال پیاده‌سازی است.';
  }

  if (error.errors?.version?.length) {
    return 'نسخه فاکتور معتبر نیست. صفحه را تازه‌سازی کنید.';
  }

  return null;
}
