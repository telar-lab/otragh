/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Order, StoreSettings, formatSalesQty } from '../types';
import { formatNumericIdentifier, formatPersianOrderDateTime, logFormError } from '../utils';
import { Printer, X, Check } from 'lucide-react';

import logoImage from '../assets/images/otragh.jpg';

interface ThermalInvoiceProps {
  order: Order | null;
  settings: StoreSettings;
  onClose: () => void;
  onSendSMS?: () => void | Promise<void>;
}

export const ThermalInvoice: React.FC<ThermalInvoiceProps> = ({ order, settings, onClose, onSendSMS }) => {
  const [smsSentSuccess, setSmsSentSuccess] = React.useState(false);
  const [smsBusy, setSmsBusy] = React.useState(false);
  const [smsError, setSmsError] = React.useState('');

  React.useEffect(() => {
    if (order) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [order]);

  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleSendSMS = async () => {
    if (!order || !onSendSMS || smsBusy) return;

    setSmsBusy(true);
    setSmsError('');
    try {
      await onSendSMS();
      setSmsSentSuccess(true);
      setTimeout(() => {
        setSmsSentSuccess(false);
      }, 4000);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'ارسال پیامک فاکتور ناموفق بود.';
      logFormError(message, err);
      setSmsError(message);
    } finally {
      setSmsBusy(false);
    }
  };

  // Helper to format currency
  const formatPrice = (price: number) => {
    return price.toLocaleString('fa-IR') + ' تومان';
  };

  return (
    <>
      <div 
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
            onClick={onClose}
            className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {smsError && (
          <div role="alert" className="bg-red-600 text-white px-4 py-2 text-center text-[11px] font-black animate-fade-in shrink-0">
            {smsError}
          </div>
        )}
        {smsSentSuccess && (
          <div className="bg-green-600 text-white px-4 py-2 text-center text-[11px] font-black animate-fade-in flex items-center justify-center gap-1.5 shadow-md shrink-0">
            <Check className="w-3.5 h-3.5" />
            پیامک فاکتور ارسال شد 📱🌱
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
                    <td className="py-2 text-left font-medium">{item.price.toLocaleString('fa-IR')}</td>
                    <td className="py-2 text-left font-black text-slate-950">{(item.price * item.quantity).toLocaleString('fa-IR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Summary */}
            <div className="space-y-1.5 text-[10px] border-t border-dashed border-slate-300 pt-2">
              <div className="flex flex-wrap justify-between gap-x-2 items-baseline">
                <span className="text-slate-500">جمع کل خرید:</span>
                <span className="font-medium text-slate-950">{order.subtotal.toLocaleString('fa-IR')} تومان</span>
              </div>
              {order.discount > 0 && (
                <div className="flex flex-wrap justify-between gap-x-2 items-baseline text-red-600">
                  <span>تخفیف ویژه:</span>
                  <span className="font-bold">- {order.discount.toLocaleString('fa-IR')} تومان</span>
                </div>
              )}
              {Boolean(order.deliveryFee && order.deliveryFee > 0 && order.deliveryType !== 'pickup') && (
                <div className="flex flex-wrap justify-between gap-x-2 items-baseline">
                  <span className="text-slate-500">هزینه پیک / ارسال:</span>
                  <span className="font-medium text-slate-950">{order.deliveryFee.toLocaleString('fa-IR')} تومان</span>
                </div>
              )}
              {Boolean((order.packagingFee ?? 0) > 0 && order.packagingType !== 'none') && (
                <div className="flex flex-wrap justify-between gap-x-2 items-baseline">
                  <span className="text-slate-500">هزینه بسته‌بندی ({order.packagingType === 'special' ? 'ویژه' : 'ساده'}):</span>
                  <span className="font-medium text-slate-950">{(order.packagingFee ?? 0).toLocaleString('fa-IR')} تومان</span>
                </div>
              )}
              
              <div className="border-t border-dashed border-slate-400 my-2 pt-1"></div>
              
              <div className="flex flex-wrap justify-between gap-x-2 items-baseline text-xs font-black text-slate-950">
                <span>مبلغ قابل پرداخت:</span>
                <span>{order.totalAmount.toLocaleString('fa-IR')} تومان</span>
              </div>
              <div className="flex flex-wrap justify-between gap-x-2 items-baseline text-[10px] mt-1 text-slate-500">
                <span>روش پرداخت:</span>
                <span className="font-bold text-slate-800">
                  {order.paymentMethod === 'pos' ? 'کارتخوان فروشگاهی' : 
                   order.paymentMethod === 'cash' ? 'نقدی / پرداخت در محل' : 'پرداخت آنلاین'}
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
            {onSendSMS && (
              <button
                onClick={handleSendSMS}
                disabled={smsBusy}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white py-3.5 px-3 rounded-xl font-black flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/10 active:scale-[0.98] transition-all text-xs border-none cursor-pointer"
              >
                {smsBusy ? 'در حال ارسال...' : 'ارسال پیامکی فاکتور 📱'}
              </button>
            )}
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
                  <td className="py-1 text-left">{(item.price * item.quantity).toLocaleString('fa-IR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="space-y-1 text-[9px] border-t border-dashed border-black pt-2">
            <div className="flex justify-between">
              <span>جمع خرید:</span>
              <span>{order.subtotal.toLocaleString('fa-IR')}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between">
                <span>تخفیف:</span>
                <span>-{order.discount.toLocaleString('fa-IR')}</span>
              </div>
            )}
            {Boolean(order.deliveryFee && order.deliveryFee > 0 && order.deliveryType !== 'pickup') && (
              <div className="flex justify-between">
                <span>پیک:</span>
                <span>{order.deliveryFee.toLocaleString('fa-IR')}</span>
              </div>
            )}
            {Boolean((order.packagingFee ?? 0) > 0 && order.packagingType !== 'none') && (
              <div className="flex justify-between">
                <span>بسته‌بندی:</span>
                <span>{(order.packagingFee ?? 0).toLocaleString('fa-IR')}</span>
              </div>
            )}
            <div className="border-t border-dashed border-black my-1"></div>
            <div className="flex justify-between text-xs font-bold">
              <span>مبلغ پرداختی:</span>
              <span>{order.totalAmount.toLocaleString('fa-IR')} تومان</span>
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
