import type { PaymentAttemptRecord } from '../api/payments';

export function paymentStatusLabel(status: string): string {
  switch (status) {
    case 'paid': return 'پرداخت تأیید شده';
    case 'partially_paid': return 'پرداخت جزئی (مانده باقی است)';
    case 'unpaid': return 'پرداخت‌نشده';
    case 'redirected': return 'منتظر تکمیل پرداخت';
    case 'pending': return 'در انتظار نتیجه';
    case 'processing': return 'در حال بررسی';
    case 'failed': return 'پرداخت ناموفق';
    case 'cancelled': return 'لغو شده';
    case 'expired': return 'منقضی شده';
    case 'review_required': return 'نیازمند بررسی اپراتور';
    case 'unknown': return 'وضعیت نامشخص';
    default: return 'وضعیت ثبت نشده';
  }
}

export function paymentAttemptStatusLabel(status: PaymentAttemptRecord['status']): string {
  switch (status) {
    case 'redirected': return 'درگاه پرداخت ایجاد شد';
    case 'verified':
    case 'paid': return 'پرداخت تأیید شد';
    case 'failed': return 'ناموفق';
    case 'cancelled': return 'لغو شده';
    case 'expired': return 'منقضی شده';
    case 'unknown': return 'وضعیت نامشخص';
    case 'review_required': return 'نیازمند بررسی';
    case 'processing': return 'در حال بررسی';
    case 'pending':
    case 'initiated': return 'در انتظار نتیجه';
    default: return 'ثبت‌شده';
  }
}

export function formatPaymentHistoryAmount(amount: number): string {
  return `${Math.max(0, Math.trunc(amount)).toLocaleString('fa-IR')} تومان`;
}

export function formatPaymentHistoryDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('fa-IR', { dateStyle: 'medium', timeStyle: 'short' });
}
