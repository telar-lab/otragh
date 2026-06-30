/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Order, StoreSettings } from '../types';
import { Printer, X, Check } from 'lucide-react';

import logo from '../assets/images/otragh.jpg';

interface ThermalInvoiceProps {
  order: Order | null;
  settings: StoreSettings;
  onClose: () => void;
}

export const ThermalInvoice: React.FC<ThermalInvoiceProps> = ({ order, settings, onClose }) => {
  React.useEffect(() => {
    if (order?.id) {
      const timer = setTimeout(() => {
        window.print();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [order?.id]);

  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  // Helper to format currency
  const formatPrice = (price: number) => {
    return price.toLocaleString('fa-IR') + ' تومان';
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 no-print">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header bar (no-print) */}
        <div className="bg-slate-950 text-white px-5 py-4 flex justify-between items-center">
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

        {/* Scrollable container for the preview */}
        <div className="p-6 overflow-y-auto bg-slate-100 flex-1 flex justify-center">
          
          {/* Thermal Receipt Body (This gets styled via CSS for print too) */}
          <div 
            id="thermal-print-area"
            className="w-[80mm] min-h-[120mm] bg-white text-black p-5 border border-dashed border-slate-300 shadow-md font-sans text-xs select-all text-slate-800"
            style={{ direction: 'rtl' }}
          >
            <div className="text-center mb-4 flex flex-col items-center">
              <img
                src={logo}
                alt="لوگوی اتراق"
                className="w-12 h-12 rounded-xl mb-2 object-cover border border-slate-200 grayscale"
                referrerPolicy="no-referrer"
              />
              <h1 className="text-base font-bold mb-1">{settings.name}</h1>
              <p className="text-[10px] text-slate-500 mb-1">فاکتور فروشگاهی (پاچینی و سوخاری)</p>
              <p className="text-[10px] mb-2">{settings.address}</p>
              <p className="text-[10px] font-bold">تلفن سفارشات: {settings.phone}</p>
            </div>

            {/* Separator */}
            <div className="border-t border-dashed border-slate-400 my-3"></div>

            {/* Order Meta Info */}
            <div className="space-y-1 mb-3 text-[10px]">
              <div className="flex justify-between">
                <span>شماره فاکتور:</span>
                <span className="font-bold">{order.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span>تاریخ و ساعت:</span>
                <span>{order.createdAt}</span>
              </div>
              <div className="flex justify-between">
                <span>نام مشتری:</span>
                <span className="font-bold">{order.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span>تلفن تماس:</span>
                <span>{order.customerPhone}</span>
              </div>
              {order.customerAddress && (
                <div className="flex justify-between text-right gap-4">
                  <span className="shrink-0">آدرس ارسال:</span>
                  <span className="font-medium text-[9px] line-clamp-2">{order.customerAddress}</span>
                </div>
              )}
            </div>

            {/* Separator */}
            <div className="border-t border-dashed border-slate-400 my-3"></div>

            {/* Items Table */}
            <table className="w-full text-right mb-3 text-[10px]">
              <thead>
                <tr className="border-b border-dashed border-slate-300 font-bold">
                  <th className="pb-1 text-right">آیتم</th>
                  <th className="pb-1 text-center">تعداد</th>
                  <th className="pb-1 text-left">فی</th>
                  <th className="pb-1 text-left">جمع کل</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item, index) => (
                  <tr key={index} className="border-b border-dashed border-slate-200">
                    <td className="py-2 text-right font-medium">{item.name}</td>
                    <td className="py-2 text-center">{item.quantity.toLocaleString('fa-IR')}</td>
                    <td className="py-2 text-left">{item.price.toLocaleString('fa-IR')}</td>
                    <td className="py-2 text-left font-bold">{(item.price * item.quantity).toLocaleString('fa-IR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Summary */}
            <div className="space-y-1 text-[10px] border-t border-dashed border-slate-300 pt-2">
              <div className="flex justify-between">
                <span>جمع کل خرید:</span>
                <span>{order.subtotal.toLocaleString('fa-IR')} تومان</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-red-600">
                  <span>تخفیف ویژه:</span>
                  <span>- {order.discount.toLocaleString('fa-IR')} تومان</span>
                </div>
              )}
              {order.tax > 0 && (
                <div className="flex justify-between">
                  <span>مالیات بر ارزش افزوده ({settings.taxPercent}٪):</span>
                  <span>{order.tax.toLocaleString('fa-IR')} تومان</span>
                </div>
              )}
              {order.deliveryFee > 0 && (
                <div className="flex justify-between">
                  <span>هزینه پیک / ارسال:</span>
                  <span>{order.deliveryFee.toLocaleString('fa-IR')} تومان</span>
                </div>
              )}
              
              <div className="border-t border-dashed border-slate-400 my-2 pt-1"></div>
              
              <div className="flex justify-between text-xs font-black">
                <span>مبلغ قابل پرداخت:</span>
                <span>{order.totalAmount.toLocaleString('fa-IR')} تومان</span>
              </div>
              <div className="flex justify-between text-[10px] mt-1 text-slate-500">
                <span>روش پرداخت:</span>
                <span className="font-bold">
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
              <p className="text-[8px] text-slate-400">لذت طعم بی‌نظیر پاچینی اتراق</p>
              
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

        {/* Footer print action (no-print) */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex gap-3 no-print">
          <button
            onClick={handlePrint}
            className="flex-1 bg-orange-600 hover:bg-orange-700 text-white py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-orange-600/20 active:scale-[0.98] transition-all"
          >
            <Printer className="w-5 h-5" />
            ارسال به پرینتر (چاپ فاکتور)
          </button>
          <button
            onClick={onClose}
            className="px-5 py-3 border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl font-bold transition-all"
          >
            بستن پیش‌نمایش
          </button>
        </div>
      </div>

      {/* Hidden print-only clone outside the modal for neat systemic print triggering */}
      <div className="print-only-container">
        <div className="w-[80mm] min-h-[120mm] bg-white text-black p-4 font-sans text-xs">
          <div className="text-center mb-4">
            <h1 className="text-sm font-bold mb-1">{settings.name}</h1>
            <p className="text-[9px] text-slate-500 mb-1">فاکتور فروشگاهی (پاچینی و سوخاری)</p>
            <p className="text-[9px] mb-1">{settings.address}</p>
            <p className="text-[9px] font-bold">تلفن سفارشات: {settings.phone}</p>
          </div>
          <div className="border-t border-dashed border-black my-2"></div>
          <div className="space-y-1 mb-2 text-[9px]">
            <div className="flex justify-between">
              <span>شماره فاکتور:</span>
              <span className="font-bold">{order.orderNumber}</span>
            </div>
            <div className="flex justify-between">
              <span>تاریخ و ساعت:</span>
              <span>{order.createdAt}</span>
            </div>
            <div className="flex justify-between">
              <span>نام مشتری:</span>
              <span className="font-bold">{order.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span>تلفن تماس:</span>
              <span>{order.customerPhone}</span>
            </div>
            {order.customerAddress && (
              <div className="flex justify-between text-right gap-2">
                <span className="shrink-0">آدرس:</span>
                <span className="text-[8px]">{order.customerAddress}</span>
              </div>
            )}
          </div>
          <div className="border-t border-dashed border-black my-2"></div>
          <table className="w-full text-right mb-2 text-[9px]">
            <thead>
              <tr className="border-b border-dashed border-black font-bold">
                <th className="pb-1 text-right">آیتم</th>
                <th className="pb-1 text-center">تعداد</th>
                <th className="pb-1 text-left">قیمت</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, index) => (
                <tr key={index} className="border-b border-dashed border-slate-300">
                  <td className="py-1 text-right">{item.name}</td>
                  <td className="py-1 text-center">{item.quantity}</td>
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
            {order.tax > 0 && (
              <div className="flex justify-between">
                <span>مالیات:</span>
                <span>{order.tax.toLocaleString('fa-IR')}</span>
              </div>
            )}
            {order.deliveryFee > 0 && (
              <div className="flex justify-between">
                <span>پیک:</span>
                <span>{order.deliveryFee.toLocaleString('fa-IR')}</span>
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
    </div>
  );
};
