/**
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import type { PaymentLinkStatus, PaymentStatus } from '../types';
import { normalizePaymentLinkStatus, normalizePaymentStatus } from '../api/payments';
import { resolvePendingPaymentLabel } from '../utils/paymentStatus';

interface PaymentStatusBadgeProps {
  status?: PaymentStatus | string | null;
  paymentMethod?: string | null;
}

export const PaymentStatusBadge: React.FC<PaymentStatusBadgeProps> = ({ status, paymentMethod }) => {
  const normalized = normalizePaymentStatus(status);
  switch (normalized) {
    case 'paid':
      return (
        <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-emerald-200 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          پرداخت‌شده
        </span>
      );
    case 'pending':
      return (
        <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-amber-200 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
          {resolvePendingPaymentLabel(paymentMethod)}
        </span>
      );
    case 'processing':
      return (
        <span className="inline-flex items-center gap-1 text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-sky-200 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse"></span>
          در حال پردازش درگاه
        </span>
      );
    case 'failed':
      return (
        <span className="inline-flex items-center gap-1 text-red-700 bg-red-50 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-red-200 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
          پرداخت ناموفق
        </span>
      );
    case 'cancelled':
      return (
        <span className="inline-flex items-center gap-1 text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-rose-200 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
          لغو شده در درگاه
        </span>
      );
    case 'expired':
      return (
        <span className="inline-flex items-center gap-1 text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-slate-300 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-500"></span>
          منقضی‌شده
        </span>
      );
    case 'refunded':
      return (
        <span className="inline-flex items-center gap-1 text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-purple-200 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
          بازگشت وجه
        </span>
      );
    case 'partially_paid':
      return (
        <span className="inline-flex items-center gap-1 text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-amber-300 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
          پرداخت جزئی
        </span>
      );
    case 'unknown':
      return (
        <span className="inline-flex items-center gap-1 text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-amber-300 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
          وضعیت نامشخص
        </span>
      );
    case 'unpaid':
    default:
      return (
        <span className="inline-flex items-center gap-1 text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-slate-200 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
          پرداخت‌نشده
        </span>
      );
  }
};

interface PaymentLinkStatusBadgeProps {
  status?: PaymentLinkStatus | string | null;
}

export const PaymentLinkStatusBadge: React.FC<PaymentLinkStatusBadgeProps> = ({ status }) => {
  const normalized = normalizePaymentLinkStatus(status);
  switch (normalized) {
    case 'active':
      return (
        <span className="inline-flex items-center gap-1 text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-sky-200 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-500"></span>
          لینک فعال
        </span>
      );
    case 'paid':
      return (
        <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-emerald-200 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          تسویه‌شده
        </span>
      );
    case 'expired':
      return (
        <span className="inline-flex items-center gap-1 text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-amber-200 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
          منقضی‌شده
        </span>
      );
    case 'disabled':
      return (
        <span className="inline-flex items-center gap-1 text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-slate-300 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-500"></span>
          غیرفعال
        </span>
      );
    case 'amount_changed':
      return (
        <span className="inline-flex items-center gap-1 text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-rose-200 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
          مبلغ فاکتور تغییر کرده
        </span>
      );
    case 'cancelled':
      return (
        <span className="inline-flex items-center gap-1 text-red-700 bg-red-50 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-red-200 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
          فاکتور لغو شده
        </span>
      );
  }
};
