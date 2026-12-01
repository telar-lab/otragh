import { ApiError } from '../api/client';

export interface CheckoutQuoteReference {
  quote_token: string;
  accepted_terms_version: number;
}

export interface CheckoutOrderFields {
  address_id?: number;
  delivery_address?: {
    label?: string;
    recipient_name: string;
    recipient_phone: string;
    address_line: string;
    postal_code?: string;
  };
  payment_method: 'online' | 'pos' | 'cash';
  notes?: string;
  idempotencyKey: string;
}

export interface CheckoutOrderPayload extends CheckoutOrderFields {
  quote_token: string;
  accepted_terms_version: number;
}

const CHECKOUT_FIELD_LABELS: Record<string, string> = {
  'accepted_terms_version': 'نسخه شرایط سفارش',
  'address_id': 'آدرس ذخیره‌شده',
  'coupon_code': 'کد تخفیف',
  'delivery_address': 'آدرس تحویل',
  'delivery_address.address_line': 'نشانی تحویل',
  'delivery_address.recipient_name': 'نام تحویل‌گیرنده',
  'delivery_address.recipient_phone': 'شماره تماس تحویل‌گیرنده',
  'delivery_date': 'تاریخ تحویل',
  'delivery_slot_id': 'بازه زمانی تحویل',
  'Idempotency-Key': 'شناسه یکتای ثبت سفارش',
  'items': 'اقلام سبد خرید',
  'order_type': 'نوع سفارش',
  'payment_method': 'روش پرداخت',
  'quote_token': 'پیش‌فاکتور سفارش',
  'terms': 'شرایط ثبت سفارش',
  'store': 'وضعیت سفارش‌گیری',
  'notes': 'توضیحات سفارش',
};

export function buildOrderPayloadFromQuote(
  quote: CheckoutQuoteReference,
  fields: CheckoutOrderFields,
): CheckoutOrderPayload {
  return {
    ...fields,
    quote_token: quote.quote_token,
    // The quote is the server-authoritative snapshot for the terms version.
    accepted_terms_version: quote.accepted_terms_version,
  };
}

export function formatCheckoutApiError(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'ثبت سفارش ممکن نشد. لطفاً دوباره تلاش کنید.';
  }

  const details = Object.entries(error.errors ?? {}).flatMap(([field, messages]) => {
    const label = CHECKOUT_FIELD_LABELS[field]
      ?? (field.startsWith('items.') ? 'اقلام سبد خرید' : field);

    return (messages ?? []).map((message) => `- ${label}: ${message}`);
  });

  if (details.length === 0) {
    return error.message || 'ثبت سفارش ممکن نشد. لطفاً دوباره تلاش کنید.';
  }

  return [error.message, 'جزئیات خطا:', ...details].filter(Boolean).join('\n');
}
