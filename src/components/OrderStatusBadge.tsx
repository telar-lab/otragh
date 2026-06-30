/**
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Order } from '../types';

interface OrderStatusBadgeProps {
  status: Order['status'];
}

export const OrderStatusBadge: React.FC<OrderStatusBadgeProps> = ({ status }) => {
  switch (status) {
    case 'pending':
      return (
        <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full text-[10px] font-bold border border-amber-200">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
          در انتظار تایید
        </span>
      );
    case 'preparing':
      return (
        <span className="inline-flex items-center gap-1 text-sky-700 bg-sky-50 px-2.5 py-1 rounded-full text-[10px] font-bold border border-sky-200">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse"></span>
          در حال پخت
        </span>
      );
    case 'sent':
      return (
        <span className="inline-flex items-center gap-1 text-purple-700 bg-purple-50 px-2.5 py-1 rounded-full text-[10px] font-bold border border-purple-200">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-bounce"></span>
          ارسال با پیک
        </span>
      );
    case 'completed':
      return (
        <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full text-[10px] font-bold border border-emerald-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          تحویل شده
        </span>
      );
    case 'cancelled':
      return (
        <span className="inline-flex items-center gap-1 text-red-700 bg-red-50 px-2.5 py-1 rounded-full text-[10px] font-bold border border-red-200">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
          لغو شده
        </span>
      );
    default:
      return null;
  }
};
