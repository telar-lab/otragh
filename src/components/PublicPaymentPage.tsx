/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle,
  Clock,
  CreditCard,
  Loader2,
  Phone,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { StoreSettings } from '../types';
import { formatSalesQty } from '../types';
import {
  fetchPublicPaymentLink,
  fetchPublicPaymentLinkStatus,
  resolvePublicPaymentUiState,
  startPublicPaymentLinkPayment,
  submitPublicCardToCardPayment,
  type PublicPaymentLinkView,
} from '../api/payments';
import { ApiError } from '../api/client';
import { PAYMENT_LINKS_ENABLED } from '../config/features';
import type { PaymentCallbackParams } from '../router';
import { formatNumericIdentifier, formatPersianOrderDateTime } from '../utils';
import { formatMoney, formatMoneyValue, resolveDisplayMoneyUnit } from '../utils/currency';
import { PaymentLinkStatusBadge, PaymentStatusBadge } from './PaymentStatusBadge';
import logoImage from '../assets/images/otragh.jpg';

interface PublicPaymentPageProps {
  token: string;
  settings: StoreSettings;
  callbackParams: PaymentCallbackParams | null;
  onNavigateHome: () => void;
}

export const PublicPaymentPage: React.FC<PublicPaymentPageProps> = ({
  token,
  settings,
  callbackParams,
  onNavigateHome,
}) => {
  const displayUnit = resolveDisplayMoneyUnit(settings);
  const [view, setView] = useState<PublicPaymentLinkView | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [startingPayment, setStartingPayment] = useState<boolean>(false);
  const [checkingStatus, setCheckingStatus] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'zibal' | 'card_to_card'>('zibal');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [transferReference, setTransferReference] = useState('');
  const [submittingCardToCard, setSubmittingCardToCard] = useState(false);
  const [cardToCardNotice, setCardToCardNotice] = useState<string | null>(null);

  const loadLink = useCallback(async () => {
    if (!PAYMENT_LINKS_ENABLED) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchPublicPaymentLink(token);
      setView(data);
      setSelectedPaymentMethod(data.payment_method === 'card_to_card' ? 'card_to_card' : 'zibal');
      // If returning from gateway callback, always query authoritative backend status endpoint
      if (callbackParams?.trackId || callbackParams?.status || callbackParams?.success) {
        const statusRes = await fetchPublicPaymentLinkStatus(token, callbackParams.trackId);
        setView((prev) =>
          prev
            ? {
                ...prev,
                link_status: statusRes.link_status,
                payment_status: statusRes.payment_status,
                amount_changed: statusRes.amount_changed,
                order_status: statusRes.order_status,
                payable_amount: statusRes.payable_amount,
                paid_amount: statusRes.paid_amount,
                total_amount: statusRes.total_amount,
                expires_at: statusRes.expires_at,
                latest_payment: statusRes.latest_payment,
              }
            : prev,
        );
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setLoadError(err.message);
      } else {
        setLoadError('امکان دریافت اطلاعات فاکتور وجود ندارد. لطفاً دوباره تلاش کنید.');
      }
      setView(null);
    } finally {
      setLoading(false);
    }
  }, [token, callbackParams?.trackId, callbackParams?.status, callbackParams?.success]);

  useEffect(() => {
    if (!PAYMENT_LINKS_ENABLED) {
      setLoading(false);
      return;
    }
    void loadLink();
  }, [loadLink]);

  const handleRefreshStatus = async () => {
    if (checkingStatus) return;
    setCheckingStatus(true);
    setActionError(null);
    try {
      const statusRes = await fetchPublicPaymentLinkStatus(token, callbackParams?.trackId ?? view?.latest_payment?.track_id);
      setView((prev) =>
        prev
          ? {
              ...prev,
              link_status: statusRes.link_status,
              payment_status: statusRes.payment_status,
              amount_changed: statusRes.amount_changed,
              order_status: statusRes.order_status,
              payable_amount: statusRes.payable_amount,
              paid_amount: statusRes.paid_amount,
              total_amount: statusRes.total_amount,
              expires_at: statusRes.expires_at,
              latest_payment: statusRes.latest_payment,
            }
          : prev,
      );
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'بررسی وضعیت پرداخت ناموفق بود.');
    } finally {
      setCheckingStatus(false);
    }
  };

  const handleStartPayment = async () => {
    if (!view || startingPayment) return;
    setStartingPayment(true);
    setActionError(null);
    try {
      const returnUrl = `${window.location.origin}/pay/${encodeURIComponent(token)}`;
      const res = await startPublicPaymentLinkPayment(token, { return_url: returnUrl });
      if (res.next_action?.type === 'redirect' && 'redirect_url' in res.next_action) {
        const redirectUrl = String(res.next_action.redirect_url || '');
        if (redirectUrl) {
          window.location.assign(redirectUrl);
          return;
        }
      }
      if (res.next_action?.type === 'payment_required' && 'message' in res.next_action) {
        setActionError(String(res.next_action.message));
      } else {
        await handleRefreshStatus();
      }
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'اتصال به درگاه پرداخت ناموفق بود.');
      await handleRefreshStatus().catch(() => {});
    } finally {
      setStartingPayment(false);
    }
  };

  const handleSubmitCardToCard = async () => {
    if (!view?.card_to_card.available || !receiptFile || transferReference.trim().length < 6 || submittingCardToCard) {
      return;
    }

    setSubmittingCardToCard(true);
    setActionError(null);
    setCardToCardNotice(null);
    try {
      await submitPublicCardToCardPayment(token, {
        receipt: receiptFile,
        transfer_reference: transferReference.trim(),
      });
      setCardToCardNotice('درخواست کارت‌به‌کارت ثبت شد و تا بررسی اپراتور تسویه‌شده محسوب نمی‌شود.');
      setReceiptFile(null);
      setTransferReference('');
      setSelectedPaymentMethod('zibal');
      await loadLink();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'ثبت درخواست کارت‌به‌کارت ناموفق بود.');
    } finally {
      setSubmittingCardToCard(false);
    }
  };

  const uiState = resolvePublicPaymentUiState(view);
  const canPayNow =
    view !== null &&
    (uiState === 'valid' || uiState === 'failed' || uiState === 'gateway_cancelled') &&
    view.payable_amount > 0 &&
    view.card_to_card.submission_status !== 'pending_review';

  if (!PAYMENT_LINKS_ENABLED) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4" style={{ direction: 'rtl' }}>
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 max-w-md w-full text-center space-y-4">
          <p className="text-base font-black text-slate-900">این لینک در دسترس نیست</p>
          <button
            type="button"
            onClick={onNavigateHome}
            className="px-4 py-2.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
          >
            بازگشت به صفحه اصلی
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans" style={{ direction: 'rtl' }}>
      {/* Navbar matching PublicView navbar */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-brand-primary/10 sticky top-0 z-40 h-14 md:h-18 flex items-center shadow-xs">
        <div className="w-full max-w-4xl mx-auto px-4 md:px-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src={logoImage}
              alt={view?.business_name || settings.name}
              className="w-9 h-9 rounded-xl object-cover border border-slate-200"
              referrerPolicy="no-referrer"
            />
            <div>
              <h1 className="text-sm font-black text-slate-900">
                {view?.business_name || settings.name || 'مرغ بریان اتراق ساری'}
              </h1>
              <p className="text-[10px] text-slate-400 font-bold">پرداخت فاکتور</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onNavigateHome}
            className="text-xs font-bold text-slate-600 hover:text-brand-primary px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-all cursor-pointer flex items-center gap-1.5"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>بازگشت به فروشگاه</span>
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-xl mx-auto px-4 py-6 sm:py-10">
        {loading ? (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-10 text-center space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-brand-primary mx-auto" />
            <p className="text-xs font-bold text-slate-600">در حال دریافت و بررسی اصالت فاکتور از سرور...</p>
          </div>
        ) : loadError || !view ? (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto border border-red-200">
              <XCircle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-black text-slate-900">خطا در دریافت اطلاعات لینک پرداخت</h2>
              <p className="text-xs text-slate-500 font-medium leading-relaxed">
                {loadError || 'لینک پرداخت معتبر نیست یا پیدا نشد.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => void loadLink()}
                className="px-4 py-2.5 bg-brand-primary hover:bg-brand-primary-hover text-white rounded-xl text-xs font-black cursor-pointer border-none inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-4 h-4" />
                تلاش مجدد
              </button>
              <button
                type="button"
                onClick={onNavigateHome}
                className="px-4 py-2.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                بازگشت به صفحه اصلی
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            {/* Card Header */}
            <div className="bg-slate-50/70 border-b border-slate-100 p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 font-bold">شماره فاکتور:</span>
                  <span className="text-sm font-black font-mono text-slate-900">
                    {formatNumericIdentifier(view.invoice_number || view.order_number)}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 font-mono mt-1 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  اعتبار لینک تا: {formatPersianOrderDateTime(view.expires_at)}
                </p>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <PaymentLinkStatusBadge status={view.link_status} />
                <PaymentStatusBadge status={view.payment_status} />
              </div>
            </div>

            <div className="p-5 space-y-5">
              {/* Dynamic State Banners */}
              {uiState === 'paid' && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800 font-black text-sm">
                    <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>این فاکتور با موفقیت پرداخت و تسویه شده است</span>
                  </div>
                  <p className="text-xs text-emerald-700 font-medium">
                    {view.latest_payment?.gateway === 'card_to_card'
                      ? 'رسید واریز کارت‌به‌کارت توسط اپراتور بررسی و تأیید شده است. نیازی به پرداخت مجدد نیست.'
                      : 'تأیید نهایی پرداخت از سمت سرور و درگاه بانکی دریافت شد. نیازی به پرداخت مجدد نیست.'}
                  </p>
                  {view.latest_payment?.ref_number && (
                    <div className="text-xs font-mono font-bold text-emerald-900 bg-white/80 rounded-xl px-3 py-2 border border-emerald-200 inline-block">
                      کد پیگیری بانکی: {view.latest_payment.ref_number}
                    </div>
                  )}
                </div>
              )}

              {uiState === 'expired' && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-amber-900 font-black text-sm">
                    <Clock className="w-5 h-5 text-amber-600 shrink-0" />
                    <span>مهلت این لینک پرداخت به پایان رسیده است</span>
                  </div>
                  <p className="text-xs text-amber-800 font-medium leading-relaxed">
                    برای دریافت لینک پرداخت جدید لطفاً با فروشگاه تماس بگیرید.
                  </p>
                </div>
              )}

              {uiState === 'disabled' && (
                <div className="bg-slate-100 border border-slate-300 rounded-2xl p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-slate-800 font-black text-sm">
                    <AlertTriangle className="w-5 h-5 text-slate-600 shrink-0" />
                    <span>این لینک پرداخت توسط فروشگاه غیرفعال شده است</span>
                  </div>
                  <p className="text-xs text-slate-600 font-medium leading-relaxed">
                    در صورت نیاز به پرداخت، با پشتیبانی فروشگاه تماس بگیرید تا لینک جدید برایتان صادر شود.
                  </p>
                </div>
              )}

              {uiState === 'cancelled' && (
                <div className="bg-red-50 border border-red-200 rounded-2xl p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-red-800 font-black text-sm">
                    <XCircle className="w-5 h-5 text-red-600 shrink-0" />
                    <span>این سفارش یا فاکتور لغو شده است</span>
                  </div>
                  <p className="text-xs text-red-700 font-medium">
                    امکان پرداخت برای فاکتور لغو یا باطل شده وجود ندارد.
                  </p>
                </div>
              )}

              {uiState === 'amount_changed' && (
                <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-rose-900 font-black text-sm">
                    <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                    <span>مبلغ فاکتور پس از صدور این لینک تغییر کرده است</span>
                  </div>
                  <p className="text-xs text-rose-800 font-medium leading-relaxed">
                    برای جلوگیری از مغایرت مالی، پرداخت از طریق این لینک متوقف شده است. لطفاً لینک پرداخت به‌روزشده را از فروشگاه دریافت کنید.
                  </p>
                </div>
              )}

              {(uiState === 'pending' || uiState === 'processing' || uiState === 'unknown') && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-amber-900 font-black text-sm">
                    <RefreshCw className={`w-5 h-5 text-amber-600 shrink-0 ${uiState === 'processing' ? 'animate-spin' : ''}`} />
                    <span>
                      {uiState === 'unknown'
                        ? 'وضعیت تراکنش در انتظار استعلام نهایی از درگاه است'
                        : 'پرداخت در حال بررسی و تأیید نهایی با بانک است'}
                    </span>
                  </div>
                  <p className="text-xs text-amber-800 font-medium leading-relaxed">
                    {view.latest_payment?.message ||
                      'اگر مبلغ از حساب شما کسر شده است، پیش از پرداخت مجدد وضعیت را دوباره استعلام بگیرید. در صورت عدم تأیید بانکی مبلغ طی ۷۲ ساعت به حساب شما برمی‌گردد.'}
                  </p>
                  <button
                    type="button"
                    disabled={checkingStatus}
                    onClick={() => void handleRefreshStatus()}
                    className="px-4 py-2 bg-white hover:bg-amber-100/60 border border-amber-300 text-amber-900 rounded-xl text-xs font-black cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${checkingStatus ? 'animate-spin' : ''}`} />
                    <span>{checkingStatus ? 'در حال بررسی...' : 'بررسی مجدد وضعیت پرداخت'}</span>
                  </button>
                </div>
              )}

              {(uiState === 'failed' || uiState === 'gateway_cancelled') && (
                <div className="bg-red-50 border border-red-200 rounded-2xl p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-red-800 font-black text-sm">
                    <XCircle className="w-5 h-5 text-red-600 shrink-0" />
                    <span>
                      {uiState === 'gateway_cancelled'
                        ? 'پرداخت در صفحه درگاه بانکی لغو شد'
                        : 'تراکنش بانکی ناموفق بود'}
                    </span>
                  </div>
                  <p className="text-xs text-red-700 font-medium">
                    {view.latest_payment?.message || 'هیچ مبلغی از فاکتور تسویه نشده است. می‌توانید دوباره اقدام به پرداخت کنید.'}
                  </p>
                </div>
              )}

              {view.note && (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs text-slate-700">
                  <span className="font-bold text-slate-900">توضیحات فاکتور: </span>
                  <span>{view.note}</span>
                </div>
              )}

              {/* Sanitized Order Items Summary (No Customer PII) */}
              <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/40 space-y-3">
                <h3 className="font-black text-xs text-slate-800 border-b border-slate-200/80 pb-2">
                  خلاصه اقلام فاکتور
                </h3>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {view.items.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-2 text-xs text-slate-700">
                      <span className="font-bold text-slate-800">{item.name}</span>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-slate-500 font-bold">{formatSalesQty(item.quantity, item.unit)}</span>
                        <span className="font-mono font-black text-slate-900">
                          {formatMoneyValue(item.line_subtotal, displayUnit)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Amounts Breakdown */}
                <div className="border-t border-dashed border-slate-300 pt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>جمع اقلام:</span>
                    <span className="font-mono font-bold">{formatMoney(view.subtotal, displayUnit)}</span>
                  </div>
                  {view.discount_amount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-bold">
                      <span>تخفیف:</span>
                      <span className="font-mono">-{formatMoney(view.discount_amount, displayUnit)}</span>
                    </div>
                  )}
                  {view.delivery_fee > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>هزینه ارسال:</span>
                      <span className="font-mono font-bold">{formatMoney(view.delivery_fee, displayUnit)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-700 pt-1 border-t border-slate-200">
                    <span>مبلغ کل فاکتور:</span>
                    <span className="font-mono font-black">{formatMoney(view.total_amount, displayUnit)}</span>
                  </div>
                  {view.paid_amount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-bold">
                      <span>مبلغ پرداخت‌شده:</span>
                      <span className="font-mono">{formatMoney(view.paid_amount, displayUnit)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center pt-2 border-t border-dashed border-slate-300 text-sm font-black">
                    <span className="text-slate-900">مبلغ قابل پرداخت:</span>
                    <span className="font-mono text-brand-primary">{formatMoney(view.payable_amount, displayUnit)}</span>
                  </div>
                </div>
              </div>

              {view.card_to_card.submission_status === 'pending_review' && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-amber-900 font-black text-sm">
                    <Clock className="w-5 h-5 text-amber-600" />
                    <span>درخواست کارت‌به‌کارت در انتظار بررسی اپراتور است</span>
                  </div>
                  <p className="text-xs text-amber-800 leading-relaxed">
                    تا زمان بررسی و تأیید رسید توسط فروشگاه، این فاکتور پرداخت‌شده محسوب نمی‌شود و امکان شروع پرداخت آنلاین نیز موقتاً بسته است.
                  </p>
                </div>
              )}

              {view.card_to_card.submission_status === 'rejected' && (
                <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3 text-xs text-rose-800 font-bold">
                  درخواست کارت‌به‌کارت قبلی تأیید نشده است. برای بررسی علت با فروشگاه تماس بگیرید.
                </div>
              )}

              {view.card_to_card.available && canPayNow && (
                <section className="border border-slate-200 rounded-2xl p-4 space-y-4">
                  <div>
                    <h3 className="text-sm font-black text-slate-900">انتخاب روش پرداخت</h3>
                    <p className="text-[11px] text-slate-500 mt-1">{view.payment_method === 'card_to_card' ? 'پرداخت این فاکتور از طریق کارت‌به‌کارت انجام می‌شود.' : 'می‌توانید از درگاه زیبال یا کارت‌به‌کارت استفاده کنید.'}</p>
                  </div>
                  <div className={`grid ${view.payment_method === 'online' ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                    {view.payment_method === 'online' && (
                    <button
                      type="button"
                      onClick={() => setSelectedPaymentMethod('zibal')}
                      className={`rounded-xl border px-3 py-3 text-xs font-black transition-colors ${selectedPaymentMethod === 'zibal' ? 'border-brand-primary bg-brand-primary/5 text-brand-primary' : 'border-slate-200 bg-white text-slate-600'}`}
                    >
                      <CreditCard className="w-4 h-4 mx-auto mb-1" />
                      پرداخت آنلاین زیبال
                    </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedPaymentMethod('card_to_card')}
                      className={`rounded-xl border px-3 py-3 text-xs font-black transition-colors ${selectedPaymentMethod === 'card_to_card' ? 'border-brand-primary bg-brand-primary/5 text-brand-primary' : 'border-slate-200 bg-white text-slate-600'}`}
                    >
                      <Phone className="w-4 h-4 mx-auto mb-1" />
                      کارت‌به‌کارت
                    </button>
                  </div>

                  {selectedPaymentMethod === 'card_to_card' && (
                    <div className="space-y-4">
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 text-xs">
                        <p className="font-black text-slate-800">اطلاعات حساب مقصد</p>
                        <div className="flex justify-between gap-3"><span className="text-slate-500">بانک</span><strong>{view.card_to_card.bank_name}</strong></div>
                        <div className="flex justify-between gap-3"><span className="text-slate-500">به نام</span><strong>{view.card_to_card.account_name}</strong></div>
                        <div className="flex justify-between gap-3"><span className="text-slate-500">شماره کارت</span><strong dir="ltr" className="font-mono">{view.card_to_card.card_number}</strong></div>
                        <div className="flex justify-between gap-3"><span className="text-slate-500">شماره شبا</span><strong dir="ltr" className="font-mono break-all">{view.card_to_card.iban}</strong></div>
                        <p className="text-[11px] text-amber-800 border-t border-slate-200 pt-2">
                          مبلغ دقیق فاکتور را واریز کنید و رسید را بارگذاری کنید. پرداخت فقط پس از بررسی و تأیید اپراتور نهایی می‌شود.
                        </p>
                      </div>
                      <label className="block space-y-1.5">
                        <span className="text-xs font-bold text-slate-700">شماره پیگیری / شناسه واریز</span>
                        <input
                          value={transferReference}
                          onChange={(event) => setTransferReference(event.target.value)}
                          maxLength={64}
                          minLength={6}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono"
                          placeholder="حداقل ۶ کاراکتر"
                          dir="ltr"
                        />
                      </label>
                      <label className="block space-y-1.5">
                        <span className="text-xs font-bold text-slate-700">تصویر رسید واریز (حداکثر ۵ مگابایت)</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(event) => setReceiptFile(event.target.files?.[0] ?? null)}
                          className="block w-full text-xs text-slate-600 file:ml-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-bold"
                        />
                      </label>
                      <button
                        type="button"
                        disabled={submittingCardToCard || !receiptFile || transferReference.trim().length < 6}
                        onClick={() => void handleSubmitCardToCard()}
                        className="w-full h-11 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-black inline-flex items-center justify-center gap-2"
                      >
                        {submittingCardToCard ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                        ثبت رسید برای بررسی اپراتور
                      </button>
                    </div>
                  )}
                </section>
              )}

              {cardToCardNotice && (
                <div role="status" className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-3 text-xs font-bold">
                  {cardToCardNotice}
                </div>
              )}

              {actionError && (
                <div role="alert" className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold rounded-xl px-4 py-3">
                  {actionError}
                </div>
              )}

              {/* Payment CTA Button */}
              {canPayNow && selectedPaymentMethod === 'zibal' && (
                <button
                  type="button"
                  disabled={startingPayment}
                  onClick={() => void handleStartPayment()}
                  className="w-full h-12 bg-brand-primary hover:bg-brand-primary-hover disabled:opacity-60 text-white font-black text-sm rounded-xl transition-all cursor-pointer border-none flex items-center justify-center gap-2 shadow-md shadow-brand-primary/15 active:scale-[0.99]"
                >
                  {startingPayment ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>در حال انتقال به درگاه زیبال...</span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4" />
                      <span>
                        {uiState === 'failed' || uiState === 'gateway_cancelled'
                          ? `تلاش مجدد برای پرداخت (${formatMoney(view.payable_amount, displayUnit)})`
                          : `پرداخت آنلاین (${formatMoney(view.payable_amount, displayUnit)})`}
                      </span>
                    </>
                  )}
                </button>
              )}

              {/* Support Info & Security Assurance */}
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>{view.latest_payment?.gateway === 'card_to_card' ? 'تسویه کارت‌به‌کارت پس از بررسی اپراتور تأیید شده است' : selectedPaymentMethod === 'card_to_card' ? 'کارت‌به‌کارت فقط پس از تأیید اپراتور تسویه می‌شود' : 'پرداخت آنلاین زیبال با تأیید نهایی سمت سرور'}</span>
                </div>
                {(view.business_phone || settings.phone) && (
                  <a
                    href={`tel:${view.business_phone || settings.phone}`}
                    className="font-mono font-bold text-slate-700 hover:text-brand-primary flex items-center gap-1 no-underline"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span dir="ltr">{view.business_phone || settings.phone}</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
