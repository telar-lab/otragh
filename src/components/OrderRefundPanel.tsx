import { useCallback, useEffect, useState } from 'react';
import { formatMoney, type MoneyUnit } from '../utils/currency';
import { createIdempotencyKey, useAsyncAction } from './AsyncAction';
import { fetchOrderRefunds, recordOrderRefund, type OrderRefund, type OrderRefundSummary } from '../api/orderRefunds';

interface Props {
  orderId: string | number;
  displayUnit: MoneyUnit;
}

const TENDERS: Array<{ value: OrderRefund['tender']; label: string }> = [
  { value: 'cash', label: 'نقدی' },
  { value: 'pos', label: 'کارت‌خوان' },
  { value: 'online', label: 'درگاه آنلاین' },
  { value: 'card_to_card', label: 'کارت‌به‌کارت' },
  { value: 'other', label: 'سایر' },
];

export function OrderRefundPanel({ orderId, displayUnit }: Props) {
  const [refunds, setRefunds] = useState<OrderRefund[]>([]);
  const [summary, setSummary] = useState<OrderRefundSummary | null>(null);
  const [amount, setAmount] = useState('');
  const [tender, setTender] = useState<OrderRefund['tender']>('cash');
  const [reason, setReason] = useState('');
  const [reference, setReference] = useState('');
  const [confirmedPaidBack, setConfirmedPaidBack] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchOrderRefunds(orderId);
      setRefunds(result.refunds);
      setSummary(result.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'دریافت سوابق برگشت وجه ناموفق بود.');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => { void load(); }, [load]);

  const submit = useAsyncAction(async () => {
    const numericAmount = Number(amount);
    if (!Number.isSafeInteger(numericAmount) || numericAmount <= 0) {
      setError('مبلغ برگشت باید یک عدد صحیح مثبت و به ریال باشد.');
      return;
    }
    if (!reason.trim() || reason.trim().length < 3) {
      setError('ثبت دلیل معتبر برای برگشت وجه الزامی است.');
      return;
    }
    if (!confirmedPaidBack) {
      setError('برای ثبت سند باید تأیید کنید که وجه واقعاً خارج از سامانه به مشتری برگشت داده شده است.');
      return;
    }
    if (!summary || numericAmount > summary.refundable_amount) {
      setError('مبلغ واردشده از مانده قابل برگشت بیشتر است.');
      return;
    }

    setError(null);
    setSuccess(null);
    try {
      const result = await recordOrderRefund(orderId, {
        amount: numericAmount,
        tender,
        reason: reason.trim(),
        ...(reference.trim() ? { reference: reference.trim() } : {}),
        idempotency_key: createIdempotencyKey('refund'),
      });
      setSummary(result.summary);
      setRefunds((previous) => result.created ? [result.refund, ...previous] : previous);
      setAmount('');
      setReason('');
      setReference('');
      setConfirmedPaidBack(false);
      setSuccess(result.created ? 'سند برگشت وجه ثبت شد. این عملیات هیچ پرداختی را از طرف سامانه اجرا نکرد.' : 'درخواست تکراری شناسایی شد؛ سند قبلی حفظ شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت سند برگشت وجه ناموفق بود.');
    }
  });

  return (
    <section className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 space-y-3" aria-label="مدیریت برگشت وجه">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h5 className="text-xs font-black text-slate-900">برگشت وجه واقعی</h5>
          <p className="mt-1 text-[10px] text-slate-600">ابطال فاکتور به‌تنهایی به معنی برگشت پول نیست. این بخش فقط سند برگشت وجهی را ثبت می‌کند که قبلاً انجام شده است.</p>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-bold disabled:opacity-50">به‌روزرسانی</button>
      </div>

      {summary && (
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-lg bg-white p-2"><span className="block text-[9px] text-slate-500">وصول قطعی</span><strong className="text-[11px]">{formatMoney(summary.paid_amount, displayUnit)}</strong></div>
          <div className="rounded-lg bg-white p-2"><span className="block text-[9px] text-slate-500">برگشت ثبت‌شده</span><strong className="text-[11px]">{formatMoney(summary.refunded_amount, displayUnit)}</strong></div>
          <div className="rounded-lg bg-white p-2"><span className="block text-[9px] text-slate-500">قابل برگشت</span><strong className="text-[11px]">{formatMoney(summary.refundable_amount, displayUnit)}</strong></div>
        </div>
      )}

      {loading && <p role="status" className="text-[10px] text-slate-500">در حال دریافت سوابق برگشت وجه…</p>}
      {error && <p role="alert" className="rounded-lg bg-rose-100 p-2 text-[10px] font-bold text-rose-800">{error}</p>}
      {success && <p role="status" className="rounded-lg bg-emerald-100 p-2 text-[10px] font-bold text-emerald-800">{success}</p>}

      {summary && summary.refundable_amount > 0 && !loading && (
        <div className="rounded-lg border border-amber-200 bg-white p-3 space-y-2">
          <h6 className="text-[11px] font-black text-slate-800">ثبت برگشت انجام‌شده</h6>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="space-y-1 text-[10px] font-bold text-slate-600">مبلغ به ریال
              <input inputMode="numeric" type="number" min="1" max={summary.refundable_amount} step="1" value={amount} onChange={(event) => setAmount(event.target.value)} className="w-full rounded-lg border border-slate-200 p-2 text-xs" placeholder="مثلاً 250000" />
            </label>
            <label className="space-y-1 text-[10px] font-bold text-slate-600">روش برگشت
              <select value={tender} onChange={(event) => setTender(event.target.value as OrderRefund['tender'])} className="w-full rounded-lg border border-slate-200 p-2 text-xs">
                {TENDERS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            <label className="space-y-1 text-[10px] font-bold text-slate-600">مرجع / شماره پیگیری (اختیاری)
              <input value={reference} onChange={(event) => setReference(event.target.value)} maxLength={128} className="w-full rounded-lg border border-slate-200 p-2 text-xs" />
            </label>
            <label className="space-y-1 text-[10px] font-bold text-slate-600 sm:col-span-2">دلیل برگشت وجه
              <textarea value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} rows={2} className="w-full rounded-lg border border-slate-200 p-2 text-xs" />
            </label>
          </div>
          <label className="flex items-start gap-2 text-[10px] font-bold text-rose-800">
            <input type="checkbox" checked={confirmedPaidBack} onChange={(event) => setConfirmedPaidBack(event.target.checked)} className="mt-0.5" />
            تأیید می‌کنم وجه با این مبلغ و روش، واقعاً به مشتری برگشت داده شده است؛ این ثبت، عملیات پرداخت یا انتقال وجه را اجرا نمی‌کند.
          </label>
          <button type="button" onClick={() => void submit.execute()} disabled={submit.isLoading || !confirmedPaidBack} className="rounded-lg bg-slate-900 px-4 py-2 text-[10px] font-black text-white disabled:opacity-40">
            {submit.isLoading ? 'در حال ثبت…' : 'ثبت سند برگشت وجه انجام‌شده'}
          </button>
        </div>
      )}

      {refunds.length > 0 && (
        <div className="space-y-1">
          <h6 className="text-[10px] font-black text-slate-700">سوابق برگشت وجه</h6>
          {refunds.map((refund) => (
            <div key={refund.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white bg-white p-2 text-[10px]">
              <div><strong>{formatMoney(refund.amount, displayUnit)}</strong><span className="mx-2 text-slate-500">{TENDERS.find((item) => item.value === refund.tender)?.label ?? refund.tender}</span><span className="text-slate-500">{refund.reason}</span></div>
              <span className="font-mono text-slate-400">{refund.reference || refund.refunded_at}</span>
            </div>
          ))}
        </div>
      )}

      {!loading && summary?.paid_amount === 0 && <p className="text-[10px] text-slate-600">برای این فاکتور وصول قطعی ثبت نشده است؛ امکان ثبت برگشت وجه وجود ندارد.</p>}
    </section>
  );
}
