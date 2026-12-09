/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  Link2,
  RefreshCw,
  Send,
  Share2,
  ShieldOff,
  X,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { Order, StoreSettings } from '../types';
import {
  createAdminOrderPaymentLink,
  disableAdminPaymentLink,
  fetchAdminOrderPaymentLinks,
  resendAdminPaymentLink,
  type AdminOrderPaymentLinksResponse,
  type AdminPaymentLink,
  type PaymentAttemptRecord,
} from '../api/payments';
import { ApiError } from '../api/client';
import { formatNumericIdentifier, formatPersianOrderDateTime } from '../utils';
import { formatMoney, resolveDisplayMoneyUnit } from '../utils/currency';
import { PaymentLinkStatusBadge, PaymentStatusBadge } from './PaymentStatusBadge';
import { AdminCardToCardReviewPanel } from './AdminCardToCardReviewPanel';

interface AdminPaymentLinkModalProps {
  order: Order | null;
  settings: StoreSettings;
  apiOnline: boolean;
  onClose: () => void;
  onNotify?: (message: string, type: 'success' | 'error') => void;
  onOrderPaymentSynced?: (orderId: string, paymentStatus: string, paidAmount?: number) => void;
}

const EXPIRY_PRESETS = [
  { label: '۱ ساعت', hours: 1 },
  { label: '۶ ساعت', hours: 6 },
  { label: '۲۴ ساعت (پیشنهادی)', hours: 24 },
  { label: '۴۸ ساعت', hours: 48 },
  { label: '۷ روز', hours: 168 },
] as const;

export const AdminPaymentLinkModal: React.FC<AdminPaymentLinkModalProps> = ({
  order,
  settings,
  apiOnline,
  onClose,
  onNotify,
  onOrderPaymentSynced,
}) => {
  const displayUnit = resolveDisplayMoneyUnit(settings);

  const [data, setData] = useState<AdminOrderPaymentLinksResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [expiresInHours, setExpiresInHours] = useState<number>(24);
  const [note, setNote] = useState<string>('');
  const [sendSmsOnCreate, setSendSmsOnCreate] = useState<boolean>(false);
  const [creating, setCreating] = useState<boolean>(false);

  const [latestCreatedLink, setLatestCreatedLink] = useState<AdminPaymentLink | null>(null);
  const [copiedLinkId, setCopiedLinkId] = useState<number | null>(null);
  const [busyLinkId, setBusyLinkId] = useState<number | null>(null);
  const [confirmDisableLinkId, setConfirmDisableLinkId] = useState<number | null>(null);
  const [expandedAttemptsLinkId, setExpandedAttemptsLinkId] = useState<number | null>(null);

  const loadLinks = useCallback(async () => {
    if (!order || !apiOnline) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminOrderPaymentLinks(order.id);
      setData(res);
      onOrderPaymentSynced?.(order.id, res.payment_status, res.paid_amount);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'دریافت اطلاعات لینک‌های پرداخت ناموفق بود.');
    } finally {
      setLoading(false);
    }
  }, [order, apiOnline, onOrderPaymentSynced]);

  useEffect(() => {
    if (!order) {
      setData(null);
      setLatestCreatedLink(null);
      setError(null);
      setNote('');
      setExpandedAttemptsLinkId(null);
      return;
    }
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    void loadLinks();
    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [order?.id]);

  if (!order) return null;

  if (order.isSnappfood) {
    return (
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-[60] no-print" style={{ direction: 'rtl' }}>
        <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 space-y-4">
          <h4 className="font-extrabold text-base text-slate-900">پرداخت فاکتور اسنپ‌فود</h4>
          <p className="text-sm leading-7 text-slate-600">پرداخت این فاکتور در سامانه اسنپ‌فود انجام می‌شود. ایجاد، ارسال یا مدیریت لینک پرداخت اتراق برای این فاکتور امکان‌پذیر نیست.</p>
          <button type="button" onClick={onClose} className="w-full bg-slate-900 hover:bg-slate-800 text-white rounded-xl px-4 py-2.5 text-sm font-bold">بستن</button>
        </div>
      </div>
    );
  }

  const invoiceTotal = data?.invoice_total ?? order.totalAmount;
  const paidAmount = data?.paid_amount ?? (order.paymentStatus === 'paid' ? order.totalAmount : (order.paidAmount ?? 0));
  const remainingAmount = data?.remaining_amount ?? Math.max(0, invoiceTotal - paidAmount);
  const effectivePaymentStatus = data?.payment_status ?? (order.paymentStatus || 'unpaid');
  const canCreateLink = !order.isSnappfood && apiOnline && (data ? data.can_create_link : (
    order.status !== 'cancelled' && order.status !== 'voided' && remainingAmount > 0 && effectivePaymentStatus !== 'paid'
  ));

  const copyUrl = async (link: AdminPaymentLink) => {
    if (!link.url) {
      onNotify?.('متن کامل لینک در این محیط قابل بازیابی نیست.', 'error');
      return;
    }
    try {
      await navigator.clipboard.writeText(link.url);
      setCopiedLinkId(link.id);
      onNotify?.('لینک پرداخت در کلیپ‌بورد کپی شد.', 'success');
      setTimeout(() => setCopiedLinkId(null), 2000);
    } catch {
      onNotify?.('کپی لینک توسط مرورگر مسدود شد.', 'error');
    }
  };

  const shareUrl = async (link: AdminPaymentLink) => {
    if (!link.url) return;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `پرداخت فاکتور ${formatNumericIdentifier(order.orderNumber)} — ${settings.name}`,
          text: `مبلغ قابل پرداخت: ${formatMoney(link.payable_amount, displayUnit)}`,
          url: link.url,
        });
        return;
      } catch {
        // Fallback to copy if share cancelled
      }
    }
    await copyUrl(link);
  };

  const handleCreateLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreateLink || creating) return;
    setCreating(true);
    setError(null);
    try {
      const result = await createAdminOrderPaymentLink(order.id, {
        expires_in_hours: expiresInHours,
        note: note.trim() || undefined,
        send_sms: sendSmsOnCreate,
      });
      setLatestCreatedLink(result.link);
      setNote('');
      if (sendSmsOnCreate && result.sms_dispatched !== true) {
        onNotify?.(
          result.sms_message || 'لینک ساخته شد، اما ارسال پیامک انجام نشد. لینک را کپی و جداگانه ارسال کنید.',
          'error',
        );
      } else {
        onNotify?.(
          sendSmsOnCreate
            ? 'لینک پرداخت ساخته و پیامک آن ارسال شد.'
            : 'لینک پرداخت آنلاین با موفقیت ایجاد شد.',
          'success',
        );
      }
      await loadLinks();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'ایجاد لینک پرداخت ناموفق بود.';
      setError(msg);
      onNotify?.(msg, 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleResendLink = async (link: AdminPaymentLink) => {
    if (busyLinkId) return;
    setBusyLinkId(link.id);
    try {
      const res = await resendAdminPaymentLink(link.id);
      onNotify?.(res.message || 'پیامک لینک پرداخت مجدداً ارسال شد.', 'success');
      await loadLinks();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'ارسال مجدد لینک ناموفق بود.';
      onNotify?.(msg, 'error');
    } finally {
      setBusyLinkId(null);
    }
  };

  const handleDisableLink = async (link: AdminPaymentLink) => {
    if (busyLinkId) return;
    setConfirmDisableLinkId(null);
    setBusyLinkId(link.id);
    try {
      await disableAdminPaymentLink(link.id, 'غیرفعالسازی توسط مدیر از پنل');
      onNotify?.('لینک پرداخت غیرفعال شد.', 'success');
      await loadLinks();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'غیرفعالسازی لینک ناموفق بود.';
      onNotify?.(msg, 'error');
    } finally {
      setBusyLinkId(null);
    }
  };

  const renderAttemptStatusLabel = (status: PaymentAttemptRecord['status']) => {
    switch (status) {
      case 'paid':
      case 'verified':
        return 'موفق';
      case 'pending':
        return 'در انتظار تایید';
      case 'processing':
      case 'redirected':
        return 'در حال پردازش';
      case 'failed':
        return 'ناموفق';
      case 'cancelled':
        return 'لغو در درگاه';
      case 'expired':
        return 'منقضی';
      case 'unknown':
        return 'نامشخص';
      default:
        return 'شروع شده';
    }
  };

  const linksList = data?.links ?? [];
  const activeOrLatest = latestCreatedLink ?? linksList[0] ?? null;

  return (
    <div
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-[60] no-print animate-fade-in"
      style={{ direction: 'rtl' }}
    >
      <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header: matches AdminDashboard editingOrder header */}
        <div className="bg-slate-950 text-white px-5 py-4 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-2.5">
            <Link2 className="w-5 h-5 text-orange-500" />
            <div className="text-right">
              <h4 className="font-extrabold text-sm text-white">
                مدیریت و ایجاد لینک پرداخت فاکتور {formatNumericIdentifier(order.orderNumber)}
              </h4>
              <p className="text-slate-400 text-[10px] mt-0.5">
                مشتری: {order.customerName} | تلفن: <span dir="ltr" className="font-mono">{order.customerPhone}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadLinks()}
              disabled={loading || !apiOnline}
              className="text-slate-300 hover:text-white p-1.5 hover:bg-white/10 rounded-lg cursor-pointer transition-colors disabled:opacity-40"
              title="به‌روزرسانی وضعیت"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1.5 hover:bg-white/10 rounded-lg cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {!apiOnline && (
            <div role="alert" className="bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold rounded-xl px-4 py-3">
              ارتباط با سرور برقرار نیست. برای ساخت و مدیریت لینک پرداخت اتصال به سرور الزامی است.
            </div>
          )}

          {error && (
            <div role="alert" className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold rounded-xl px-4 py-3">
              {error}
            </div>
          )}

          {/* Read-only Invoice Summary (Operator cannot tamper payable amount) */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-right">
            <div>
              <span className="text-[10px] font-bold text-slate-400 block">مبلغ کل فاکتور</span>
              <span className="text-xs sm:text-sm font-black text-slate-900 font-mono">
                {formatMoney(invoiceTotal, displayUnit)}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 block">مبلغ پرداخت‌شده</span>
              <span className="text-xs sm:text-sm font-black text-emerald-700 font-mono">
                {formatMoney(paidAmount, displayUnit)}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 block">مانده قابل پرداخت</span>
              <span className="text-xs sm:text-sm font-black text-brand-primary font-mono">
                {formatMoney(remainingAmount, displayUnit)}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 block mb-1">وضعیت پرداخت</span>
              <PaymentStatusBadge status={effectivePaymentStatus} />
            </div>
          </div>

          <AdminCardToCardReviewPanel
            submissions={data?.card_to_card_submissions ?? []}
            displayUnit={displayUnit}
            onRefresh={loadLinks}
            onNotify={onNotify}
          />

          {/* Newly created / highlighted active link */}
          {activeOrLatest && activeOrLatest.status === 'active' && (
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-emerald-900">لینک پرداخت فعال فاکتور</span>
                  <PaymentLinkStatusBadge status={activeOrLatest.status} />
                </div>
                <span className="text-[11px] font-mono text-emerald-800 font-bold">
                  مبلغ: {formatMoney(activeOrLatest.payable_amount, displayUnit)}
                </span>
              </div>

              {activeOrLatest.url && (
                <div className="bg-white border border-emerald-200 rounded-xl p-2.5 flex items-center justify-between gap-2">
                  <span dir="ltr" className="text-xs font-mono text-slate-700 truncate select-all">
                    {activeOrLatest.url}
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyUrl(activeOrLatest)}
                    className="shrink-0 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer border-none transition-all"
                  >
                    {copiedLinkId === activeOrLatest.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedLinkId === activeOrLatest.id ? 'کپی شد' : 'کپی لینک'}</span>
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                <span className="flex items-center gap-1 font-mono">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  انقضا: {formatPersianOrderDateTime(activeOrLatest.expires_at)}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void shareUrl(activeOrLatest)}
                    className="border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    اشتراک‌گذاری
                  </button>
                  <button
                    type="button"
                    disabled={busyLinkId === activeOrLatest.id}
                    onClick={() => void handleResendLink(activeOrLatest)}
                    className="border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    ارسال مجدد پیامک
                  </button>
                  {activeOrLatest.url && (
                    <a
                      href={activeOrLatest.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-2.5 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 no-underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      مشاهده صفحه
                    </a>
                  )}
                  {confirmDisableLinkId === activeOrLatest.id ? (
                    <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-xl px-2 py-1">
                      <span className="text-[10px] font-bold text-rose-800">لینک غیرفعال شود؟</span>
                      <button
                        type="button"
                        disabled={busyLinkId === activeOrLatest.id}
                        onClick={() => void handleDisableLink(activeOrLatest)}
                        className="bg-rose-600 hover:bg-rose-700 text-white px-2 py-1 rounded-lg text-[10px] font-black cursor-pointer border-none disabled:opacity-50"
                      >
                        تأیید
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDisableLinkId(null)}
                        className="bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer"
                      >
                        انصراف
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={busyLinkId === activeOrLatest.id}
                      onClick={() => setConfirmDisableLinkId(activeOrLatest.id)}
                      className="border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <ShieldOff className="w-3.5 h-3.5" />
                      غیرفعالسازی
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Create New Payment Link Form */}
          <form onSubmit={(e) => void handleCreateLink(e)} className="border border-slate-200 rounded-2xl p-4 space-y-3 bg-white">
            <div className="flex items-center justify-between">
              <h5 className="font-extrabold text-xs text-slate-800 flex items-center gap-1.5">
                <Link2 className="w-4 h-4 text-brand-primary" />
                ایجاد لینک پرداخت جدید (زیبال)
              </h5>
              <span className="text-[10px] text-slate-400 font-bold">مبلغ از فاکتور قفل شده است</span>
            </div>

            {!canCreateLink && (
              <div className="bg-slate-50 border border-slate-200 text-slate-600 text-xs font-bold rounded-xl px-3 py-2.5">
                {data?.cannot_create_reason ||
                  (effectivePaymentStatus === 'paid'
                    ? 'این فاکتور قبلاً پرداخت شده است.'
                    : order.status === 'cancelled' || order.status === 'voided'
                      ? 'برای سفارش لغو یا باطل شده امکان صدور لینک وجود ندارد.'
                      : 'امکان صدور لینک برای این سفارش وجود ندارد.')}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">مدت اعتبار لینک:</label>
                <select
                  value={expiresInHours}
                  onChange={(e) => setExpiresInHours(Number(e.target.value))}
                  disabled={!canCreateLink || creating}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs font-bold outline-none focus:border-sky-500 disabled:opacity-50"
                >
                  {EXPIRY_PRESETS.map((preset) => (
                    <option key={preset.hours} value={preset.hours}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">مبلغ قابل پرداخت در درگاه:</label>
                <input
                  type="text"
                  readOnly
                  value={formatMoney(remainingAmount, displayUnit)}
                  className="w-full bg-slate-100 border border-slate-200 rounded-xl py-2 px-3 text-xs font-mono font-black text-slate-700 outline-none cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">توضیحات برای مشتری (اختیاری):</label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                disabled={!canCreateLink || creating}
                maxLength={250}
                placeholder="مثال: پرداخت سفارش تلفنی مرغ بریان"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-sky-500 resize-none disabled:opacity-50"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none text-xs">
                <input
                  type="checkbox"
                  checked={sendSmsOnCreate}
                  onChange={(e) => setSendSmsOnCreate(e.target.checked)}
                  disabled={!canCreateLink || creating}
                  className="w-4 h-4 rounded text-brand-primary cursor-pointer"
                />
                <span className="text-[11px] font-bold text-slate-700">ارسال خودکار لینک از طریق پیامک به مشتری</span>
              </label>

              <button
                type="submit"
                disabled={!canCreateLink || creating}
                className="bg-brand-primary hover:bg-brand-primary-hover disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white py-2.5 px-5 rounded-xl font-black text-xs transition-all cursor-pointer border-none flex items-center gap-1.5"
              >
                <Link2 className="w-4 h-4" />
                <span>{creating ? 'در حال ایجاد لینک...' : 'ایجاد لینک پرداخت'}</span>
              </button>
            </div>
          </form>

          {/* Payment Links & Attempts Management Table */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h5 className="font-extrabold text-xs text-slate-800">
                تاریخچه لینک‌های پرداخت این فاکتور ({linksList.length.toLocaleString('fa-IR')})
              </h5>
            </div>

            {linksList.length === 0 ? (
              <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-6 text-center text-xs text-slate-400 font-bold">
                {loading ? 'در حال بارگذاری لینک‌ها...' : 'هنوز لینک پرداختی برای این فاکتور ایجاد نشده است.'}
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                <table className="w-full text-right border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-[10px] font-extrabold">
                      <th className="p-3">مبلغ</th>
                      <th className="p-3">تاریخ ایجاد / انقضا</th>
                      <th className="p-3">وضعیت لینک</th>
                      <th className="p-3">وضعیت پرداخت</th>
                      <th className="p-3 text-center">تلاش‌ها</th>
                      <th className="p-3 text-center">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {linksList.map((link) => {
                      const isExpanded = expandedAttemptsLinkId === link.id;
                      const isDisabledAction = busyLinkId === link.id;
                      return (
                        <React.Fragment key={link.id}>
                          <tr className="hover:bg-slate-50/70 transition-colors">
                            <td className="p-3 font-black font-mono text-slate-900 whitespace-nowrap">
                              {formatMoney(link.payable_amount, displayUnit)}
                            </td>
                            <td className="p-3 font-mono text-[10px] text-slate-500">
                              <div>ایجاد: {formatPersianOrderDateTime(link.created_at)}</div>
                              <div>انقضا: {formatPersianOrderDateTime(link.expires_at)}</div>
                            </td>
                            <td className="p-3">
                              <PaymentLinkStatusBadge status={link.status} />
                            </td>
                            <td className="p-3">
                              <PaymentStatusBadge status={link.payment_status} />
                            </td>
                            <td className="p-3 text-center">
                              <button
                                type="button"
                                onClick={() => setExpandedAttemptsLinkId(isExpanded ? null : link.id)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer border-none"
                              >
                                <span>{link.attempts_count.toLocaleString('fa-IR')} تلاش</span>
                                {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                              </button>
                              {link.last_attempt && (
                                <div className="text-[9px] text-slate-400 mt-0.5 font-mono">
                                  آخرین: {renderAttemptStatusLabel(link.last_attempt.status)}
                                </div>
                              )}
                            </td>
                            <td className="p-3">
                              <div className="flex items-center justify-center gap-1 whitespace-nowrap">
                                {link.url && (
                                  <button
                                    type="button"
                                    onClick={() => void copyUrl(link)}
                                    className="text-[11px] text-slate-600 hover:text-slate-900 hover:bg-slate-100 px-2 py-1 rounded-lg font-bold cursor-pointer border-none bg-transparent flex items-center gap-1"
                                    title="کپی لینک"
                                  >
                                    <Copy className="w-3 h-3" />
                                    <span>کپی</span>
                                  </button>
                                )}
                                {link.url && (
                                  <a
                                    href={link.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[11px] text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 px-2 py-1 rounded-lg font-bold flex items-center gap-1 no-underline"
                                    title="مشاهده صفحه پرداخت"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                    <span>مشاهده</span>
                                  </a>
                                )}
                                {link.status === 'active' && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={isDisabledAction}
                                      onClick={() => void handleResendLink(link)}
                                      className="text-[11px] text-sky-600 hover:text-sky-800 hover:bg-sky-50 px-2 py-1 rounded-lg font-bold cursor-pointer border-none bg-transparent disabled:opacity-40 flex items-center gap-1"
                                    >
                                      <Send className="w-3 h-3" />
                                      <span>ارسال</span>
                                    </button>
                                    {confirmDisableLinkId === link.id ? (
                                      <span className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-1.5 py-0.5">
                                        <button
                                          type="button"
                                          disabled={isDisabledAction}
                                          onClick={() => void handleDisableLink(link)}
                                          className="text-[10px] bg-rose-600 hover:bg-rose-700 text-white px-2 py-0.5 rounded font-black cursor-pointer border-none disabled:opacity-40"
                                        >
                                          تأیید غیرفعال
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDisableLinkId(null)}
                                          className="text-[10px] bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 px-1.5 py-0.5 rounded font-bold cursor-pointer"
                                        >
                                          لغو
                                        </button>
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        disabled={isDisabledAction}
                                        onClick={() => setConfirmDisableLinkId(link.id)}
                                        className="text-[11px] text-red-600 hover:text-red-800 hover:bg-red-50 px-2 py-1 rounded-lg font-bold cursor-pointer border-none bg-transparent disabled:opacity-40 flex items-center gap-1"
                                      >
                                        <ShieldOff className="w-3 h-3" />
                                        <span>غیرفعال</span>
                                      </button>
                                    )}
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                          {isExpanded && (
                            <tr>
                              <td colSpan={6} className="bg-slate-50/90 p-3">
                                {link.attempts.length === 0 ? (
                                  <p className="text-[11px] text-slate-400 font-bold text-center py-2">
                                    هنوز هیچ تلاشی برای پرداخت این لینک ثبت نشده است.
                                  </p>
                                ) : (
                                  <div className="space-y-1.5">
                                    <div className="text-[10px] font-extrabold text-slate-600">تاریخچه تلاش‌های درگاه زیبال:</div>
                                    {link.attempts.map((attempt) => (
                                      <div
                                        key={attempt.id}
                                        className="bg-white border border-slate-200 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                                      >
                                        <div className="flex items-center gap-2">
                                          <PaymentStatusBadge status={attempt.status === 'verified' ? 'paid' : attempt.status} />
                                          <span className="font-bold text-slate-800">{renderAttemptStatusLabel(attempt.status)}</span>
                                          {attempt.message && <span className="text-slate-500">— {attempt.message}</span>}
                                        </div>
                                        <div className="flex items-center gap-3 font-mono text-[10px] text-slate-500">
                                          {attempt.track_id && <span>trackId: {attempt.track_id}</span>}
                                          {attempt.ref_number && <span className="text-emerald-700 font-bold">ref: {attempt.ref_number}</span>}
                                          <span>{formatPersianOrderDateTime(attempt.created_at)}</span>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-150 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 py-2.5 px-6 rounded-xl font-bold transition-all text-xs cursor-pointer"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};
