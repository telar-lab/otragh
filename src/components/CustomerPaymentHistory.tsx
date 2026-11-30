import { useCallback, useEffect, useState } from 'react';
import { fetchOrderPaymentStatus, type OrderPaymentStatusResponse } from '../api/payments';
import {
  formatPaymentHistoryAmount,
  formatPaymentHistoryDate,
  paymentAttemptStatusLabel,
  paymentStatusLabel,
} from '../utils/paymentHistory';

interface CustomerPaymentHistoryProps {
  orderId: string | number;
  onStatusChange: (orderId: string | number, status: OrderPaymentStatusResponse) => void;
}

export function CustomerPaymentHistory({ orderId, onStatusChange }: CustomerPaymentHistoryProps) {
  const [history, setHistory] = useState<OrderPaymentStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchOrderPaymentStatus(orderId);
      setHistory(result);
      onStatusChange(orderId, result);
    } catch {
      setError('دریافت سوابق پرداخت ممکن نشد.');
    } finally {
      setLoading(false);
    }
  }, [orderId, onStatusChange]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchOrderPaymentStatus(orderId)
      .then((result) => {
        if (active) {
          setHistory(result);
          onStatusChange(orderId, result);
        }
      })
      .catch(() => {
        if (active) setError('دریافت سوابق پرداخت ممکن نشد.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderId, onStatusChange]);

  if (loading) {
    return <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-500">در حال دریافت سوابق پرداخت...</div>;
  }

  if (error || !history) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 space-y-2">
        <p className="text-xs font-bold text-amber-800">{error || 'سوابق پرداخت در دسترس نیست.'}</p>
        <button type="button" onClick={() => void refresh()} className="text-xs font-bold text-amber-900 underline underline-offset-2">
          تلاش دوباره
        </button>
      </div>
    );
  }

  const attempts = [...history.attempts].sort((a, b) => b.id - a.id);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3" aria-label="سوابق پرداخت فاکتور">
      <div className="flex items-center justify-between gap-2">
        <h5 className="text-xs font-black text-slate-800">وضعیت و سوابق پرداخت</h5>
        <button type="button" onClick={() => void refresh()} className="text-[10px] font-bold text-brand-primary underline underline-offset-2">
          به‌روزرسانی
        </button>
      </div>
      <p className="text-[11px] font-bold text-slate-700">
        وضعیت فعلی: <span className="text-brand-primary">{paymentStatusLabel(history.payment_status)}</span>
      </p>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-slate-50 p-2">
          <span className="block text-[9px] text-slate-500">مبلغ فاکتور</span>
          <strong className="block mt-1 text-[10px] text-slate-800">{formatPaymentHistoryAmount(history.total_amount)}</strong>
        </div>
        <div className="rounded-lg bg-emerald-50 p-2">
          <span className="block text-[9px] text-emerald-700">پرداخت‌شده</span>
          <strong className="block mt-1 text-[10px] text-emerald-800">{formatPaymentHistoryAmount(history.paid_amount)}</strong>
        </div>
        <div className="rounded-lg bg-slate-50 p-2">
          <span className="block text-[9px] text-slate-500">باقی‌مانده</span>
          <strong className="block mt-1 text-[10px] text-slate-800">{history.remaining_amount === null ? 'نیازمند تطبیق' : formatPaymentHistoryAmount(history.remaining_amount)}</strong>
        </div>
      </div>
      {attempts.length === 0 ? (
        <p className="text-[11px] text-slate-500">هنوز رویداد پرداختی برای این فاکتور ثبت نشده است.</p>
      ) : (
        <ol className="space-y-2">
          {attempts.map((attempt) => (
            <li key={attempt.id} className="flex items-start justify-between gap-3 border-t border-slate-100 pt-2 first:border-0 first:pt-0">
              <div className="min-w-0 space-y-1">
                <p className="text-[11px] font-bold text-slate-800">{paymentAttemptStatusLabel(attempt.status)}</p>
                <p className="text-[10px] text-slate-500">{formatPaymentHistoryDate(attempt.created_at)}</p>
                {attempt.ref_number && <p className="text-[10px] font-mono text-slate-500" dir="ltr">کد مرجع: {attempt.ref_number}</p>}
              </div>
              <span className="shrink-0 text-[10px] font-mono text-slate-700">{formatPaymentHistoryAmount(attempt.amount)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
