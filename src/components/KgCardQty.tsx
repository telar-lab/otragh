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
  enforceMaxLive?: boolean;
}

export const KgCardQty: React.FC<KgCardQtyProps> = ({
  unit,
  stock,
  selected,
  onChange,
  size = 'card',
  compact = false,
  enforceMaxLive = false,
}) => {
  if (!isKgUnit(unit)) return null;

  const remaining = stock === undefined
    ? undefined
    : Math.max(0, roundSalesQty(stock - selected, unit));

  const stockLabels = stock !== undefined && (
    compact ? (
      <div className="flex min-w-0 max-w-full flex-wrap gap-x-2 gap-y-0.5 text-[8px] font-black leading-relaxed">
        <span className="text-slate-600">موجودی: {formatStockQty(stock, unit)}</span>
        {selected > 0 && (
          <span className="text-emerald-700">انتخاب‌شده: {formatStockQty(selected, unit)}</span>
        )}
        {remaining !== undefined && selected > 0 && (
          <span className={remaining > 0 ? 'text-orange-700' : 'text-red-700'}>
            باقی‌مانده: {formatStockQty(remaining, unit)}
          </span>
        )}
      </div>
    ) : (
      <div className="text-[10px] font-bold leading-relaxed space-y-0.5">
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
    )
  );

  return (
    <div
      className="w-full min-w-0 max-w-full space-y-1.5 text-right"
      onClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
    >
      {stockLabels}
      <SalesQtyStepper
        unit={unit}
        quantity={selected}
        onChange={onChange}
        size={size}
        maxQty={enforceMaxLive ? stock : undefined}
      />
    </div>
  );
};
