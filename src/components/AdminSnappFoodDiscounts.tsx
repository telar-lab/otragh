import React, { useCallback, useEffect, useState } from 'react';
import { Gift, RefreshCw, Search, Send, Smartphone } from 'lucide-react';
import { fetchAdminSnappFoodDiscounts } from '../api/snappfoodDiscounts';
import { sendAdminSnappFoodDiscountSms } from '../api/adminOrders';
import type { SnappFoodDiscount } from '../types';
import { formatOrderDateTime } from '../utils';

interface AdminSnappFoodDiscountsProps {
  isApiConnected: boolean;
}

function statusLabel(status: SnappFoodDiscount['status']): string {
  if (status === 'used') return 'استفاده شده';
  if (status === 'expired') return 'منقضی / جایگزین شده';
  return 'فعال';
}

function smsStatusLabel(status?: string | null): string {
  if (!status) return 'پیامک ارسال نشده';
  if (status === 'sent') return 'پیامک ارسال شد';
  if (status === 'delivered') return 'پیامک تحویل شد';
  if (status === 'pending') return 'در انتظار ارسال';
  if (status === 'failed') return 'خطای ارسال پیامک';
  return status;
}

export const AdminSnappFoodDiscounts: React.FC<AdminSnappFoodDiscountsProps> = ({ isApiConnected }) => {
  const [discounts, setDiscounts] = useState<SnappFoodDiscount[]>([]);
  const [status, setStatus] = useState<'all' | 'active' | 'used' | 'expired'>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sendingId, setSendingId] = useState<number | null>(null);
  const [rowMessages, setRowMessages] = useState<Record<number, { type: 'success' | 'error'; text: string }>>({});
  const [copiedCode, setCopiedCode] = useState('');

  const load = useCallback(async () => {
    if (!isApiConnected) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminSnappFoodDiscounts({
        status,
        search: search.trim() || undefined,
        per_page: 100,
      });
      setDiscounts(res.discounts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'دریافت لیست کدهای تخفیف اسنپ‌فود ناموفق بود.');
    } finally {
      setLoading(false);
    }
  }, [isApiConnected, status, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  const handleSendSms = async (discount: SnappFoodDiscount) => {
    if (!discount.sourceOrderId) return;
    setSendingId(discount.id);
    setRowMessages((prev) => ({ ...prev, [discount.id]: { type: 'success', text: '' } }));
    try {
      await sendAdminSnappFoodDiscountSms(discount.sourceOrderId);
      setRowMessages((prev) => ({ ...prev, [discount.id]: { type: 'success', text: 'پیامک کد تخفیف با موفقیت ارسال شد.' } }));
      await load();
    } catch (err) {
      setRowMessages((prev) => ({
        ...prev,
        [discount.id]: {
          type: 'error',
          text: err instanceof Error ? err.message : 'ارسال پیامک کد تخفیف ناموفق بود.',
        },
      }));
    } finally {
      setSendingId(null);
    }
  };

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode((prev) => (prev === code ? '' : prev)), 2000);
    } catch {
      // ignore clipboard failures
    }
  };

  if (!isApiConnected) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/60 p-6 text-xs text-slate-500">
        این بخش پس از اتصال به سرور فعال می‌شود.
      </div>
    );
  }

  return (
    <div className="space-y-4 no-print" style={{ direction: 'rtl' }}>
      <div className="bg-white rounded-2xl border border-slate-200/60 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
              <Gift className="w-4 h-4 text-orange-600" />
              کدهای تخفیف اسنپ‌فود (خرید بعدی)
            </h3>
            <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
              هنگام ثبت سفارش در صندوق، گزینه «سفارش از اسنپ‌فود» را فعال کنید. برای مشتری یک کد تخفیف ۱۵٪ اختصاصی
              با اعتبار ۷ روز صادر می‌شود که فقط روی سفارش بعدی همان مشتری (سایت، تلفنی یا حضوری) قابل استفاده است.
            </p>
          </div>
          <button
            type="button"
            onClick={() => { void load(); }}
            disabled={loading}
            className="shrink-0 h-9 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border-none disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            به‌روزرسانی
          </button>
        </div>

        <div className="mt-4 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجو کد تخفیف، نام یا شماره مشتری..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pr-9 pl-3 text-xs outline-none focus:border-orange-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
          </div>
          <div className="flex bg-slate-100 p-1 rounded-xl gap-1 overflow-x-auto">
            {([
              { key: 'all', label: 'همه' },
              { key: 'active', label: 'فعال' },
              { key: 'used', label: 'استفاده‌شده' },
              { key: 'expired', label: 'منقضی' },
            ] as const).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatus(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap border-none cursor-pointer ${
                  status === tab.key ? 'bg-white text-orange-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="mt-3 bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold rounded-xl px-3 py-2">
            {error}
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 border-b border-slate-100 text-slate-500">
              <tr>
                <th className="p-4 font-extrabold">کد تخفیف</th>
                <th className="p-4 font-extrabold">مشتری</th>
                <th className="p-4 font-extrabold">فاکتور اسنپ‌فود</th>
                <th className="p-4 font-extrabold">تخفیف</th>
                <th className="p-4 font-extrabold">اعتبار تا</th>
                <th className="p-4 font-extrabold">وضعیت</th>
                <th className="p-4 font-extrabold">پیامک</th>
                <th className="p-4 font-extrabold text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {discounts.map((discount) => {
                const rowMessage = rowMessages[discount.id];
                const canSendSms = discount.status === 'active' && Boolean(discount.sourceOrderId);
                return (
                  <tr key={discount.id} className="hover:bg-slate-50/60 align-top">
                    <td className="p-4">
                      <button
                        type="button"
                        onClick={() => { void handleCopy(discount.code); }}
                        className="font-mono font-black text-orange-700 bg-orange-50 border border-orange-200 rounded-lg px-2 py-1 cursor-pointer"
                        title="کپی کد تخفیف"
                      >
                        {discount.code}
                      </button>
                      {copiedCode === discount.code && (
                        <div className="text-[9px] text-emerald-600 font-bold mt-1">کپی شد</div>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-slate-900">{discount.customerName || '—'}</div>
                      <div dir="ltr" className="text-[10px] text-slate-500 font-mono text-right mt-0.5">{discount.customerPhone || ''}</div>
                    </td>
                    <td className="p-4 font-mono text-slate-600">{discount.orderNumber || '—'}</td>
                    <td className="p-4 font-bold text-emerald-700">{discount.value.toLocaleString('fa-IR')}٪</td>
                    <td className="p-4 text-[11px] text-slate-500 font-mono">
                      {discount.endsAt ? formatOrderDateTime(discount.endsAt) : '—'}
                    </td>
                    <td className="p-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-black border ${
                          discount.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : discount.status === 'used'
                              ? 'bg-sky-50 text-sky-700 border-sky-200'
                              : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {statusLabel(discount.status)}
                      </span>
                      {discount.usedAt && (
                        <div className="text-[9px] text-slate-400 mt-1">{formatOrderDateTime(discount.usedAt)}</div>
                      )}
                    </td>
                    <td className="p-4 text-[10px]">
                      <span className="inline-flex items-center gap-1 text-slate-600">
                        <Smartphone className="w-3 h-3" />
                        {smsStatusLabel(discount.smsStatus)}
                      </span>
                      {discount.smsSentAt && (
                        <div className="text-[9px] text-slate-400 mt-1">{formatOrderDateTime(discount.smsSentAt)}</div>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      <button
                        type="button"
                        onClick={() => { void handleSendSms(discount); }}
                        disabled={!canSendSms || sendingId === discount.id}
                        className="px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 border-none cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed"
                      >
                        <Send className="w-3 h-3" />
                        {sendingId === discount.id ? 'در حال ارسال...' : 'ارسال پیامک کد تخفیف'}
                      </button>
                      {rowMessage?.text && (
                        <div className={`text-[10px] font-bold mt-1.5 ${rowMessage.type === 'error' ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {rowMessage.text}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!loading && discounts.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400 text-xs">
                    هنوز کد تخفیف اسنپ‌فودی صادر نشده است.
                  </td>
                </tr>
              )}
              {loading && discounts.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400 text-xs">در حال دریافت...</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
