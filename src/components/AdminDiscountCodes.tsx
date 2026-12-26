import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Filter,
  Gift,
  RefreshCw,
  Search,
  Send,
  Smartphone,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { ApiError } from '../api/client';
import { fetchAdminCustomers } from '../api/adminCustomers';
import {
  fetchAdminDiscountCodes,
  launchDiscountCampaign,
  previewDiscountCampaign,
  type DiscountCampaignPreview,
  type DiscountCampaignTarget,
} from '../api/discountCodes';
import { sendAdminSnappFoodDiscountSms } from '../api/adminOrders';
import type { Customer, SnappFoodDiscount } from '../types';
import { formatOrderDateTime } from '../utils';

interface AdminDiscountCodesProps {
  isApiConnected: boolean;
}

interface CampaignPreset {
  key: string;
  label: string;
  title: string;
  message: string;
}

const CAMPAIGN_PRESETS: CampaignPreset[] = [
  {
    key: 'mother',
    label: 'روز مادر',
    title: 'روز مادر',
    message:
      'مرغ بریان اتراق\n{نام} عزیز، به مناسبت روز مادر\nکد تخفیف {کد} برای شما فعال شد\n{درصد} درصد تخفیف تا {روز} روز\nسفارش آنلاین از سایت اتراق یا حضوری و تلفنی همین کد را اعلام کنید',
  },
  {
    key: 'women',
    label: 'روز زن',
    title: 'روز زن',
    message:
      'مرغ بریان اتراق\n{نام} عزیز، روز زن مبارک\nکد تخفیف {کد} برای شما فعال شد\n{درصد} درصد تخفیف تا {روز} روز\nسفارش آنلاین از سایت اتراق یا حضوری و تلفنی همین کد را اعلام کنید',
  },
  {
    key: 'yalda',
    label: 'شب یلدا',
    title: 'شب یلدا',
    message:
      'مرغ بریان اتراق\n{نام} عزیز، شب یلدا مبارک\nکد تخفیف {کد} برای شما فعال شد\n{درصد} درصد تخفیف تا {روز} روز\nسفارش آنلاین از سایت اتراق یا حضوری و تلفنی همین کد را اعلام کنید',
  },
  {
    key: 'nowruz',
    label: 'عید نوروز',
    title: 'عید نوروز',
    message:
      'مرغ بریان اتراق\n{نام} عزیز، سال نو مبارک\nکد تخفیف {کد} برای شما فعال شد\n{درصد} درصد تخفیف تا {روز} روز\nسفارش آنلاین از سایت اتراق یا حضوری و تلفنی همین کد را اعلام کنید',
  },
  {
    key: 'birthday',
    label: 'تولد مشتری',
    title: 'تولد مبارک',
    message:
      'مرغ بریان اتراق\n{نام} عزیز، تولدت مبارک\nکد تخفیف {کد} به مناسبت تولدت فعال شد\n{درصد} درصد تخفیف تا {روز} روز\nسفارش آنلاین از سایت اتراق یا حضوری و تلفنی همین کد را اعلام کنید',
  },
];

function statusLabel(status: SnappFoodDiscount['status']): string {
  if (status === 'used') return 'استفاده شده';
  if (status === 'expired') return 'منقضی شده';
  return 'فعال';
}

function smsStatusLabel(status?: string | null): string {
  if (!status) return 'پیامک ارسال نشده';
  if (status === 'sent') return 'پیامک ارسال شد';
  if (status === 'delivered') return 'پیامک تحویل شد';
  if (status === 'pending') return 'در انتظار ارسال';
  if (status === 'queued') return 'در صف SMS.ir';
  if (status === 'failed') return 'خطای ارسال پیامک';
  if (status === 'cancelled') return 'لغو شده';
  return status;
}

function sourceLabel(discount: SnappFoodDiscount): string {
  if (discount.source === 'campaign') return discount.label || 'مناسبت';
  if (discount.source === 'snappfood_next_order') return 'خرید بعدی اسنپ‌فود';
  return discount.label || 'کد تخفیف';
}

function discountValueLabel(discount: SnappFoodDiscount): string {
  if (discount.type === 'fixed') return `${discount.value.toLocaleString('fa-IR')} تومان`;
  return `${discount.value.toLocaleString('fa-IR')}٪`;
}

function firstApiError(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    const first = Object.values(err.errors ?? {}).flat()[0];
    if (first) return first;
    if (err.message) return err.message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export const AdminDiscountCodes: React.FC<AdminDiscountCodesProps> = ({ isApiConnected }) => {
  const [discounts, setDiscounts] = useState<SnappFoodDiscount[]>([]);
  const [status, setStatus] = useState<'all' | 'active' | 'used' | 'expired'>('all');
  const [source, setSource] = useState<'all' | 'snappfood' | 'campaign'>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sendingId, setSendingId] = useState<number | null>(null);
  const [rowMessages, setRowMessages] = useState<Record<number, { type: 'success' | 'error'; text: string }>>({});
  const [copiedCode, setCopiedCode] = useState('');

  const [presetKey, setPresetKey] = useState('');
  const [title, setTitle] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('percent');
  const [value, setValue] = useState('15');
  const [validDays, setValidDays] = useState('7');
  const [message, setMessage] = useState(CAMPAIGN_PRESETS[0].message);
  const [targetMode, setTargetMode] = useState<'all' | 'filter' | 'selected'>('all');
  const [gender, setGender] = useState<'' | 'male' | 'female'>('');
  const [birthdayToday, setBirthdayToday] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerResults, setCustomerResults] = useState<Customer[]>([]);
  const [searchingCustomers, setSearchingCustomers] = useState(false);
  const [selectedCustomers, setSelectedCustomers] = useState<Customer[]>([]);
  const [preview, setPreview] = useState<DiscountCampaignPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [campaignResult, setCampaignResult] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const customerSearchAbort = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    if (!isApiConnected) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminDiscountCodes({
        status,
        source,
        search: search.trim() || undefined,
        per_page: 100,
      });
      setDiscounts(res.discounts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'دریافت لیست کدهای تخفیف ناموفق بود.');
    } finally {
      setLoading(false);
    }
  }, [isApiConnected, status, source, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    if (!isApiConnected || targetMode !== 'selected') return;
    const term = customerSearch.trim();
    if (term.length < 2) {
      setCustomerResults([]);
      setSearchingCustomers(false);
      return;
    }
    const timer = window.setTimeout(async () => {
      customerSearchAbort.current?.abort();
      const controller = new AbortController();
      customerSearchAbort.current = controller;
      setSearchingCustomers(true);
      try {
        const res = await fetchAdminCustomers({ search: term, per_page: 20, signal: controller.signal });
        setCustomerResults(res.customers);
      } catch {
        if (!controller.signal.aborted) setCustomerResults([]);
      } finally {
        if (!controller.signal.aborted) setSearchingCustomers(false);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [isApiConnected, targetMode, customerSearch]);

  const targetPayload = useMemo<DiscountCampaignTarget>(() => {
    if (targetMode === 'selected') {
      return { mode: 'selected', customer_ids: selectedCustomers.map((c) => Number(c.id)) };
    }
    if (targetMode === 'filter') {
      return {
        mode: 'filter',
        gender: gender || null,
        birthday_today: birthdayToday,
      };
    }
    return { mode: 'all' };
  }, [targetMode, selectedCustomers, gender, birthdayToday]);

  useEffect(() => {
    if (!isApiConnected) return;
    if (targetMode === 'selected' && selectedCustomers.length === 0) {
      setPreview(null);
      setPreviewError('');
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setPreviewLoading(true);
      setPreviewError('');
      try {
        const res = await previewDiscountCampaign(targetPayload);
        if (!cancelled) setPreview(res);
      } catch (err) {
        if (!cancelled) {
          setPreview(null);
          setPreviewError(firstApiError(err, 'پیش‌نمایش گیرندگان ناموفق بود.'));
        }
      } finally {
        if (!cancelled) setPreviewLoading(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isApiConnected, targetMode, targetPayload, selectedCustomers.length]);

  const handleSendSms = async (discount: SnappFoodDiscount) => {
    if (!discount.sourceOrderId) return;
    setSendingId(discount.id);
    setRowMessages((prev) => ({ ...prev, [discount.id]: { type: 'success', text: '' } }));
    try {
      await sendAdminSnappFoodDiscountSms(discount.sourceOrderId);
      setRowMessages((prev) => ({ ...prev, [discount.id]: { type: 'success', text: 'پیامک کد تخفیف با موفقیت ارسال شد.' } }));
      await load();
    } catch (err) {
      setRowMessages((prev) => ({
        ...prev,
        [discount.id]: {
          type: 'error',
          text: firstApiError(err, 'ارسال پیامک کد تخفیف ناموفق بود.'),
        },
      }));
    } finally {
      setSendingId(null);
    }
  };

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode((prev) => (prev === code ? '' : prev)), 2000);
    } catch {
      // ignore clipboard failures
    }
  };

  const applyPreset = (preset: CampaignPreset) => {
    setPresetKey(preset.key);
    setTitle(preset.title);
    setMessage(preset.message);
  };

  const toggleCustomer = (customer: Customer) => {
    setSelectedCustomers((prev) => {
      const exists = prev.some((c) => c.id === customer.id);
      return exists ? prev.filter((c) => c.id !== customer.id) : [...prev, customer];
    });
  };

  const handleLaunch = async () => {
    setCampaignResult(null);
    const numericValue = Number(value);
    const numericDays = Number(validDays);
    if (!title.trim()) {
      setCampaignResult({ type: 'error', text: 'عنوان یا مناسبت کد تخفیف را وارد کنید.' });
      return;
    }
    if (!Number.isFinite(numericValue) || numericValue < 1) {
      setCampaignResult({ type: 'error', text: 'مقدار تخفیف معتبر نیست.' });
      return;
    }
    if (discountType === 'percent' && numericValue > 100) {
      setCampaignResult({ type: 'error', text: 'درصد تخفیف باید بین ۱ تا ۱۰۰ باشد.' });
      return;
    }
    if (!Number.isFinite(numericDays) || numericDays < 1 || numericDays > 90) {
      setCampaignResult({ type: 'error', text: 'مدت اعتبار باید بین ۱ تا ۹۰ روز باشد.' });
      return;
    }
    if (!message.trim()) {
      setCampaignResult({ type: 'error', text: 'متن پیامک را وارد کنید.' });
      return;
    }
    if (targetMode === 'selected' && selectedCustomers.length === 0) {
      setCampaignResult({ type: 'error', text: 'حداقل یک مشتری را انتخاب کنید.' });
      return;
    }
    if (preview && preview.count === 0) {
      setCampaignResult({ type: 'error', text: 'هیچ مشتری واجد شرایطی برای این انتخاب پیدا نشد.' });
      return;
    }

    setSubmitting(true);
    try {
      const result = await launchDiscountCampaign({
        title: title.trim(),
        type: discountType,
        value: numericValue,
        valid_days: numericDays,
        message: message.trim(),
        target: targetPayload,
        idempotencyKey: crypto.randomUUID(),
      });
      setCampaignResult({
        type: 'success',
        text: `برای ${result.couponsCount.toLocaleString('fa-IR')} مشتری کد تخفیف «${result.campaignTitle}» ساخته شد و پیامک در صف ارسال قرار گرفت.`,
      });
      await load();
    } catch (err) {
      setCampaignResult({
        type: 'error',
        text: firstApiError(err, 'ساخت و ارسال کد تخفیف ناموفق بود.'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!isApiConnected) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/60 p-6 text-xs text-slate-500">
        این بخش پس از اتصال به سرور فعال می‌شود.
      </div>
    );
  }

  return (
    <div className="space-y-4 no-print" style={{ direction: 'rtl' }}>
      <div className="bg-white rounded-2xl border border-slate-200/60 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
              <Gift className="w-4 h-4 text-orange-600" />
              ساخت و ارسال کد تخفیف مناسبتی
            </h3>
            <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
              برای مناسبت‌هایی مثل روز مادر، روز زن، شب یلدا، عید و تولد مشتری، کد تخفیف اختصاصی بسازید و با متن دلخواه
              برای همه، گروه فیلترشده یا مشتریان انتخاب‌شده پیامک کنید. هر کد یک‌بار مصرف و مخصوص صاحب خودش است.
            </p>
          </div>
          <button
            type="button"
            onClick={() => { void load(); }}
            disabled={loading}
            className="shrink-0 h-9 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border-none disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            به‌روزرسانی
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {CAMPAIGN_PRESETS.map((preset) => (
            <button
              key={preset.key}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer transition-colors ${
                presetKey === preset.key
                  ? 'bg-orange-600 text-white border-orange-600'
                  : 'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          <div className="md:col-span-2">
            <label className="block text-[10px] font-extrabold text-slate-500 mb-1.5">عنوان / مناسبت</label>
            <input
              type="text"
              value={title}
              onChange={(e) => { setTitle(e.target.value); setPresetKey(''); }}
              placeholder="مثلاً شب یلدا یا تولد مشتری"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-orange-500"
            />
          </div>
          <div>
            <label className="block text-[10px] font-extrabold text-slate-500 mb-1.5">نوع تخفیف</label>
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed')}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-orange-500"
            >
              <option value="percent">درصدی</option>
              <option value="fixed">مبلغ ثابت (تومان)</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-extrabold text-slate-500 mb-1.5">
                {discountType === 'percent' ? 'درصد' : 'مبلغ'}
              </label>
              <input
                type="number"
                min={1}
                max={discountType === 'percent' ? 100 : undefined}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-2 text-xs outline-none focus:border-orange-500"
              />
            </div>
            <div>
              <label className="block text-[10px] font-extrabold text-slate-500 mb-1.5">اعتبار (روز)</label>
              <input
                type="number"
                min={1}
                max={90}
                value={validDays}
                onChange={(e) => setValidDays(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-2 text-xs outline-none focus:border-orange-500"
              />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-[10px] font-extrabold text-slate-500">
            متن پیامک (متغیرها: {'{نام}'} {'{کد}'} {'{درصد}'} {'{مبلغ}'} {'{روز}'} {'{اعتبار_تا}'} {'{مناسبت}'})
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={6}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs leading-6 outline-none focus:border-orange-500 resize-y"
          />
          <p className="text-[10px] text-slate-400">
            پیامک مناسبتی با خط پیامکی تبلیغاتی (Bulk) ارسال می‌شود و به قالب Verify نیاز ندارد؛ فقط کد {`{کد}`} برای هر مشتری متفاوت است.
          </p>
        </div>

        <div className="border-t border-slate-100 pt-4 space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-extrabold text-slate-700">گیرندگان:</span>
            {([
              { key: 'all', label: 'همه مشتریان', icon: Users },
              { key: 'filter', label: 'فیلتر (جنسیت / تولد امروز)', icon: Filter },
              { key: 'selected', label: 'جستجو و انتخاب مشتری', icon: Search },
            ] as const).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTargetMode(item.key)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 border cursor-pointer ${
                    targetMode === item.key
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {targetMode === 'filter' && (
            <div className="flex flex-wrap items-end gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div>
                <label className="block text-[10px] font-extrabold text-slate-500 mb-1.5">جنسیت</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as '' | 'male' | 'female')}
                  className="bg-white border border-slate-200 rounded-xl py-1.5 px-3 text-xs outline-none focus:border-orange-500"
                >
                  <option value="">همه</option>
                  <option value="female">خانم</option>
                  <option value="male">آقا</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-[11px] font-bold text-slate-700 cursor-pointer pb-1.5">
                <input
                  type="checkbox"
                  checked={birthdayToday}
                  onChange={(e) => setBirthdayToday(e.target.checked)}
                  className="w-4 h-4 rounded text-orange-600"
                />
                فقط مشتریانی که امروز تولدشان است
              </label>
            </div>
          )}

          {targetMode === 'selected' && (
            <div className="space-y-2 bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="relative">
                <input
                  type="text"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="جستجو با نام، شماره موبایل یا کد مشتری..."
                  className="w-full bg-white border border-slate-200 rounded-xl py-2 pr-9 pl-3 text-xs outline-none focus:border-orange-500"
                />
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
              </div>
              {searchingCustomers && <div className="text-[10px] text-slate-400">در حال جستجو...</div>}
              {customerResults.length > 0 && (
                <div className="max-h-40 overflow-y-auto bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {customerResults.map((customer) => {
                    const selected = selectedCustomers.some((c) => c.id === customer.id);
                    return (
                      <button
                        key={customer.id}
                        type="button"
                        onClick={() => toggleCustomer(customer)}
                        className="w-full px-3 py-2 text-right flex items-center justify-between gap-2 text-xs hover:bg-slate-50 cursor-pointer border-none bg-transparent"
                      >
                        <span>
                          <span className="font-bold text-slate-800">{customer.name || 'بدون نام'}</span>
                          <span dir="ltr" className="text-[10px] text-slate-500 font-mono mr-2">{customer.phone}</span>
                          {customer.birthDate && <span className="text-[10px] text-slate-400 mr-2">تولد: {customer.birthDate}</span>}
                        </span>
                        {selected ? <Check className="w-4 h-4 text-emerald-600" /> : <span className="w-4 h-4 rounded border border-slate-300" />}
                      </button>
                    );
                  })}
                </div>
              )}
              {selectedCustomers.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedCustomers.map((customer) => (
                    <span
                      key={customer.id}
                      className="inline-flex items-center gap-1 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg px-2 py-1 text-[10px] font-bold"
                    >
                      {customer.name || customer.phone}
                      <button
                        type="button"
                        onClick={() => toggleCustomer(customer)}
                        className="border-none bg-transparent cursor-pointer text-emerald-700 p-0 inline-flex"
                        aria-label="حذف از انتخاب"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-orange-50/60 border border-orange-200/70 rounded-xl px-3 py-2.5">
            <div className="text-[11px] text-slate-700">
              {previewLoading ? (
                <span className="text-slate-500">در حال محاسبه گیرندگان...</span>
              ) : previewError ? (
                <span className="text-rose-600 font-bold">{previewError}</span>
              ) : preview ? (
                <span>
                  <span className="font-black text-orange-700">{preview.count.toLocaleString('fa-IR')}</span> مشتری انتخاب شده
                  {preview.customers.length > 0 && (
                    <span className="text-slate-500 mr-2">
                      (نمونه: {preview.customers.slice(0, 3).map((c) => c.name || c.phone).join('، ')})
                    </span>
                  )}
                </span>
              ) : (
                <span className="text-slate-400">گیرندگان را انتخاب کنید تا تعدادشان نمایش داده شود.</span>
              )}
            </div>
            <button
              type="button"
              onClick={() => { void handleLaunch(); }}
              disabled={submitting || previewLoading || (preview !== null && preview.count === 0)}
              className="shrink-0 h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer border-none disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              {submitting ? 'در حال ساخت و ارسال...' : 'ساخت کدها و ارسال پیامک'}
            </button>
          </div>

          {campaignResult?.text && (
            <div
              className={`rounded-xl px-3 py-2 text-[11px] font-bold border ${
                campaignResult.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {campaignResult.text}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/60 p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-orange-600" />
            لیست کدهای تخفیف
          </h3>
          <span className="text-[10px] text-slate-400">شامل کدهای خرید بعدی اسنپ‌فود و کدهای مناسبتی</span>
        </div>
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجو کد تخفیف، عنوان، نام، شماره مشتری یا شماره فاکتور..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pr-9 pl-3 text-xs outline-none focus:border-orange-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
          </div>
          <select
            value={source}
            onChange={(e) => setSource(e.target.value as 'all' | 'snappfood' | 'campaign')}
            className="bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-orange-500"
          >
            <option value="all">همه منابع</option>
            <option value="snappfood">خرید بعدی اسنپ‌فود</option>
            <option value="campaign">مناسبتی / پیامکی</option>
          </select>
          <div className="flex bg-slate-100 p-1 rounded-xl gap-1 overflow-x-auto">
            {([
              { key: 'all', label: 'همه' },
              { key: 'active', label: 'فعال' },
              { key: 'used', label: 'استفاده‌شده' },
              { key: 'expired', label: 'منقضی' },
            ] as const).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatus(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap border-none cursor-pointer ${
                  status === tab.key ? 'bg-white text-orange-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold rounded-xl px-3 py-2">
            {error}
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 border-b border-slate-100 text-slate-500">
              <tr>
                <th className="p-4 font-extrabold">کد تخفیف</th>
                <th className="p-4 font-extrabold">منبع / مناسبت</th>
                <th className="p-4 font-extrabold">مشتری</th>
                <th className="p-4 font-extrabold">تخفیف</th>
                <th className="p-4 font-extrabold">اعتبار تا</th>
                <th className="p-4 font-extrabold">وضعیت</th>
                <th className="p-4 font-extrabold">پیامک</th>
                <th className="p-4 font-extrabold text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {discounts.map((discount) => {
                const rowMessage = rowMessages[discount.id];
                const canSendSms = discount.status === 'active' && Boolean(discount.sourceOrderId);
                return (
                  <tr key={discount.id} className="hover:bg-slate-50/60 align-top">
                    <td className="p-4">
                      <button
                        type="button"
                        onClick={() => { void handleCopy(discount.code); }}
                        className="font-mono font-black text-orange-700 bg-orange-50 border border-orange-200 rounded-lg px-2 py-1 cursor-pointer"
                        title="کپی کد تخفیف"
                      >
                        {discount.code}
                      </button>
                      {copiedCode === discount.code && (
                        <div className="text-[9px] text-emerald-600 font-bold mt-1">کپی شد</div>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-slate-800">{sourceLabel(discount)}</div>
                      {discount.orderNumber && (
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">فاکتور {discount.orderNumber}</div>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-slate-900">{discount.customerName || '—'}</div>
                      <div dir="ltr" className="text-[10px] text-slate-500 font-mono text-right mt-0.5">{discount.customerPhone || ''}</div>
                    </td>
                    <td className="p-4 font-bold text-emerald-700">{discountValueLabel(discount)}</td>
                    <td className="p-4 text-[11px] text-slate-500 font-mono">
                      {discount.endsAt ? formatOrderDateTime(discount.endsAt) : '—'}
                    </td>
                    <td className="p-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-black border ${
                          discount.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : discount.status === 'used'
                              ? 'bg-sky-50 text-sky-700 border-sky-200'
                              : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {statusLabel(discount.status)}
                      </span>
                      {discount.usedAt && (
                        <div className="text-[9px] text-slate-400 mt-1">{formatOrderDateTime(discount.usedAt)}</div>
                      )}
                    </td>
                    <td className="p-4 text-[10px]">
                      <span className="inline-flex items-center gap-1 text-slate-600">
                        <Smartphone className="w-3 h-3" />
                        {smsStatusLabel(discount.smsStatus)}
                      </span>
                      {discount.smsSentAt && (
                        <div className="text-[9px] text-slate-400 mt-1">{formatOrderDateTime(discount.smsSentAt)}</div>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      {discount.sourceOrderId ? (
                        <button
                          type="button"
                          onClick={() => { void handleSendSms(discount); }}
                          disabled={!canSendSms || sendingId === discount.id}
                          className="px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 border-none cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed"
                        >
                          <Send className="w-3 h-3" />
                          {sendingId === discount.id ? 'در حال ارسال...' : 'ارسال پیامک کد تخفیف'}
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-400">پیامک در زمان ساخت ارسال شد</span>
                      )}
                      {rowMessage?.text && (
                        <div className={`text-[10px] font-bold mt-1.5 ${rowMessage.type === 'error' ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {rowMessage.text}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!loading && discounts.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400 text-xs">
                    هنوز کد تخفیفی صادر نشده است.
                  </td>
                </tr>
              )}
              {loading && discounts.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400 text-xs">در حال دریافت...</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
