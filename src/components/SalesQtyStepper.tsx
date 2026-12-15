import React, { useEffect, useRef, useState } from 'react';
import {
  formatKgInputValue,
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
  /** Optional upper limit used to avoid mid-keystroke alert popups while typing. */
  maxQty?: number;
  /** Show unit short label next to count inputs when desired (e.g. on POS cards). */
  showCountUnitLabel?: boolean;
}

function formatInputValue(qty: number, isKg: boolean): string {
  const safe = Number.isFinite(qty) ? qty : 0;
  return isKg ? formatKgInputValue(safe) : String(Math.max(0, Math.round(safe)));
}

export const SalesQtyStepper: React.FC<SalesQtyStepperProps> = ({
  unit,
  quantity,
  onChange,
  size = 'pos',
  maxQty,
  showCountUnitLabel = false,
}) => {
  const config = getSalesUnitConfig(unit);
  const isKg = config.id === 'kg';
  const step = salesQtyStep(unit);

  const [draft, setDraft] = useState(() => formatInputValue(quantity, isKg));
  const [focused, setFocused] = useState(false);

  const draftRef = useRef(draft);
  const focusedRef = useRef(focused);
  const latestQtyRef = useRef(quantity);
  latestQtyRef.current = quantity;

  useEffect(() => {
    if (!focusedRef.current) {
      const formatted = formatInputValue(quantity, isKg);
      draftRef.current = formatted;
      setDraft(formatted);
    }
  }, [quantity, isKg]);

  const bump = (direction: -1 | 1) => {
    let baseQty = latestQtyRef.current;
    if (focusedRef.current) {
      const parsedDraft = parseSalesQtyInput(draftRef.current, unit);
      if (parsedDraft.ok) {
        baseQty = parsedDraft.qty;
      } else if ('code' in parsedDraft && (parsedDraft.code === 'empty' || parsedDraft.code === 'zero')) {
        baseQty = 0;
      }
    }
    const rawNext = roundSalesQty(baseQty + direction * step, unit);
    const next = rawNext < 0 ? 0 : rawNext;
    const formatted = formatInputValue(next, isKg);
    draftRef.current = formatted;
    setDraft(formatted);
    onChange(next);
  };

  const commitDraft = () => {
    const parsed = parseSalesQtyInput(draftRef.current, unit);
    if (parsed.ok === true) {
      if (parsed.qty !== latestQtyRef.current) {
        onChange(parsed.qty);
      }
      const formatted = formatInputValue(parsed.qty, isKg);
      draftRef.current = formatted;
      setDraft(formatted);
      return;
    }
    if (parsed.ok === false && (parsed.code === 'empty' || parsed.code === 'zero')) {
      if (latestQtyRef.current !== 0) {
        onChange(0);
      }
      const zeroText = formatInputValue(0, isKg);
      draftRef.current = zeroText;
      setDraft(zeroText);
      return;
    }
    if (parsed.ok === false) {
      alert(PARSE_MESSAGES[parsed.code]);
    }
    const fallback = formatInputValue(latestQtyRef.current, isKg);
    draftRef.current = fallback;
    setDraft(fallback);
  };

  const handleInputChange = (nextRaw: string) => {
    draftRef.current = nextRaw;
    setDraft(nextRaw);

    const parsed = parseSalesQtyInput(nextRaw, unit);
    if (parsed.ok === true) {
      if (maxQty !== undefined && maxQty >= 0 && parsed.qty > maxQty) {
        return;
      }
      if (parsed.qty !== latestQtyRef.current) {
        onChange(parsed.qty);
      }
    }
  };

  const btnClass =
    size === 'cart' || size === 'card'
      ? 'w-11 h-11 sm:w-7 sm:h-7 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 rounded-full bg-white border border-slate-200 hover:border-brand-primary hover:text-brand-primary text-slate-600 flex items-center justify-center cursor-pointer transition-all active:scale-90 p-0'
      : size === 'edit'
        ? 'w-6 h-6 rounded-lg bg-white border border-slate-200 text-slate-500 hover:bg-slate-50 flex items-center justify-center font-bold text-xs cursor-pointer'
        : 'w-7 h-7 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold cursor-pointer flex items-center justify-center transition-colors';

  const inputClass =
    size === 'cart' || size === 'card'
      ? (isKg
          ? 'w-[5.5rem] h-11 sm:h-7 text-center text-sm sm:text-xs font-black font-mono text-slate-800 bg-white border border-slate-200 rounded-lg px-1 outline-none focus:border-brand-primary'
          : 'w-14 h-11 sm:h-7 text-center text-sm sm:text-xs font-black font-mono text-slate-800 bg-white border border-slate-200 rounded-lg px-1 outline-none focus:border-brand-primary')
      : size === 'edit'
        ? (isKg
            ? 'w-16 h-6 text-center font-extrabold font-mono text-slate-800 text-xs bg-white border border-slate-200 rounded-lg px-1 outline-none focus:border-sky-500'
            : 'w-12 h-6 text-center font-extrabold font-mono text-slate-800 text-xs bg-white border border-slate-200 rounded-lg px-1 outline-none focus:border-sky-500')
        : (isKg
            ? 'w-[4.5rem] h-7 px-1 text-center font-bold text-slate-800 font-mono text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-500'
            : 'w-12 h-7 px-1 text-center font-bold text-slate-800 font-mono text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-500');

  return (
    <div
      className="flex flex-wrap min-w-0 max-w-full items-center gap-1"
      dir="ltr"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => bump(-1)}
        className={btnClass}
        aria-label={isKg ? 'کاهش ۲۵۰ گرم' : 'کاهش تعداد'}
      >
        −
      </button>
      <input
        type="text"
        inputMode={isKg ? 'decimal' : 'numeric'}
        autoComplete="off"
        enterKeyHint="done"
        aria-label={isKg ? 'مقدار کیلوگرم' : 'تعداد'}
        value={focused ? draft : formatInputValue(quantity, isKg)}
        onFocus={(event) => {
          focusedRef.current = true;
          setFocused(true);
          const formatted = formatInputValue(latestQtyRef.current, isKg);
          draftRef.current = formatted;
          setDraft(formatted);
          event.currentTarget.select();
        }}
        onChange={(event) => handleInputChange(event.target.value)}
        onBlur={() => {
          focusedRef.current = false;
          commitDraft();
          setFocused(false);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            event.currentTarget.blur();
          }
        }}
        className={inputClass}
      />
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => bump(1)}
        className={btnClass}
        aria-label={isKg ? 'افزایش ۲۵۰ گرم' : 'افزایش تعداد'}
      >
        +
      </button>
      {(isKg || showCountUnitLabel) && (
        <span className="text-[10px] font-bold text-slate-500 whitespace-nowrap" dir="rtl">
          {config.shortLabel}
        </span>
      )}
    </div>
  );
};
