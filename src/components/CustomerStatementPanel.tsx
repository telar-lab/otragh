import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatMoney, type MoneyUnit } from '../utils/currency';
import { formatOrderDateTime } from '../utils';
import {
  fetchCustomerStatement,
  type CustomerStatementData,
  type CustomerStatementEvent,
  type CustomerStatementEventType,
  type CustomerStatementFilters,
} from '../api/customerStatement';

interface Props {
  customerId: number | string;
  displayUnit: MoneyUnit;
  onOpenOrder?: (orderId: number) => void;
}

const EVENT_LABELS: Record<CustomerStatementEventType, string> = {
  invoice: 'صدور فاکتور',
  payment: 'پرداخت',
  receipt: 'دریافت',
  receipt_reversal: 'برگشت دریافت',
  refund: 'برگشت وجه',
};

const STATUS_LABELS: Record<string, string> = {
  pending: 'در انتظار',
  confirmed: 'تأییدشده',
  completed: 'تکمیل‌شده',
  cancelled: 'لغوشده',
  voided: 'باطل‌شده',
  paid: 'پرداخت‌شده',
  reversed: 'برگشت‌خورده',
};

const TENDER_LABELS: Record<string, string> = {
  cash: 'نقدی',
  pos: 'کارت‌خوان',
  online: 'آنلاین',
  zibal: 'درگاه آنلاین',
  card_to_card: 'کارت‌به‌کارت',
  manual_receipt: 'دریافت دستی',
  other: 'سایر',
};

function amount(value: number, unit: MoneyUnit): string {
  return formatMoney(value, unit);
}

function eventLabel(event: CustomerStatementEvent): string {
  return EVENT_LABELS[event.type] ?? event.description;
}

function csvCell(value: string | number | null): string {
  const raw = value === null ? '' : String(value);
  return `"${raw.replace(/"/g, '""')}"`;
}

function downloadCsv(rows: CustomerStatementEvent[], customerId: string | number): void {
  const header = ['تاریخ', 'نوع رویداد', 'شرح', 'شماره سند', 'بدهکار', 'بستانکار', 'مانده پس از رویداد', 'وضعیت', 'روش دریافت'];
  const lines = [
    header.map(csvCell).join(','),
    ...rows.map((event) => [
      formatOrderDateTime(event.occurred_at) || event.occurred_at,
      eventLabel(event),
      event.description,
      event.reference ?? event.document_id,
      event.debit,
      event.credit,
      event.balance_after,
      STATUS_LABELS[event.status] ?? event.status,
      event.tender ? (TENDER_LABELS[event.tender] ?? event.tender) : '',
    ].map(csvCell).join(',')),
  ];
  const blob = new Blob(['\uFEFF', lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `otragh-customer-statement-${customerId}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export function CustomerStatementPanel({ customerId, displayUnit, onOpenOrder }: Props) {
  const [statement, setStatement] = useState<CustomerStatementData | null>(null);
  const [meta, setMeta] = useState({ page: 1, per_page: 50, total: 0, last_page: 1 });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<CustomerStatementFilters>({ per_page: 50 });
  const [applied, setApplied] = useState<CustomerStatementFilters>({ per_page: 50 });
  const [page, setPage] = useState(1);
  const requestIdRef = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const result = await fetchCustomerStatement(customerId, { ...applied, page, per_page: applied.per_page ?? 50 });
      if (requestId !== requestIdRef.current) return;
      setStatement(result.data);
      setMeta(result.meta);
    } catch (err) {
      if (requestId === requestIdRef.current) {
        setError(err instanceof Error ? err.message : 'دریافت صورت‌حساب مشتری ناموفق بود.');
      }
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, [customerId, applied, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const applyFilters = () => {
    setPage(1);
    setApplied({ ...draft, per_page: 50 });
  };

  const clearFilters = () => {
    const empty: CustomerStatementFilters = { per_page: 50 };
    setDraft(empty);
    setApplied(empty);
    setPage(1);
  };

  const exportAll = async () => {
    if (!statement || exporting) return;
    setExporting(true);
    setError(null);
    try {
      const allRows: CustomerStatementEvent[] = [];
      let currentPage = 1;
      let lastPage = 1;
      do {
        const result = await fetchCustomerStatement(customerId, {
          ...applied,
          page: currentPage,
          per_page: 100,
        });
        allRows.push(...result.data.events);
        lastPage = result.meta.last_page;
        currentPage += 1;
      } while (currentPage <= lastPage);
      downloadCsv(allRows, customerId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خروجی صورت‌حساب ایجاد نشد.');
    } finally {
      setExporting(false);
    }
  };

  const summaryCards = useMemo(() => statement ? [
    { label: 'مجموع فاکتورها', value: statement.summary.order_value, tone: 'border-slate-200 bg-white text-slate-900' },
    { label: 'وصول قطعی', value: statement.summary.paid_amount, tone: 'border-emerald-200 bg-emerald-50 text-emerald-800' },
    { label: 'مانده بدهی', value: statement.summary.outstanding_amount, tone: 'border-rose-200 bg-rose-50 text-rose-800' },
    { label: 'اعتبار مشتری', value: statement.summary.customer_credit, tone: 'border-amber-200 bg-amber-50 text-amber-900' },
    { label: 'برگشت وجه', value: statement.summary.refunded_amount, tone: 'border-slate-200 bg-white text-slate-800' },
    { label: 'مانده نهایی', value: statement.summary.net_balance, tone: 'border-indigo-200 bg-indigo-50 text-indigo-800' },
  ] : [], [statement]);

  return (
    <section className="customer-statement-print rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 space-y-4" aria-label="صورت‌حساب یکپارچه مشتری">
      <style>{'@media print { body * { visibility: hidden !important; } .customer-statement-print, .customer-statement-print * { visibility: visible !important; } .customer-statement-print { position: absolute !important; inset: 0 auto auto 0 !important; width: 100% !important; border: 0 !important; box-shadow: none !important; } .customer-statement-print .print\:hidden { display: none !important; } }'}</style>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h5 className="text-sm font-black text-slate-900">صورت‌حساب یکپارچه مشتری</h5>
          <p className="mt-1 text-[10px] text-slate-500">گردش بدهکار و بستانکار بر اساس اسناد ثبت‌شده · فقط خواندنی</p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <button type="button" onClick={() => window.print()} className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-700">چاپ / PDF</button>
          <button type="button" disabled={!statement || exporting || loading} onClick={() => void exportAll()} className="rounded-lg bg-slate-900 px-3 py-2 text-[10px] font-bold text-white disabled:opacity-50">
            {exporting ? 'در حال آماده‌سازی…' : 'خروجی Excel (CSV)'}
          </button>
          <button type="button" disabled={loading} onClick={() => void load()} className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-700 disabled:opacity-50">به‌روزرسانی</button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {summaryCards.map((card) => (
          <div key={card.label} className={`rounded-xl border p-2.5 ${card.tone}`}>
            <span className="block text-[10px] font-bold opacity-70">{card.label}</span>
            <strong className="mt-1 block text-xs sm:text-sm font-black">{amount(card.value, displayUnit)}</strong>
          </div>
        ))}
      </div>

      {statement && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="rounded-lg bg-slate-50 p-2 text-center"><span className="block text-[9px] text-slate-500">مانده ابتدای بازه</span><strong className="text-[11px]">{amount(statement.opening_balance, displayUnit)}</strong></div>
          <div className="rounded-lg bg-rose-50 p-2 text-center"><span className="block text-[9px] text-rose-700">جمع بدهکار</span><strong className="text-[11px] text-rose-800">{amount(statement.debit_total, displayUnit)}</strong></div>
          <div className="rounded-lg bg-emerald-50 p-2 text-center"><span className="block text-[9px] text-emerald-700">جمع بستانکار</span><strong className="text-[11px] text-emerald-800">{amount(statement.credit_total, displayUnit)}</strong></div>
          <div className="rounded-lg bg-slate-900 p-2 text-center text-white"><span className="block text-[9px] text-slate-300">مانده پایان بازه</span><strong className="text-[11px]">{amount(statement.closing_balance, displayUnit)}</strong></div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 print:hidden">
        <label className="space-y-1 text-[10px] font-bold text-slate-600">از تاریخ (YYYY-MM-DD؛ مرز روز تهران)
          <input type="date" value={draft.from ?? ''} onChange={(event) => setDraft((prev) => ({ ...prev, from: event.target.value }))} className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs" />
        </label>
        <label className="space-y-1 text-[10px] font-bold text-slate-600">تا تاریخ
          <input type="date" value={draft.to ?? ''} onChange={(event) => setDraft((prev) => ({ ...prev, to: event.target.value }))} className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs" />
        </label>
        <label className="space-y-1 text-[10px] font-bold text-slate-600">نوع رویداد
          <select value={draft.event_type ?? ''} onChange={(event) => setDraft((prev) => ({ ...prev, event_type: event.target.value as CustomerStatementEventType | '' }))} className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs">
            <option value="">همه رویدادها</option>
            {Object.entries(EVENT_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-[10px] font-bold text-slate-600">وضعیت
          <select value={draft.status ?? ''} onChange={(event) => setDraft((prev) => ({ ...prev, status: event.target.value }))} className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs">
            <option value="">همه وضعیت‌ها</option>
            {Object.entries(STATUS_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-[10px] font-bold text-slate-600 sm:col-span-2">شماره سند / شرح
          <input value={draft.document ?? ''} onChange={(event) => setDraft((prev) => ({ ...prev, document: event.target.value }))} maxLength={100} placeholder="شماره فاکتور، رسید یا شرح" className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs" />
        </label>
        <div className="flex items-end gap-2 sm:col-span-2">
          <button type="button" onClick={applyFilters} className="flex-1 rounded-lg bg-orange-600 px-3 py-2 text-[10px] font-black text-white">اعمال فیلتر</button>
          <button type="button" onClick={clearFilters} className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-600">پاک‌کردن</button>
        </div>
      </div>

      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-2 text-[11px] font-bold text-rose-700">{error}</p>}
      {loading ? (
        <p className="py-6 text-center text-xs text-slate-500" role="status">در حال دریافت گردش حساب…</p>
      ) : !statement || statement.events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">برای این بازه رویداد مالی ثبت‌شده‌ای وجود ندارد.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-right text-[10px]">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="p-2">تاریخ</th><th className="p-2">شرح</th><th className="p-2">سند</th><th className="p-2">بدهکار</th><th className="p-2">بستانکار</th><th className="p-2">مانده</th><th className="p-2">روش</th><th className="p-2">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {statement.events.map((event) => (
                <tr key={`${event.type}-${event.document_id}-${event.occurred_at}`} className="border-t border-slate-100">
                  <td className="whitespace-nowrap p-2 text-slate-500">{formatOrderDateTime(event.occurred_at) || event.occurred_at}</td>
                  <td className="p-2 font-bold text-slate-800">{event.description}</td>
                  <td className="p-2">
                    {event.order_id && onOpenOrder ? (
                      <button type="button" onClick={() => onOpenOrder(event.order_id as number)} className="font-mono text-orange-700 underline underline-offset-2">{event.reference ?? event.document_id}</button>
                    ) : <span className="font-mono text-slate-600">{event.reference ?? event.document_id}</span>}
                  </td>
                  <td className="whitespace-nowrap p-2 font-bold text-rose-700">{event.debit > 0 ? amount(event.debit, displayUnit) : '—'}</td>
                  <td className="whitespace-nowrap p-2 font-bold text-emerald-700">{event.credit > 0 ? amount(event.credit, displayUnit) : '—'}</td>
                  <td className="whitespace-nowrap p-2 font-black text-slate-900">{amount(event.balance_after, displayUnit)}</td>
                  <td className="p-2 text-slate-600">{event.tender ? (TENDER_LABELS[event.tender] ?? event.tender) : '—'}</td>
                  <td className="p-2 text-slate-600">{STATUS_LABELS[event.status] ?? event.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 print:hidden">
        <span>{meta.total.toLocaleString('fa-IR')} رویداد · صفحه {meta.page.toLocaleString('fa-IR')} از {meta.last_page.toLocaleString('fa-IR')}</span>
        <div className="flex gap-2">
          <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-lg border border-slate-200 px-3 py-1.5 font-bold disabled:opacity-40">قبلی</button>
          <button type="button" disabled={page >= meta.last_page || loading} onClick={() => setPage((current) => Math.min(meta.last_page, current + 1))} className="rounded-lg border border-slate-200 px-3 py-1.5 font-bold disabled:opacity-40">بعدی</button>
        </div>
      </div>

      {statement?.legacy_unreconciled?.totals.count > 0 && (
        <aside className="rounded-xl border border-amber-200 bg-amber-50 p-3 space-y-1">
          <h6 className="text-[11px] font-black text-amber-900">سوابق قدیمی نیازمند تطبیق (خارج از مانده قطعی)</h6>
          <p className="text-[10px] text-amber-800">{statement.legacy_unreconciled.totals.count.toLocaleString('fa-IR')} فاکتور · {amount(statement.legacy_unreconciled.totals.amount, displayUnit)}</p>
          <ul className="space-y-1">
            {statement.legacy_unreconciled.items.map((item) => (
              <li key={item.order_id} className="flex flex-wrap justify-between gap-2 text-[10px] text-amber-900">
                <span>{item.order_number} · {item.payment_method}</span>
                <strong>{amount(item.total_amount, displayUnit)}</strong>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </section>
  );
}
