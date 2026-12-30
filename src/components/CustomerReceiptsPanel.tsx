import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { currencyLabel, formatMoney, type MoneyUnit } from '../utils/currency';
import { buildReceiptAllocations } from '../api/customerReceiptAllocations';
import {
  clearReceiptAttempt,
  persistReceiptAttempt,
  restoreReceiptAttempt,
  resolveReceiptAttempt,
} from '../api/adminReceiptIdempotency';
import {
  RECEIPT_TENDER_LABELS,
  listCustomerReceipts,
  listLegacyUnreconciled,
  recordCustomerReceipt,
  reverseCustomerReceipt,
  type ApiCustomerReceipt,
  type CustomerReceipt,
  type LegacyUnreconciledItem,
} from '../api/adminReceipts';

interface ReceiptOrderOption {
  id: string;
  label: string;
  remaining: number;
}

interface Props {
  adminUserId: string;
  customerId: number | string;
  orders: ReceiptOrderOption[];
  displayUnit: MoneyUnit;
  onRecorded?: () => void;
}

function createKey(): string {
  return `receipt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function CustomerReceiptsPanel({ adminUserId, customerId, orders, displayUnit, onRecorded }: Props) {
  const [receipts, setReceipts] = useState<CustomerReceipt[]>([]);
  const [unallocatedCredit, setUnallocatedCredit] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tender, setTender] = useState<ApiCustomerReceipt['tender']>('cash');
  const [allocationAmounts, setAllocationAmounts] = useState<Record<string, string>>({});
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  // Keep the same key when a request may have committed but its response was lost.
  // A changed payload gets a new key; a successful request clears the attempt.
  const receiptAttemptRef = useRef<{ signature: string; key: string } | null>(null);
  const [reversingId, setReversingId] = useState<number | null>(null);
  const [legacy, setLegacy] = useState<{ items: LegacyUnreconciledItem[]; count: number; amount: number }>({
    items: [],
    count: 0,
    amount: 0,
  });

  const unpaidOrders = useMemo(
    () => orders.filter((order) => order.remaining > 0),
    [orders],
  );

  const load = useCallback(async () => {
    if (typeof customerId !== 'number' && !customerId) return;
    setLoading(true);
    setError(null);
    try {
      const [result, legacyResult] = await Promise.all([
        listCustomerReceipts(customerId),
        listLegacyUnreconciled(customerId),
      ]);
      setReceipts(result.receipts);
      setUnallocatedCredit(result.unallocatedCredit);
      setLegacy({ items: legacyResult.items, count: legacyResult.count, amount: legacyResult.amount });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'دریافت فهرست تسویه‌ها ناموفق بود.');
    } finally {
      setLoading(false);
    }
  }, [customerId]);

  useEffect(() => {
    void load();
  }, [load]);

  const allocationSummary = useMemo(
    () => buildReceiptAllocations(unpaidOrders, allocationAmounts, displayUnit),
    [unpaidOrders, allocationAmounts],
  );
  const numericAmount = allocationSummary.total;
  const canSubmit = allocationSummary.allocations.length > 0
    && allocationSummary.invalidOrderIds.length === 0
    && numericAmount > 0
    && !submitting;

  const submit = async () => {
    if (!canSubmit) return;
    const receiptPayload = {
      amount: numericAmount,
      tender,
      reference: reference.trim(),
      note: note.trim(),
      allocations: allocationSummary.allocations,
    };
    const signature = JSON.stringify([customerId, receiptPayload]);
    const storageKey = `otragh:customer-receipt-attempt:${encodeURIComponent(adminUserId)}:${customerId}`;
    if (!receiptAttemptRef.current || receiptAttemptRef.current.signature !== signature) {
      try {
        const restored = typeof window !== 'undefined'
          ? restoreReceiptAttempt(window.sessionStorage, storageKey, signature, createKey)
          : null;
        receiptAttemptRef.current = restored
          ?? resolveReceiptAttempt(receiptAttemptRef.current, signature, createKey);
      } catch {
        receiptAttemptRef.current = resolveReceiptAttempt(receiptAttemptRef.current, signature, createKey);
      }
    }
    if (typeof window !== 'undefined') {
      try {
        persistReceiptAttempt(window.sessionStorage, storageKey, receiptAttemptRef.current);
      } catch {
        // sessionStorage can be blocked by browser privacy settings.
      }
    }

    setSubmitting(true);
    setError(null);
    try {
      await recordCustomerReceipt(customerId, {
        ...receiptPayload,
        idempotencyKey: receiptAttemptRef.current.key,
      });
      receiptAttemptRef.current = null;
      if (typeof window !== 'undefined') {
        try {
          clearReceiptAttempt(window.sessionStorage, storageKey);
        } catch {
          // Best-effort cleanup when sessionStorage is restricted.
        }
      }
      setAllocationAmounts({});
      setReference('');
      setNote('');
      await load();
      onRecorded?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت دریافت ناموفق بود.');
    } finally {
      setSubmitting(false);
    }
  };

  const reverse = async (receipt: CustomerReceipt) => {
    if (receipt.reversed || reversingId !== null) return;
    const reason = window.prompt('دلیل برگشت این دریافت را بنویسید (حداقل ۳ نویسه):', '');
    if (reason === null) return;
    if (reason.trim().length < 3) {
      setError('دلیل برگشت باید حداقل ۳ نویسه باشد.');
      return;
    }
    setReversingId(receipt.id);
    setError(null);
    try {
      await reverseCustomerReceipt(customerId, receipt.id, reason.trim());
      await load();
      onRecorded?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'برگشت دریافت ناموفق بود.');
    } finally {
      setReversingId(null);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h5 className="text-[11px] font-extrabold text-slate-800">دریافت و تسویه</h5>
        {unallocatedCredit > 0 && (
          <span className="text-[10px] font-bold rounded-md bg-amber-100 text-amber-800 px-2 py-0.5">
            اعتبار بدون تخصیص: {formatMoney(unallocatedCredit, displayUnit)}
          </span>
        )}
      </div>

      {loading ? (
        <p className="text-[10px] text-slate-400">در حال بارگذاری…</p>
      ) : receipts.length === 0 ? (
        <p className="text-[10px] text-slate-400">هنوز دریافتی برای این مشتری ثبت نشده است.</p>
      ) : (
        <ul className="space-y-1.5 pl-1">
          {receipts.map((receipt) => (
            <li
              key={receipt.id}
              className={`rounded-lg border px-2.5 py-1.5 text-[10px] ${
                receipt.reversed ? 'bg-rose-50/60 border-rose-100' : 'bg-white border-slate-100'
              }`}
            >
              <div className="flex items-center justify-between font-bold text-slate-700">
                <span className={receipt.reversed ? 'line-through text-rose-700' : ''}>
                  {formatMoney(receipt.amount, displayUnit)} · {RECEIPT_TENDER_LABELS[receipt.tender]}
                </span>
                <span className="text-slate-400 font-normal">{receipt.receivedAt}</span>
              </div>
              {receipt.reference && <div className="text-slate-500">مرجع: {receipt.reference}</div>}
              {receipt.reversed ? (
                <div className="text-rose-700 font-bold">
                  برگشت‌خورده{receipt.reversalReason ? ` · ${receipt.reversalReason}` : ''}
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 text-slate-500">
                  <span>تخصیص به {receipt.allocations.length.toLocaleString('fa-IR')} فاکتور</span>
                  <button
                    type="button"
                    disabled={reversingId !== null}
                    onClick={() => void reverse(receipt)}
                    className="rounded-md border border-rose-200 bg-white px-2 py-0.5 font-bold text-rose-700 disabled:opacity-50"
                  >
                    {reversingId === receipt.id ? 'در حال برگشت…' : 'برگشت دریافت'}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {legacy.count > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[10px] space-y-1">
          <p className="font-extrabold text-amber-900">
            سوابق قدیمی نامشخص: {legacy.count.toLocaleString('fa-IR')} فاکتور · {formatMoney(legacy.amount, displayUnit)}
          </p>
          <p className="text-amber-800 leading-relaxed">
            این مبالغ نه بدهی قطعی و نه وصول قطعی هستند. فقط برای بررسی نمایش داده می‌شوند؛ هیچ ثبت خودکاری انجام نمی‌شود.
          </p>
          <ul className="space-y-0.5">
            {legacy.items.map((item) => (
              <li key={item.orderId} className="flex justify-between gap-2 text-amber-900">
                <span>
                  {item.orderNumber} · {item.createdAt ?? ''}
                  <span className="mr-1 text-[9px] text-amber-700">
                    {item.bucket === 'legacy_online_unreconciled' ? 'روش آنلاین بدون دفتر پرداخت' : 'نقدی / کارت‌خوان قدیمی'}
                  </span>
                </span>
                <span className="font-bold">{formatMoney(item.totalAmount, displayUnit)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {unpaidOrders.length === 0 ? (
        <p className="text-[10px] font-bold text-emerald-700">فاکتور پرداخت‌نشده‌ای برای این مشتری نیست.</p>
      ) : (
        <div className="space-y-2">
          <p className="text-[10px] font-bold text-slate-600">مبلغی را که از این دریافت به هر فاکتور اختصاص می‌دهید وارد کنید. یک دریافت می‌تواند بین چند فاکتور تقسیم شود.</p>
          <div className="max-h-48 overflow-y-auto space-y-1.5">
            {unpaidOrders.map((order) => (
              <label key={order.id} className="grid grid-cols-[minmax(0,1fr)_112px] items-center gap-2 rounded-lg border border-slate-200 bg-white p-2">
                <span className="min-w-0">
                  <span className="block truncate text-[10px] font-bold text-slate-700">{order.label}</span>
                  <span className="block text-[9px] text-slate-400">مانده: {formatMoney(order.remaining, displayUnit)}</span>
                </span>
                <input
                  value={allocationAmounts[order.id] ?? ''}
                  onChange={(e) => setAllocationAmounts((previous) => ({ ...previous, [order.id]: e.target.value }))}
                  inputMode="numeric"
                  aria-label={`مبلغ تخصیص برای ${order.label}`}
                  placeholder={`تخصیص (${currencyLabel(displayUnit)})`}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-2 text-[11px] font-bold"
                />
              </label>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-white border border-slate-200 px-2 py-2 text-[10px]">
              <span className="block text-slate-400">جمع تخصیص دریافت</span>
              <strong className="text-slate-800">{formatMoney(numericAmount, displayUnit)}</strong>
            </div>
            <select
              value={tender}
              onChange={(e) => setTender(e.target.value as ApiCustomerReceipt['tender'])}
              className="bg-white border border-slate-200 rounded-lg py-2 px-2 text-[11px] font-bold"
            >
              {(Object.keys(RECEIPT_TENDER_LABELS) as Array<ApiCustomerReceipt['tender']>).map((key) => (
                <option key={key} value={key}>{RECEIPT_TENDER_LABELS[key]}</option>
              ))}
            </select>
          </div>
          <input
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="شماره مرجع (اختیاری)"
            className="w-full bg-white border border-slate-200 rounded-lg py-2 px-2 text-[11px]"
          />
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="توضیح (اختیاری)"
            className="w-full bg-white border border-slate-200 rounded-lg py-2 px-2 text-[11px]"
          />
          {allocationSummary.invalidOrderIds.length > 0 && (
            <p className="text-[10px] font-bold text-rose-600">مبلغ تخصیص هر فاکتور باید مثبت و از مانده همان فاکتور بیشتر نباشد.</p>
          )}
          {error && <p className="text-[10px] font-bold text-rose-600">{error}</p>}
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => void submit()}
            className="w-full rounded-lg bg-emerald-600 text-white py-2 text-[11px] font-extrabold disabled:opacity-50"
          >
            {submitting ? 'در حال ثبت…' : 'ثبت دریافت'}
          </button>
        </div>
      )}
    </div>
  );
}
