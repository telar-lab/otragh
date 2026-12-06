import React, { useEffect, useState } from 'react';
import { ChefHat, Loader2, Plus, Send, Sparkles, X } from 'lucide-react';
import { askClubAssistant, fetchClubConfig, type ClubAssistantItem } from '../../api/club';

interface MenuAssistantWidgetProps {
  onAddItem: (menuItemId: string) => void;
  displayUnit: 'toman' | 'rial';
}

const PREFERENCES = [
  { key: 'popular', label: 'محبوب‌ترین‌ها' },
  { key: 'cheap', label: 'اقتصادی' },
  { key: 'chef', label: 'پیشنهاد سرآشپز' },
  { key: 'vegetarian', label: 'گیاهی' },
] as const;

export const MenuAssistantWidget: React.FC<MenuAssistantWidgetProps> = ({ onAddItem, displayUnit }) => {
  const [available, setAvailable] = useState(false);
  const [open, setOpen] = useState(false);
  const [preference, setPreference] = useState<string>('popular');
  const [budget, setBudget] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [items, setItems] = useState<ClubAssistantItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchClubConfig()
      .then((config) => setAvailable(config.enabled && config.menu_assistant_enabled))
      .catch(() => setAvailable(false));
  }, []);

  const ask = async () => {
    setLoading(true);
    setError(null);
    try {
      const normalizedBudget = budget.replace(/[^\d]/g, '');
      const reply = await askClubAssistant({
        preference,
        budget: normalizedBudget ? Number(normalizedBudget) : null,
        query: query.trim() || null,
      });
      setMessage(reply.message);
      setItems(reply.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'دستیار منو در دسترس نیست.');
    } finally {
      setLoading(false);
    }
  };

  if (!available) return null;

  const price = (amount: number) => {
    const display = displayUnit === 'rial' ? amount * 10 : amount;
    return `${display.toLocaleString('fa-IR')} ${displayUnit === 'rial' ? 'ریال' : 'تومان'}`;
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-5 left-5 z-40 flex items-center gap-2 pl-3 pr-3.5 py-3 rounded-2xl bg-slate-900 text-white shadow-xl hover:bg-slate-800 transition-all cursor-pointer border-none no-print"
        aria-label="دستیار انتخاب غذا"
      >
        <Sparkles className="w-4 h-4 text-amber-400" />
        <span className="text-xs font-black">چی بخورم؟</span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 sm:bottom-5 sm:left-5 sm:right-auto sm:w-96 no-print" dir="rtl">
      <div className="bg-white border border-slate-200 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh]">
        <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ChefHat className="w-4 h-4 text-amber-400" />
            <div>
              <p className="text-xs font-black">دستیار منوی اتراق</p>
              <p className="text-[9px] text-slate-400">بر اساس بودجه، سلیقه و موجودی امروز</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-lg hover:bg-white/10 bg-transparent border-none text-slate-300 cursor-pointer"
            aria-label="بستن"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 space-y-2 border-b border-slate-100">
          <div className="flex gap-1.5 flex-wrap">
            {PREFERENCES.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => setPreference(option.key)}
                className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold border cursor-pointer transition-colors ${
                  preference === option.key
                    ? 'bg-orange-600 text-white border-orange-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-orange-300'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={budget}
              onChange={(event) => setBudget(event.target.value)}
              inputMode="numeric"
              placeholder="بودجه (تومان)"
              className="w-28 shrink-0 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-[10px] outline-none focus:border-orange-400"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') void ask();
              }}
              placeholder="مثلاً مرغ، کباب، سبک…"
              className="flex-1 min-w-0 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-[10px] outline-none focus:border-orange-400"
            />
            <button
              type="button"
              onClick={() => void ask()}
              disabled={loading}
              className="shrink-0 w-9 rounded-xl bg-orange-600 text-white flex items-center justify-center cursor-pointer border-none disabled:opacity-50"
              aria-label="پیشنهاد بده"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <div className="p-3 overflow-y-auto space-y-2 flex-1 min-h-[120px]">
          {!message && !loading && (
            <p className="text-[11px] text-slate-400 text-center py-6 leading-relaxed">
              بودجه یا سلیقه‌ات را بگو؛ من از بین غذاهای موجود امروز پیشنهاد می‌دهم.
            </p>
          )}
          {error && <p className="text-[11px] text-rose-600 font-bold text-center">{error}</p>}
          {message && <p className="text-[11px] text-slate-600 leading-relaxed bg-slate-50 rounded-xl p-2.5">{message}</p>}
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-2 border border-slate-150 rounded-xl p-2.5">
              <div className="min-w-0">
                <p className="text-[11px] font-black text-slate-800 truncate">{item.name}</p>
                <p className="text-[9px] text-slate-400">
                  {item.category ?? 'منو'} · {price(item.price)}
                  {item.available_quantity !== null ? ` · ${Number(item.available_quantity).toLocaleString('fa-IR')} موجود` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onAddItem(String(item.id))}
                className="shrink-0 w-8 h-8 rounded-lg bg-orange-50 text-orange-700 border border-orange-200 flex items-center justify-center cursor-pointer"
                aria-label={`افزودن ${item.name}`}
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
