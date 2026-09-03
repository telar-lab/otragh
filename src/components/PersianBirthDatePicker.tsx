import React, { useMemo } from 'react';
import { Calendar, X } from 'lucide-react';

interface PersianBirthDatePickerProps {
  value?: string;
  onChange: (value: string) => void;
  compact?: boolean;
  disabled?: boolean;
  theme?: 'orange' | 'blue';
  id?: string;
}

export const PERSIAN_MONTHS = [
  { value: '01', label: 'فروردین' },
  { value: '02', label: 'اردیبهشت' },
  { value: '03', label: 'خرداد' },
  { value: '04', label: 'تیر' },
  { value: '05', label: 'مرداد' },
  { value: '06', label: 'شهریور' },
  { value: '07', label: 'مهر' },
  { value: '08', label: 'آبان' },
  { value: '09', label: 'آذر' },
  { value: '10', label: 'دی' },
  { value: '11', label: 'بهمن' },
  { value: '12', label: 'اسفند' },
];

function toEnglishDigits(str: string): string {
  return str
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

function parsePersianDate(dateStr?: string): { year: string; month: string; day: string } {
  if (!dateStr) return { year: '', month: '', day: '' };
  const cleaned = toEnglishDigits(dateStr).trim().replace(/-/g, '/');
  const parts = cleaned.split('/').map((p) => p.trim());
  if (parts.length === 3) {
    const y = parts[0];
    const m = parts[1].padStart(2, '0');
    const d = parts[2].padStart(2, '0');
    return { year: y, month: m, day: d };
  }
  return { year: '', month: '', day: '' };
}

export const PersianBirthDatePicker: React.FC<PersianBirthDatePickerProps> = ({
  value = '',
  onChange,
  compact = false,
  disabled = false,
  theme = 'orange',
  id,
}) => {
  const { year, month, day } = useMemo(() => parsePersianDate(value), [value]);

  // Generate Persian years (from 1404 down to 1320)
  const years = useMemo(() => {
    const list: number[] = [];
    for (let y = 1404; y >= 1320; y--) {
      list.push(y);
    }
    return list;
  }, []);

  // Determine number of days based on selected month
  const maxDays = useMemo(() => {
    const m = parseInt(month, 10);
    if (!m) return 31;
    if (m >= 1 && m <= 6) return 31;
    if (m >= 7 && m <= 11) return 30;
    return 30; // Esfand
  }, [month]);

  const days = useMemo(() => {
    const list: string[] = [];
    for (let d = 1; d <= maxDays; d++) {
      list.push(d.toString().padStart(2, '0'));
    }
    return list;
  }, [maxDays]);

  const handleYearChange = (newYear: string) => {
    if (!newYear) {
      onChange('');
      return;
    }
    const currentMonth = month || '01';
    const currentDay = day || '01';
    onChange(`${newYear}/${currentMonth}/${currentDay}`);
  };

  const handleMonthChange = (newMonth: string) => {
    if (!newMonth) {
      onChange('');
      return;
    }
    const currentYear = year || '1370';
    let currentDay = day || '01';
    // Adjust day if month has fewer days
    const mNum = parseInt(newMonth, 10);
    const limit = mNum <= 6 ? 31 : mNum <= 11 ? 30 : 30;
    if (parseInt(currentDay, 10) > limit) {
      currentDay = limit.toString().padStart(2, '0');
    }
    onChange(`${currentYear}/${newMonth}/${currentDay}`);
  };

  const handleDayChange = (newDay: string) => {
    if (!newDay) {
      onChange('');
      return;
    }
    const currentYear = year || '1370';
    const currentMonth = month || '01';
    onChange(`${currentYear}/${currentMonth}/${newDay}`);
  };

  const handleClear = () => {
    onChange('');
  };

  const focusRing =
    theme === 'blue'
      ? 'focus:border-sky-500 focus:ring-1 focus:ring-sky-200'
      : 'focus:border-orange-500 focus:ring-1 focus:ring-orange-200';

  const hasValue = Boolean(year && month && day);

  return (
    <div id={id} className="w-full space-y-1.5" style={{ direction: 'rtl' }}>
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Day Select */}
        <div className="flex-1 min-w-0">
          <select
            value={day}
            onChange={(e) => handleDayChange(e.target.value)}
            disabled={disabled}
            className={`w-full bg-slate-50/90 hover:bg-white border border-slate-200 rounded-xl font-bold text-slate-800 outline-none transition-all cursor-pointer ${focusRing} ${
              compact ? 'py-1.5 px-2 text-[11px]' : 'py-2 px-2.5 text-xs'
            } ${!day ? 'text-slate-400 font-normal' : ''}`}
          >
            <option value="" disabled className="text-slate-400">
              روز
            </option>
            {days.map((d) => (
              <option key={d} value={d} className="text-slate-800 font-medium">
                {parseInt(d, 10)}
              </option>
            ))}
          </select>
        </div>

        {/* Month Select */}
        <div className="flex-[1.4] min-w-0">
          <select
            value={month}
            onChange={(e) => handleMonthChange(e.target.value)}
            disabled={disabled}
            className={`w-full bg-slate-50/90 hover:bg-white border border-slate-200 rounded-xl font-bold text-slate-800 outline-none transition-all cursor-pointer ${focusRing} ${
              compact ? 'py-1.5 px-2 text-[11px]' : 'py-2 px-2.5 text-xs'
            } ${!month ? 'text-slate-400 font-normal' : ''}`}
          >
            <option value="" disabled className="text-slate-400">
              ماه
            </option>
            {PERSIAN_MONTHS.map((m) => (
              <option key={m.value} value={m.value} className="text-slate-800 font-medium">
                {m.label}
              </option>
            ))}
          </select>
        </div>

        {/* Year Select */}
        <div className="flex-[1.2] min-w-0">
          <select
            value={year}
            onChange={(e) => handleYearChange(e.target.value)}
            disabled={disabled}
            className={`w-full bg-slate-50/90 hover:bg-white border border-slate-200 rounded-xl font-bold text-slate-800 outline-none transition-all cursor-pointer ${focusRing} ${
              compact ? 'py-1.5 px-2 text-[11px]' : 'py-2 px-2.5 text-xs'
            } ${!year ? 'text-slate-400 font-normal' : ''}`}
          >
            <option value="" disabled className="text-slate-400">
              سال
            </option>
            {years.map((y) => (
              <option key={y} value={y.toString()} className="text-slate-800 font-medium">
                {y}
              </option>
            ))}
          </select>
        </div>

        {/* Clear Button (only when value exists) */}
        {hasValue && !disabled && (
          <button
            type="button"
            onClick={handleClear}
            className="shrink-0 p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer border-none bg-transparent"
            title="حذف تاریخ تولد"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {hasValue && (
        <div className="flex items-center gap-1 text-[10px] text-slate-400 font-medium px-1">
          <Calendar className="w-3 h-3 text-orange-500" />
          <span>ثبت شده: </span>
          <span className="font-bold text-slate-700 font-mono">
            {parseInt(day, 10)} {PERSIAN_MONTHS.find((m) => m.value === month)?.label} {year}
          </span>
        </div>
      )}
    </div>
  );
};
