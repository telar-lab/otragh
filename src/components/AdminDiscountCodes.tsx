import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Filter,
  Gift,
  History,
  RefreshCw,
  Save,
  Search,
  Send,
  Smartphone,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { ApiError } from '../api/client';
import { fetchAdminCustomers } from '../api/adminCustomers';
import {
  createMarketingTemplate,
  deleteMarketingTemplate,
  fetchAdminDiscountCodes,
  fetchMarketingTemplates,
  launchDiscountCampaign,
  previewDiscountCampaign,
  updateMarketingTemplate,
  type DiscountCampaignPreview,
  type DiscountCampaignSegment,
  type DiscountCampaignTarget,
  type MarketingTemplate,
} from '../api/discountCodes';
import {
  cancelSmsCampaign,
  fetchSmsCampaigns,
  fetchSmsMessages,
} from '../api/adminOps';
import { sendAdminSnappFoodDiscountSms } from '../api/adminOrders';
import type { Customer, SMSCampaign, SmsDelivery, SnappFoodDiscount } from '../types';
import { formatOrderDateTime } from '../utils';

interface AdminDiscountCodesProps {
  isApiConnected: boolean;
}

const SEGMENT_OPTIONS: Array<{ key: DiscountCampaignSegment; label: string }> = [
  { key: 'all', label: 'همه مشتریان' },
  { key: 'birthday_today', label: 'تولد امروز' },
  { key: 'loyal', label: 'مشتریان وفادار (بیش از ۵ خرید)' },
  { key: 'inactive', label: 'مشتریان کم‌فعالیت' },
  { key: 'churn', label: 'بازگشت مشتری (بدون خرید اخیر)' },
];

function segmentLabel(segment: string | null | undefined): string {
  return SEGMENT_OPTIONS.find((item) => item.key === segment)?.label ?? 'همه مشتریان';
}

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

function deliveryStatusFa(status: string): string {
  if (status === 'pending') return 'در انتظار ارسال';
  if (status === 'sent') return 'ارسال شد';
  if (status === 'delivered') return 'تحویل شد';
  if (status === 'failed') return 'ناموفق';
  if (status === 'cancelled') return 'لغو شده';
  return status;
}

function campaignStatusFa(status: SMSCampaign['status']): string {
  if (status === 'preview') return 'پیش‌نمایش — ارسال نشده';
  if (status === 'pending') return 'در صف ارسال';
  if (status === 'failed') return 'ناموفق';
  if (status === 'cancelled') return 'لغو شده';
  return 'ارسال شده';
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

  const [templates, setTemplates] = useState<MarketingTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);
  const [templateBusy, setTemplateBusy] = useState(false);
  const [templateResult, setTemplateResult] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [includeCoupon, setIncludeCoupon] = useState(true);
  const [campaignTitle, setCampaignTitle] = useState('');
  const [templateName, setTemplateName] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('percent');
  const [value, setValue] = useState('15');
  const [validDays, setValidDays] = useState('7');
  const [message, setMessage] = useState('');
  const [targetMode, setTargetMode] = useState<'all' | 'filter' | 'selected'>('all');
  const [segment, setSegment] = useState<DiscountCampaignSegment>('all');
  const [gender, setGender] = useState<'' | 'male' | 'female'>('');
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

  const [campaigns, setCampaigns] = useState<SMSCampaign[]>([]);
  const [campaignsLoading, setCampaignsLoading] = useState(false);
  const [expandedCampaignId, setExpandedCampaignId] = useState<string | null>(null);
  const [campaignMessages, setCampaignMessages] = useState<Record<string, SmsDelivery[]>>({});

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

  const loadTemplates = useCallback(async () => {
    if (!isApiConnected) return;
    try {
      const rows = await fetchMarketingTemplates();
      setTemplates(rows);
    } catch {
      setTemplates([]);
    }
  }, [isApiConnected]);

  const loadCampaigns = useCallback(async () => {
    if (!isApiConnected) return;
    setCampaignsLoading(true);
    try {
      const { campaigns: rows } = await fetchSmsCampaigns({ per_page: 50 });
      setCampaigns(rows.filter((row) => !row.dryRun));
    } catch {
      setCampaigns([]);
    } finally {
      setCampaignsLoading(false);
    }
  }, [isApiConnected]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    void loadTemplates();
    void loadCampaigns();
  }, [loadTemplates, loadCampaigns]);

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
        segment,
        birthday_today: segment === 'birthday_today',
      };
    }
    return { mode: 'all' };
  }, [targetMode, selectedCustomers, gender, segment]);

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

  const applyTemplate = (template: MarketingTemplate) => {
    setSelectedTemplateId(template.id);
    setIncludeCoupon(template.mode === 'coupon');
    // A reusable template name is not the title of the campaign being composed.
    setTemplateName(template.title);
    setMessage(template.message);
    if (template.discount_type) setDiscountType(template.discount_type);
    if (template.discount_value) setValue(String(template.discount_value));
    if (template.valid_days) setValidDays(String(template.valid_days));
    if (template.segment && template.segment !== 'all') {
      setTargetMode('filter');
      setSegment(template.segment);
      setGender('');
    } else if (template.segment === 'all') {
      setTargetMode('all');
      setSegment('all');
    }
    setCampaignResult(null);
  };

  const currentTemplatePayload = useMemo(() => {
    const numericValue = Number(value);
    const numericDays = Number(validDays);
    return {
      title: templateName.trim(),
      message: message.trim(),
      mode: includeCoupon ? ('coupon' as const) : ('sms' as const),
      discount_type: includeCoupon ? discountType : null,
      discount_value: includeCoupon && Number.isFinite(numericValue) ? numericValue : null,
      valid_days: includeCoupon && Number.isFinite(numericDays) ? numericDays : null,
      segment: targetMode === 'filter' ? segment : 'all',
    };
  }, [templateName, message, includeCoupon, discountType, value, validDays, segment, targetMode]);

  const handleSaveTemplate = async (mode: 'update' | 'create') => {
    setTemplateResult(null);
    if (!templateName.trim() || message.trim().length < 5) {
      setTemplateResult({ type: 'error', text: 'برای ذخیره متن آماده، نام آن و متن پیامک را کامل کنید.' });
      return;
    }
    setTemplateBusy(true);
    try {
      if (mode === 'update' && selectedTemplateId !== null) {
        const updated = await updateMarketingTemplate(selectedTemplateId, currentTemplatePayload);
        setTemplates((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        setTemplateName(updated.title);
        setTemplateResult({ type: 'success', text: `متن آماده «${updated.title}» به‌روزرسانی شد.` });
      } else {
        const created = await createMarketingTemplate(currentTemplatePayload);
        setTemplates((prev) => [...prev, created]);
        setSelectedTemplateId(created.id);
        setTemplateName(created.title);
        setTemplateResult({ type: 'success', text: `متن آماده «${created.title}» به کتابخانه اضافه شد.` });
      }
    } catch (err) {
      setTemplateResult({ type: 'error', text: firstApiError(err, 'ذخیره قالب ناموفق بود.') });
    } finally {
      setTemplateBusy(false);
    }
  };

  const handleDeleteTemplate = async (template: MarketingTemplate) => {
    if (template.is_builtin) return;
    if (!confirm(`متن آماده «${template.title}» حذف شود؟`)) return;
    setTemplateResult(null);
    try {
      await deleteMarketingTemplate(template.id);
      setTemplates((prev) => prev.filter((item) => item.id !== template.id));
      if (selectedTemplateId === template.id) { setSelectedTemplateId(null); setTemplateName(''); }
      setTemplateResult({ type: 'success', text: `متن آماده «${template.title}» حذف شد.` });
    } catch (err) {
      setTemplateResult({ type: 'error', text: firstApiError(err, 'حذف قالب ناموفق بود.') });
    }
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
    if (!campaignTitle.trim()) {
      setCampaignResult({ type: 'error', text: 'نام کمپین را وارد کنید.' });
      return;
    }
    if (message.trim().length < 5) {
      setCampaignResult({ type: 'error', text: 'متن پیامک را کامل‌تر وارد کنید.' });
      return;
    }
    if (includeCoupon) {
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
        title: campaignTitle.trim(),
        include_coupon: includeCoupon,
        ...(includeCoupon ? { type: discountType, value: numericValue, valid_days: numericDays } : {}),
        message: message.trim(),
        target: targetPayload,
        idempotencyKey: crypto.randomUUID(),
      });
      const recipientCount = result.estimatedRecipients || preview?.count || 0;
      setCampaignResult({
        type: 'success',
        text: includeCoupon
          ? `برای ${result.couponsCount.toLocaleString('fa-IR')} مشتری کد تخفیف «${result.campaignTitle}» ساخته شد و پیامک برای ${recipientCount.toLocaleString('fa-IR')} گیرنده در صف ارسال قرار گرفت.`
          : `پیامک «${result.campaignTitle}» برای ${recipientCount.toLocaleString('fa-IR')} گیرنده در صف ارسال قرار گرفت.`,
      });
      await Promise.all([load(), loadCampaigns()]);
    } catch (err) {
      setCampaignResult({
        type: 'error',
        text: firstApiError(err, includeCoupon ? 'ساخت و ارسال کد تخفیف ناموفق بود.' : 'ارسال پیامک ناموفق بود.'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleCampaignMessages = async (campaign: SMSCampaign) => {
    if (expandedCampaignId === campaign.id) {
      setExpandedCampaignId(null);
      return;
    }
    setExpandedCampaignId(campaign.id);
    if (!isApiConnected || campaignMessages[campaign.id]) return;
    try {
      const { messages } = await fetchSmsMessages({ campaignId: campaign.id, per_page: 50 });
      setCampaignMessages((prev) => ({ ...prev, [campaign.id]: messages }));
    } catch (err) {
      setCampaignResult({ type: 'error', text: firstApiError(err, 'بارگذاری وضعیت گیرندگان ناموفق بود.') });
    }
  };

  const handleCancelCampaign = async (campaign: SMSCampaign) => {
    if (!isApiConnected) return;
    try {
      await cancelSmsCampaign(campaign.id, 'cancelled_from_admin_discount_codes');
      await loadCampaigns();
    } catch (err) {
      setCampaignResult({ type: 'error', text: firstApiError(err, 'لغو کمپین ناموفق بود.') });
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
              بازاریابی و کمپین‌ها
            </h3>
            <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
              برای مناسبت‌هایی مثل روز مادر، روز زن، شب یلدا، عید، تولد مشتری، آفر آخر هفته و بازگشت مشتری، کد تخفیف اختصاصی
              بسازید و پیامک کنید. برای اطلاع‌رسانی بدون کد تخفیف، تیک «همراه با کد تخفیف» را بردارید. هر کد یک‌بار مصرف و
              مخصوص صاحب خودش است.
            </p>
          </div>
          <button
            type="button"
            onClick={() => { void load(); void loadCampaigns(); }}
            disabled={loading || campaignsLoading}
            className="shrink-0 h-9 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border-none disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            به‌روزرسانی
          </button>
        </div>

        <div className="space-y-2 border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[10px] font-extrabold text-slate-500">کتابخانه متن‌های آماده</span>
            {selectedTemplateId !== null && (
              <button
                type="button"
                onClick={() => { setSelectedTemplateId(null); setTemplateName(''); }}
                className="text-[10px] text-slate-500 hover:text-slate-800 underline border-none bg-transparent cursor-pointer"
              >
                لغو انتخاب متن آماده
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {templates.map((template) => {
              const active = selectedTemplateId === template.id;
              return (
                <span
                  key={template.id}
                  className={`inline-flex items-center gap-1 rounded-xl text-[11px] font-bold border ${
                    active
                      ? 'bg-orange-600 text-white border-orange-600'
                      : 'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => applyTemplate(template)}
                    className="px-3 py-1.5 cursor-pointer border-none bg-transparent text-current font-bold"
                    title={template.mode === 'sms' ? 'متن آماده پیامکی بدون کد تخفیف' : 'متن آماده کد تخفیف'}
                  >
                    {template.title}
                    {template.mode === 'sms' && <span className="opacity-70 mr-1">(پیامکی)</span>}
                  </button>
                  {!template.is_builtin && (
                    <button
                      type="button"
                      onClick={() => { void handleDeleteTemplate(template); }}
                      aria-label={`حذف متن آماده ${template.title}`}
                      className={`pl-1 pr-1.5 py-1 cursor-pointer border-none bg-transparent inline-flex ${
                        active ? 'text-white/80 hover:text-white' : 'text-orange-500 hover:text-rose-600'
                      }`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </span>
              );
            })}
            {templates.length === 0 && (
              <span className="text-[10px] text-slate-400">متن آماده‌ای ثبت نشده است؛ نام و متن دلخواهتان را وارد کنید و آن را به کتابخانه اضافه کنید.</span>
            )}
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
            <label className="block text-[10px] font-extrabold text-slate-600 mb-1.5">نام متن آماده</label>
            <input
              type="text"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              placeholder="مثلاً پیام تبریک تولد مشتری"
              className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-orange-500"
            />
            <p className="text-[10px] text-slate-400 mt-1">این نام فقط برای پیدا کردن متن در کتابخانه است؛ نام کمپین هنگام ارسال جداگانه تعیین می‌شود.</p>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              disabled={templateBusy}
              onClick={() => { void handleSaveTemplate('create'); }}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold inline-flex items-center gap-1.5 border-none cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3 h-3" />
              افزودن متن آماده
            </button>
            {selectedTemplateId !== null && (
              <button
                type="button"
                disabled={templateBusy}
                onClick={() => { void handleSaveTemplate('update'); }}
                className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[10px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3 h-3" />
                ذخیره تغییرات متن آماده
              </button>
            )}
          </div>
          {templateResult?.text && (
            <div
              className={`rounded-xl px-3 py-2 text-[11px] font-bold border ${
                templateResult.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {templateResult.text}
            </div>
          )}
        </div>

        <label className="flex items-start gap-2 bg-emerald-50/60 border border-emerald-200/70 rounded-xl px-3 py-2.5 text-[11px] text-emerald-900 cursor-pointer">
          <input
            type="checkbox"
            checked={includeCoupon}
            onChange={(e) => setIncludeCoupon(e.target.checked)}
            className="w-4 h-4 mt-0.5 rounded text-orange-600"
          />
          <span>
            <span className="font-extrabold block">همراه با کد تخفیف اختصاصی برای هر مشتری</span>
            <span className="text-[10px] text-emerald-700 block mt-0.5">
              {includeCoupon
                ? 'برای هر گیرنده یک کد یک‌بار مصرف ساخته می‌شود و متن پیامک برای همان مشتری شخصی‌سازی می‌شود.'
                : 'پیامک اطلاع‌رسانی بدون کد تخفیف ارسال می‌شود؛ نیازی به تنظیم نوع و مقدار تخفیف نیست.'}
            </span>
          </span>
        </label>

        <div className={`grid grid-cols-1 gap-3 text-xs ${includeCoupon ? 'md:grid-cols-4' : 'md:grid-cols-2'}`}>
          <div className={includeCoupon ? 'md:col-span-2' : ''}>
            <label className="block text-[10px] font-extrabold text-slate-500 mb-1.5">نام کمپین</label>
            <input
              type="text"
              value={campaignTitle}
              onChange={(e) => { setCampaignTitle(e.target.value); }}
              placeholder="مثلاً کمپین شب یلدا ۱۴۰۵ یا بازگشت مشتری"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-orange-500"
            />
          </div>
          {includeCoupon && (
            <>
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
            </>
          )}
        </div>

        <div className="space-y-2">
          <label className="block text-[10px] font-extrabold text-slate-500">
            متن پیامک (متغیرها:{' '}
            {includeCoupon
              ? '{نام} {کد} {درصد} {مبلغ} {روز} {اعتبار_تا} {مناسبت} {عنوان_نام}'
              : '{نام} {عنوان_نام} {عنوان} {تلفن} {تاریخ_تولد}'}
            )
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={6}
            placeholder="متن پیامک را اینجا بنویسید..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs leading-6 outline-none focus:border-orange-500 resize-y"
          />
          <p className="text-[10px] text-slate-400">
            پیامک کمپین و باشگاه با API انبوه SMS.ir و خط تبلیغاتی تنظیم‌شده ارسال می‌شود؛ متن آزاد است و قالب Verify لازم ندارد. OTP و پیامک فاکتور از Verify/خط خدماتی استفاده می‌کنند؛ پیامک اختصاصی تخفیف اسنپ‌فود نیز مسیر Verify و قالب جداگانه دارد.
            <span className="block mt-1 text-emerald-700 font-bold">فقط مشتریان دارای رضایت معتبر و به‌روز، بدون لغو عضویت، وارد ارسال می‌شوند.</span> برای کد تخفیف، فقط {`{کد}`} برای هر مشتری متفاوت است.
          </p>
        </div>

        <div className="border-t border-slate-100 pt-4 space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-extrabold text-slate-700">گیرندگان:</span>
            {([
              { key: 'all', label: 'همه مشتریان', icon: Users },
              { key: 'filter', label: 'گروه و فیلتر مشتریان', icon: Filter },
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
                <label className="block text-[10px] font-extrabold text-slate-500 mb-1.5">گروه مشتریان</label>
                <select
                  value={segment}
                  onChange={(e) => setSegment(e.target.value as DiscountCampaignSegment)}
                  className="bg-white border border-slate-200 rounded-xl py-1.5 px-3 text-xs outline-none focus:border-orange-500"
                >
                  {SEGMENT_OPTIONS.map((item) => (
                    <option key={item.key} value={item.key}>{item.label}</option>
                  ))}
                </select>
              </div>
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
                  {targetMode === 'filter' && (
                    <span className="text-slate-500 mr-2">({segmentLabel(segment)})</span>
                  )}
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
              {submitting
                ? (includeCoupon ? 'در حال ساخت و ارسال...' : 'در حال ارسال...')
                : (includeCoupon ? 'ساخت کدها و ارسال پیامک' : 'ارسال پیامک')}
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

      <div className="bg-white rounded-2xl border border-slate-200/60 p-5 shadow-xs space-y-4">
        <div>
          <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
            <History className="w-4 h-4 text-orange-600" />
            سوابق کمپین‌های پیامکی
          </h3>
          <p className="text-[11px] text-slate-400 mt-1">
            وضعیت ارسال واقعی، تعداد ناموفق‌ها و وضعیت هر گیرنده در این بخش قابل پیگیری است.
          </p>
        </div>
        {campaigns.length === 0 && (
          <p className="text-[11px] text-slate-400 text-center py-6">
            {campaignsLoading ? 'در حال دریافت...' : 'هنوز کمپینی ثبت نشده است.'}
          </p>
        )}
        <div className="space-y-3">
          {campaigns.map((campaign) => {
            const expanded = expandedCampaignId === campaign.id;
            const deliveries = campaignMessages[campaign.id] ?? [];
            return (
              <div key={campaign.id} className="p-4 rounded-xl border border-slate-150 space-y-2.5 bg-slate-50/50">
                <div className="flex flex-wrap justify-between items-center gap-2 text-xs">
                  <span className="font-extrabold text-slate-900">{campaign.title}</span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      campaign.status === 'pending'
                        ? 'text-amber-800 bg-amber-50 border-amber-200'
                        : campaign.status === 'failed'
                          ? 'text-red-700 bg-red-50 border-red-200'
                          : campaign.status === 'cancelled'
                            ? 'text-slate-600 bg-slate-100 border-slate-200'
                            : 'text-emerald-700 bg-emerald-50 border-emerald-200'
                    }`}
                  >
                    <Clock className="w-3 h-3" />
                    {campaignStatusFa(campaign.status)}
                  </span>
                </div>
                <p className="text-slate-600 text-[11px] leading-relaxed whitespace-pre-wrap">{campaign.message}</p>
                <div className="flex flex-wrap justify-between items-center gap-2 border-t border-slate-100 pt-2 text-[10px] text-slate-400">
                  <span>
                    گیرندگان برآوردی: {campaign.recipientCount.toLocaleString('fa-IR')}
                    {' · '}ارسال‌شده {campaign.sentCount.toLocaleString('fa-IR')}
                    {campaign.failedCount ? ` · ناموفق ${campaign.failedCount.toLocaleString('fa-IR')}` : ''}
                  </span>
                  <span>گروه هدف: {segmentLabel(campaign.targetGroup)}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => { void handleToggleCampaignMessages(campaign); }}
                    className="text-[10px] font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-100 rounded-lg px-2 py-1 cursor-pointer"
                  >
                    {expanded ? 'بستن وضعیت گیرندگان' : 'وضعیت هر گیرنده'}
                  </button>
                  {campaign.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => { void handleCancelCampaign(campaign); }}
                      className="text-[10px] font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-100 rounded-lg px-2 py-1 cursor-pointer"
                    >
                      لغو کمپین
                    </button>
                  )}
                </div>
                {expanded && (
                  <div className="bg-white border border-slate-100 rounded-lg divide-y divide-slate-50 max-h-48 overflow-y-auto">
                    {deliveries.length === 0 && (
                      <p className="text-[10px] text-slate-400 p-2">رکورد گیرنده‌ای برای این کمپین نیست.</p>
                    )}
                    {deliveries.map((msg) => (
                      <div key={msg.id} className="px-2.5 py-1.5 text-[10px] flex justify-between gap-2">
                        <span className="font-mono text-slate-700">{msg.phone}</span>
                        <span className={msg.status === 'failed' ? 'text-red-600 font-bold text-left' : 'text-slate-500 text-left'}>
                          {deliveryStatusFa(msg.status)}
                          {msg.providerMessageId ? ` · SMS.ir ${msg.providerMessageId}` : ''}
                          {msg.failureReason ? ` — ${msg.failureReason}` : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
