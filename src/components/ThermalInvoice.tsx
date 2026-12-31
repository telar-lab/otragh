/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Order, StoreSettings, formatSalesQty } from '../types';
import { formatNumericIdentifier, formatPersianOrderDateTime, logFormError } from '../utils';
import { formatMoney, formatMoneyValue, resolveDisplayMoneyUnit } from '../utils/currency';
import { Printer, X, Check, Link2 } from 'lucide-react';
import { PAYMENT_LINKS_ENABLED } from '../config/features';

import logoImage from '../assets/images/otragh.jpg';

interface ThermalInvoiceProps {
  order: Order | null;
  settings: StoreSettings;
  onClose: () => void;
  onSendSMS?: () => void | Promise<void>;
  onSendSnappFoodSMS?: () => void | Promise<void>;
  onCreatePaymentLink?: () => void;
}

export const ThermalInvoice: React.FC<ThermalInvoiceProps> = ({ order, settings, onClose, onSendSMS, onSendSnappFoodSMS, onCreatePaymentLink }) => {
  const [smsSentSuccess, setSmsSentSuccess] = React.useState(false);
  const [snappSmsBusy, setSnappSmsBusy] = React.useState(false);
  const [snappSmsError, setSnappSmsError] = React.useState('');
  const [snappSmsSentSuccess, setSnappSmsSentSuccess] = React.useState(false);
  const [smsBusy, setSmsBusy] = React.useState(false);
  const smsInFlight = React.useRef(false);
  const [smsError, setSmsError] = React.useState('');
  const [smsSentInfo, setSmsSentInfo] = React.useState<{
    count: number;
    formattedTime: string;
  } | null>(() => {
    const raw = order as any;
    if (raw?.invoice_sms_sent_at || raw?.invoiceSmsSentAt) {
      return {
        count: Number(raw.invoice_sms_count ?? raw.invoiceSmsCount ?? 1),
        formattedTime: formatPersianOrderDateTime(raw.invoice_sms_sent_at || raw.invoiceSmsSentAt),
      };
    }
    return null;
  });

  React.useEffect(() => {
    if (order) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      const raw = order as any;
      const sentAt = order.invoiceSmsSentAt || raw?.invoice_sms_sent_at;
      if (sentAt) {
        setSmsSentInfo({
          count: Number(order.invoiceSmsCount ?? raw?.invoice_sms_count ?? 1),
          formattedTime: formatPersianOrderDateTime(sentAt),
        });
      } else {
        setSmsSentInfo(null);
      }
      setSmsError('');
      setSmsSentSuccess(false);
    }
    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [order?.id, order?.invoiceSmsSentAt, order?.invoiceSmsCount]);

  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleSendSMS = async () => {
    if (!order || !onSendSMS || smsInFlight.current || smsBusy) return;

    smsInFlight.current = true;
    setSmsBusy(true);
    setSmsError('');
    try {
      await onSendSMS();
      const nowFormatted = formatPersianOrderDateTime(new Date().toISOString());
      setSmsSentInfo(prev => ({
        count: (prev?.count ?? 0) + 1,
        formattedTime: nowFormatted,
      }));
      setSmsSentSuccess(true);
      setTimeout(() => {
        setSmsSentSuccess(false);
      }, 4000);
    } catch (err) {
      logFormError('ارسال پیامک ناموفق بود', err);
      setSmsSentInfo(null);
      setSmsError('✗ ارسال پیامک ناموفق بود، دوباره تلاش کن');
    } finally {
      smsInFlight.current = false;
      setSmsBusy(false);
    }
  };

  const handleSendSnappFoodSMS = async () => {
    if (!order || !onSendSnappFoodSMS || snappSmsBusy) return;
    setSnappSmsBusy(true);
    setSnappSmsError('');
    try {
      await onSendSnappFoodSMS();
      setSnappSmsSentSuccess(true);
      setTimeout(() => setSnappSmsSentSuccess(false), 4000);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'ارسال پیامک کد تخفیف ناموفق بود.';
      logFormError(message, err);
      setSnappSmsError(message);
    } finally {
      setSnappSmsBusy(false);
    }
  };

  const displayUnit = resolveDisplayMoneyUnit(settings);
  const formatPrice = (price: number) => formatMoney(price, displayUnit);

  return (
    <>
      <div 
        data-testid="thermal-invoice-modal"
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 no-print animate-fade-in"
      >
        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-hidden flex flex-col">
        
        {/* Header bar (no-print) */}
        <div className="bg-slate-950 text-white px-5 py-4 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-orange-500" />
            <span className="font-bold">پیش‌نمایش فاکتور چاپی (POS)</span>
          </div>
          <button
            type="button"
            aria-label="بستن پیش‌نمایش فاکتور"
            onClick={onClose}
            className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {snappSmsSentSuccess && (
          <div className="bg-emerald-600 text-white px-4 py-2 text-center text-[11px] font-black animate-fade-in flex items-center justify-center gap-1.5 shadow-md shrink-0">
            <Check className="w-3.5 h-3.5" />
            پیامک کد تخفیف اسنپ‌فود ارسال شد 🎁
          </div>
        )}

        {/* Scrollable container for the preview */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 bg-slate-100">
          <div className="flex justify-center">
            
            {/* Thermal Receipt Body (This gets styled via CSS for print too) */}
            <div 
              id="thermal-print-area"
              className="w-full max-w-[80mm] min-h-fit bg-white text-black p-4 sm:p-5 border border-dashed border-slate-300 shadow-md font-sans text-xs select-all text-slate-800 break-words"
              style={{ direction: 'rtl' }}
            >
            <div className="text-center mb-4 flex flex-col items-center">
              <img 
                src={logoImage}
                alt="مرغ بریان اتراق"
                className="w-12 h-12 rounded-xl mb-2 object-cover border border-slate-200 grayscale"
                loading="lazy"
                referrerPolicy="no-referrer"
              />
              <h1 className="text-base font-bold mb-1">{settings.name}</h1>
              <p className="text-[10px] text-slate-500 mb-1">فاکتور فروشگاهی (مرغ بریان اتراق)</p>
              <p className="text-[10px] mb-2">{settings.address}</p>
              <p className="text-[10px] font-bold">تلفن سفارشات: {settings.phone}</p>
            </div>

            {/* Separator */}
            <div className="border-t border-dashed border-slate-400 my-3"></div>

            {/* Order Meta Info */}
            <div className="space-y-1.5 mb-3 text-[10px]">
              <div className="flex flex-wrap justify-between gap-x-2 items-baseline">
                <span className="text-slate-500">شماره فاکتور:</span>
                <span className="font-bold text-slate-900">{formatNumericIdentifier(order.orderNumber)}</span>
              </div>
              <div className="flex flex-wrap justify-between gap-x-2 items-baseline">
                <span className="text-slate-500">تاریخ و ساعت:</span>
                <span className="font-medium text-slate-800 font-mono">{formatPersianOrderDateTime(order.createdAt)}</span>
              </div>
              <div className="flex flex-wrap justify-between gap-x-2 items-baseline">
                <span className="text-slate-500">نام مشتری:</span>
                <span className="font-bold text-slate-900 break-all">{order.customerName}</span>
              </div>
              <div className="flex flex-wrap justify-between gap-x-2 items-baseline">
                <span className="text-slate-500">تلفن تماس:</span>
                <span className="font-bold text-slate-800">{order.customerPhone}</span>
              </div>
              {order.isSnappfood && (
                <div className="flex flex-wrap justify-between gap-x-2 items-baseline">
                  <span className="text-slate-500">منبع سفارش:</span>
                  <span className="font-bold text-amber-700">اسنپ‌فود</span>
                </div>
              )}
              {order.snappfoodDiscount && (
                <div className="mt-1 rounded-lg border border-dashed border-emerald-500 bg-emerald-50 p-2 text-[10px] text-emerald-800">
                  <div className="font-black">کد تخفیف خرید بعدی مشتری ({order.snappfoodDiscount.value.toLocaleString('fa-IR')}٪):</div>
                  <div className="font-mono font-black tracking-wider text-xs mt-0.5" dir="ltr">{order.snappfoodDiscount.code}</div>
                  {order.snappfoodDiscount.endsAt && (
                    <div className="mt-0.5">اعتبار تا {formatPersianOrderDateTime(order.snappfoodDiscount.endsAt)}</div>
                  )}
                </div>
              )}
              {Boolean(order.customerAddress && order.customerAddress.trim() !== 'تحویل حضوری در فروشگاه' && order.deliveryType !== 'pickup') && (
                <div className="flex flex-col text-right gap-1 pt-1">
                  <span className="shrink-0 text-slate-400">آدرس ارسال:</span>
                  <span className="font-medium text-[9px] break-words text-slate-700 leading-relaxed whitespace-pre-wrap bg-slate-50 p-1.5 rounded border border-slate-100">{order.customerAddress}</span>
                </div>
              )}
            </div>

            {/* Separator */}
            <div className="border-t border-dashed border-slate-400 my-3"></div>

            {/* Items Table */}
            <table className="w-full text-right mb-3 text-[10px] table-fixed">
              <thead>
                <tr className="border-b border-dashed border-slate-300 font-bold text-slate-500">
                  <th className="pb-1 text-right w-[42%]">آیتم</th>
                  <th className="pb-1 text-center w-[16%]">مقدار</th>
                  <th className="pb-1 text-left w-[21%]">فی</th>
                  <th className="pb-1 text-left w-[21%]">جمع</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item, index) => (
                  <tr key={index} className="border-b border-dashed border-slate-200 text-slate-700">
                    <td className="py-2 text-right font-medium break-words leading-tight pl-1">{item.name}</td>
                    <td className="py-2 text-center font-bold">{formatSalesQty(item.quantity, item.unit)}</td>
                    <td className="py-2 text-left font-medium">{formatMoneyValue(item.price, displayUnit)}</td>
                    <td className="py-2 text-left font-black text-slate-950">{formatMoneyValue(item.price * item.quantity, displayUnit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Summary */}
            <div className="space-y-1.5 text-[10px] border-t border-dashed border-slate-300 pt-2">
              <div className="flex flex-wrap justify-between gap-x-2 items-baseline">
                <span className="text-slate-500">جمع کل خرید:</span>
                <span className="font-medium text-slate-950">{formatPrice(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex flex-wrap justify-between gap-x-2 items-baseline text-red-600">
                  <span>تخفیف ویژه:</span>
                  <span className="font-bold">- {formatPrice(order.discount)}</span>
                </div>
              )}
              {Boolean(order.deliveryFee && order.deliveryFee > 0 && order.deliveryType !== 'pickup') && (
                <div className="flex flex-wrap justify-between gap-x-2 items-baseline">
                  <span className="text-slate-500">هزینه پیک / ارسال:</span>
                  <span className="font-medium text-slate-950">{formatPrice(order.deliveryFee)}</span>
                </div>
              )}
              {Boolean((order.packagingFee ?? 0) > 0 && order.packagingType !== 'none') && (
                <div className="flex flex-wrap justify-between gap-x-2 items-baseline">
                  <span className="text-slate-500">هزینه بسته‌بندی ({order.packagingType === 'special' ? 'ویژه' : 'ساده'}):</span>
                  <span className="font-medium text-slate-950">{formatPrice(order.packagingFee ?? 0)}</span>
                </div>
              )}
              
              <div className="border-t border-dashed border-slate-400 my-2 pt-1"></div>
              
              <div className="flex flex-wrap justify-between gap-x-2 items-baseline text-xs font-black text-slate-950">
                <span>مبلغ قابل پرداخت:</span>
                <span>{formatPrice(order.totalAmount)}</span>
              </div>
              <div className="flex flex-wrap justify-between gap-x-2 items-baseline text-[10px] mt-1 text-slate-500">
                <span>روش پرداخت:</span>
                <span className="font-bold text-slate-800">
                  {order.paymentMethod === 'pos' ? 'کارتخوان فروشگاهی' : 
                   order.paymentMethod === 'cash' ? 'نقدی / پرداخت در محل' :
                   order.paymentMethod === 'card_to_card' ? 'کارت به کارت' : 'پرداخت آنلاین'}
                </span>
              </div>
            </div>

            {/* Separator */}
            <div className="border-t border-dashed border-slate-400 my-3"></div>

            {/* Footer with barcode mockup */}
            <div className="text-center space-y-2 mt-2">
              <p className="text-[9px] font-medium">از خرید و اعتماد شما سپاسگزاریم!</p>
              <p className="text-[8px] text-slate-400">لذت طعم بی‌نظیر مرغ بریانی اتراق</p>
              
              {/* Fake barcode block */}
              <div className="flex flex-col items-center justify-center gap-1 mt-3">
                <div className="flex gap-[1px] h-6 bg-slate-900 w-32 items-center justify-center opacity-70">
                  <div className="bg-white w-[2px] h-full"></div>
                  <div className="bg-white w-[4px] h-full ml-1"></div>
                  <div className="bg-white w-[2px] h-full ml-[2px]"></div>
                  <div className="bg-white w-[3px] h-full ml-2"></div>
                  <div className="bg-white w-[1px] h-full ml-1"></div>
                  <div className="bg-white w-[5px] h-full ml-2"></div>
                </div>
                <span className="text-[8px] font-mono tracking-widest text-slate-500">*{order.id.substring(0, 8).toUpperCase()}*</span>
              </div>
            </div>
          </div>
        </div>

      </div>

        {/* Footer print action (no-print) */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col gap-2.5 no-print shrink-0">
          <div className="flex gap-2.5">
            <button
              onClick={handlePrint}
              className="flex-1 bg-orange-600 hover:bg-orange-700 text-white py-3.5 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-orange-600/20 active:scale-[0.98] transition-all text-xs border-none cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              چاپ فاکتور
            </button>
            {onSendSMS && order.status !== 'cancelled' && order.status !== 'voided' && (
              <button
                onClick={handleSendSMS}
                disabled={smsBusy}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed text-white py-3.5 px-3 rounded-xl font-black flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/10 active:scale-[0.98] transition-all text-xs border-none cursor-pointer"
              >
                ارسال پیامکی فاکتور 📱
              </button>
            )}
          </div>
          {PAYMENT_LINKS_ENABLED && onCreatePaymentLink && order.status !== 'cancelled' && order.status !== 'voided' && order.paymentStatus !== 'paid' && (
            <button
              type="button"
              onClick={onCreatePaymentLink}
              className="w-full py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all text-xs cursor-pointer"
            >
              <Link2 className="w-4 h-4" />
              <span>ایجاد لینک پرداخت</span>
            </button>
          )}
          {onSendSnappFoodSMS && order.snappfoodDiscount && (
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => { void handleSendSnappFoodSMS(); }}
                disabled={snappSmsBusy}
                className="w-full bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white py-3 px-3 rounded-xl font-black flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/10 active:scale-[0.98] transition-all text-xs border-none cursor-pointer"
              >
                {snappSmsBusy ? 'در حال ارسال...' : 'ارسال پیامک کد تخفیف اسنپ‌فود 🎁'}
              </button>
              {snappSmsError && (
                <div className="text-[11px] font-bold text-red-600 text-center" dir="rtl">{snappSmsError}</div>
              )}
            </div>
          )}
          {/* Reserved single-line status container to eliminate layout shift (CLS) */}
          <div className="h-5 min-h-[20px] max-h-5 flex items-center justify-center select-none shrink-0" aria-live="polite">
            {(() => {
              if (!order || order.status === 'cancelled' || order.status === 'voided') return null;
              if (smsBusy) return null;

              if (smsError || order.invoiceSmsStatus === 'failed') {
                return (
                  <div className="text-[11px] font-bold text-red-600 text-center select-none whitespace-nowrap truncate" dir="rtl">
                    ✗ ارسال پیامک ناموفق بود، دوباره تلاش کن
                  </div>
                );
              }

              if (smsSentInfo) {
                return (
                  <div className="text-[11px] font-bold text-emerald-700 flex items-center justify-center gap-1 text-center select-none whitespace-nowrap truncate" dir="rtl">
                    <span>✓ پیامک شد — {smsSentInfo.formattedTime}</span>
                    {smsSentInfo.count > 1 && (
                      <span className="text-[10px] text-emerald-800 font-extrabold">({smsSentInfo.count.toLocaleString('fa-IR')} بار)</span>
                    )}
                  </div>
                );
              }

              if (order.invoiceSmsStatus === 'unsent') {
                return (
                  <div className="text-[11px] font-medium text-slate-400 text-center select-none whitespace-nowrap truncate" dir="rtl">
                    پیامک نشده
                  </div>
                );
              }

              return null;
            })()}
          </div>
          <button
            onClick={onClose}
            className="w-full py-2.5 border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl font-bold transition-all text-xs cursor-pointer"
          >
            بستن پیش‌نمایش
          </button>
        </div>
      </div>
    </div>

      {/* Hidden print-only clone outside the modal for neat systemic print triggering */}
      <div className="print-only-container hidden">
        <div className="min-h-fit bg-white text-black p-4 font-sans text-xs">
          <div className="text-center mb-4">
            <h1 className="text-sm font-bold mb-1">{settings.name}</h1>
            <p className="text-[9px] text-slate-500 mb-1">فاکتور فروشگاهی (مرغ بریان اتراق)</p>
            <p className="text-[9px] mb-1">{settings.address}</p>
            <p className="text-[9px] font-bold">تلفن سفارشات: {settings.phone}</p>
          </div>
          <div className="border-t border-dashed border-black my-2"></div>
          <div className="space-y-1 mb-2 text-[9px]">
            <div className="flex justify-between">
              <span>شماره فاکتور:</span>
              <span className="font-bold">{formatNumericIdentifier(order.orderNumber)}</span>
            </div>
            <div className="flex justify-between">
              <span>تاریخ و ساعت:</span>
              <span>{formatPersianOrderDateTime(order.createdAt)}</span>
            </div>
            <div className="flex justify-between">
              <span>نام مشتری:</span>
              <span className="font-bold">{order.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span>تلفن تماس:</span>
              <span>{order.customerPhone}</span>
            </div>
            {Boolean(order.customerAddress && order.customerAddress.trim() !== 'تحویل حضوری در فروشگاه' && order.deliveryType !== 'pickup') && (
              <div className="flex justify-between text-right gap-2">
                <span className="shrink-0">آدرس:</span>
                <span className="text-[8px]">{order.customerAddress}</span>
              </div>
            )}
          </div>
          <div className="border-t border-dashed border-black my-2"></div>
          <table className="w-full text-right mb-2 text-[9px] table-fixed">
            <thead>
              <tr className="border-b border-dashed border-black font-bold">
                <th className="pb-1 text-right w-[55%]">آیتم</th>
                <th className="pb-1 text-center w-[15%]">مقدار</th>
                <th className="pb-1 text-left w-[30%]">قیمت</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, index) => (
                <tr key={index} className="border-b border-dashed border-slate-300">
                  <td className="py-1 text-right break-words leading-tight pl-1">{item.name}</td>
                  <td className="py-1 text-center">{formatSalesQty(item.quantity, item.unit)}</td>
                  <td className="py-1 text-left">{formatMoneyValue(item.price * item.quantity, displayUnit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="space-y-1 text-[9px] border-t border-dashed border-black pt-2">
            <div className="flex justify-between">
              <span>جمع خرید:</span>
              <span>{formatMoneyValue(order.subtotal, displayUnit)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between">
                <span>تخفیف:</span>
                <span>-{formatMoneyValue(order.discount, displayUnit)}</span>
              </div>
            )}
            {Boolean(order.deliveryFee && order.deliveryFee > 0 && order.deliveryType !== 'pickup') && (
              <div className="flex justify-between">
                <span>پیک:</span>
                <span>{formatMoneyValue(order.deliveryFee, displayUnit)}</span>
              </div>
            )}
            {Boolean((order.packagingFee ?? 0) > 0 && order.packagingType !== 'none') && (
              <div className="flex justify-between">
                <span>بسته‌بندی:</span>
                <span>{formatMoneyValue(order.packagingFee ?? 0, displayUnit)}</span>
              </div>
            )}
            <div className="border-t border-dashed border-black my-1"></div>
            <div className="flex justify-between text-xs font-bold">
              <span>مبلغ پرداختی:</span>
              <span>{formatPrice(order.totalAmount)}</span>
            </div>
          </div>
          <div className="border-t border-dashed border-black my-2"></div>
          <div className="text-center text-[8px] space-y-1">
            <p>از خرید شما متشکریم!</p>
            <p>{settings.workingHours}</p>
          </div>
        </div>
      </div>
    </>
  );
};
