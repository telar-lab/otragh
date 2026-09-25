/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { formatStockQty, isKgUnit, roundSalesQty } from '../types';
import { SalesQtyStepper } from './SalesQtyStepper';

interface KgCardQtyProps {
  unit?: string | null;
  stock?: number;
  selected: number;
  onChange: (qty: number) => void;
  size?: 'pos' | 'cart' | 'edit' | 'card';
  compact?: boolean;
}

export const KgCardQty: React.FC<KgCardQtyProps> = ({
  unit,
  stock,
  selected,
  onChange,
  size = 'card',
  compact = false,
}) => {
  if (!isKgUnit(unit)) return null;

  const remaining = stock === undefined
    ? undefined
    : Math.max(0, roundSalesQty(stock - selected, unit));
  const labelClass = compact
    ? 'text-[8px] font-black leading-relaxed space-y-0.5'
    : 'text-[10px] font-bold leading-relaxed space-y-0.5';

  return (
    <div
      className="w-full space-y-1.5 text-right"
      onClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
    >
      {stock !== undefined && (
        <div className={labelClass}>
          <div className="text-slate-600">موجودی: {formatStockQty(stock, unit)}</div>
          {selected > 0 && (
            <div className="text-emerald-700">انتخاب‌شده: {formatStockQty(selected, unit)}</div>
          )}
          {remaining !== undefined && selected > 0 && (
            <div className={remaining > 0 ? 'text-orange-700' : 'text-red-700'}>
              باقی‌مانده: {formatStockQty(remaining, unit)}
            </div>
          )}
        </div>
      )}
      <SalesQtyStepper unit={unit} quantity={selected} onChange={onChange} size={size} />
    </div>
  );
};
