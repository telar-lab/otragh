import React, { useEffect, useState } from 'react';
import {
  formatKgInputValue,
  formatSalesQty,
  getSalesUnitConfig,
  parseSalesQtyInput,
  roundSalesQty,
  salesQtyStep,
  type ParseSalesQtyFailure,
} from '../types';

const PARSE_MESSAGES: Record<ParseSalesQtyFailure, string> = {
  empty: 'مقدار را وارد کنید.',
  numeric: 'مقدار باید عددی باشد.',
  decimals: 'مقدار کیلوگرم نمی‌تواند بیش از ۳ رقم اعشار باشد.',
  portion: 'برای اقلام عددی فقط عدد صحیح مجاز است.',
  negative: 'مقدار نمی‌تواند منفی باشد.',
  zero: 'مقدار باید بزرگ‌تر از صفر باشد.',
};

interface SalesQtyStepperProps {
  unit?: string | null;
  quantity: number;
  onChange: (qty: number) => void;
  size?: 'pos' | 'cart' | 'edit' | 'card';
}

export const SalesQtyStepper: React.FC<SalesQtyStepperProps> = ({
  unit,
  quantity,
  onChange,
  size = 'pos',
}) => {
  const config = getSalesUnitConfig(unit);
  const isKg = config.id === 'kg';
  const step = salesQtyStep(unit);
  const [draft, setDraft] = useState(() => formatKgInputValue(quantity));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(formatKgInputValue(quantity));
    }
  }, [quantity, focused]);

  const bump = (direction: -1 | 1) => {
    const next = roundSalesQty(quantity + direction * step, unit);
    onChange(next < 0 ? 0 : next);
  };

  const commitDraft = () => {
    const parsed = parseSalesQtyInput(draft, unit);
    if (parsed.ok === true) {
      onChange(parsed.qty);
      setDraft(formatKgInputValue(parsed.qty));
      return;
    }
    if (parsed.ok === false && (parsed.code === 'empty' || parsed.code === 'zero')) {
      onChange(0);
    } else if (parsed.ok === false) {
      alert(PARSE_MESSAGES[parsed.code]);
    }
    setDraft(formatKgInputValue(quantity));
  };

  const btnClass =
    size === 'cart' || size === 'card'
      ? 'w-11 h-11 sm:w-7 sm:h-7 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 rounded-full bg-white border border-slate-200 hover:border-brand-primary hover:text-brand-primary text-slate-600 flex items-center justify-center cursor-pointer transition-all active:scale-90 p-0'
      : size === 'edit'
        ? 'w-6 h-6 rounded-lg bg-white border border-slate-200 text-slate-500 hover:bg-slate-50 flex items-center justify-center font-bold text-xs cursor-pointer'
        : 'px-2 py-1 bg-slate-50 hover:bg-slate-100 font-bold cursor-pointer border-none';

  if (!isKg) {
    return (
      <div className={size === 'pos' ? 'flex items-center border border-slate-200 rounded-lg overflow-hidden' : 'flex items-center gap-2'}>
        <button type="button" onClick={() => bump(-1)} className={btnClass} aria-label="کاهش مقدار">−</button>
        <span className={size === 'cart' ? 'min-w-8 text-center text-sm sm:text-xs font-black font-mono text-slate-800' : 'px-3 font-bold text-slate-700 font-mono text-xs'}>
          {formatSalesQty(quantity, unit)}
        </span>
        <button type="button" onClick={() => bump(1)} className={btnClass} aria-label="افزایش مقدار">+</button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1" dir="ltr">
      <button type="button" onClick={() => bump(-1)} className={btnClass} aria-label="کاهش ۲۵۰ گرم">−</button>
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        enterKeyHint="done"
        aria-label="مقدار کیلوگرم"
        value={focused ? draft : formatKgInputValue(quantity)}
        onFocus={(event) => {
          setFocused(true);
          setDraft(formatKgInputValue(quantity));
          event.currentTarget.select();
        }}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => {
          commitDraft();
          setFocused(false);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            event.currentTarget.blur();
          }
        }}
        className={
          size === 'cart' || size === 'card'
            ? 'w-[5.5rem] h-11 sm:h-7 text-center text-sm sm:text-xs font-black font-mono text-slate-800 border border-slate-200 rounded-lg px-1'
            : size === 'edit'
              ? 'w-16 h-6 text-center font-extrabold font-mono text-slate-800 text-xs border border-slate-200 rounded-lg px-1'
              : 'w-[4.5rem] px-1 py-1 text-center font-bold text-slate-700 font-mono text-xs border-y-0 border-x border-slate-200'
        }
      />
      <button type="button" onClick={() => bump(1)} className={btnClass} aria-label="افزایش ۲۵۰ گرم">+</button>
      <span className="text-[10px] font-bold text-slate-500 whitespace-nowrap" dir="rtl">{config.shortLabel}</span>
    </div>
  );
};
