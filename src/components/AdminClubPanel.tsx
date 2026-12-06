import React, { useCallback, useEffect, useState } from 'react';
import * as QRCode from 'qrcode';
import {
  AlertCircle,
  Check,
  Download,
  Gift,
  Loader2,
  Plus,
  QrCode,
  Star,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { ApiError } from '../api/client';
import {
  createAdminClubQr,
  fetchAdminClubOffers,
  fetchAdminClubQrCodes,
  fetchAdminClubReferrals,
  fetchAdminClubReviews,
  fetchAdminClubSettings,
  fetchAdminClubStats,
  fetchAdminClubVouchers,
  qualifyAdminClubReferral,
  rejectAdminClubReferral,
  revokeAdminClubVoucher,
  updateAdminClubOffer,
  updateAdminClubQr,
  updateAdminClubSettings,
  type AdminClubOffer,
  type AdminClubQr,
  type AdminClubReferral,
  type AdminClubReview,
  type AdminClubSettings,
  type AdminClubStats,
  type AdminClubVoucher,
} from '../api/club';

type ClubTab = 'overview' | 'qr' | 'offers' | 'vouchers' | 'referrals' | 'reviews' | 'settings';

const TABS: { key: ClubTab; label: string }[] = [
  { key: 'overview', label: 'داشبورد' },
  { key: 'qr', label: 'کیوآر کدها' },
  { key: 'offers', label: 'آفرها' },
  { key: 'vouchers', label: 'ووچرها' },
  { key: 'referrals', label: 'معرفی دوستان' },
  { key: 'reviews', label: 'نظرات' },
  { key: 'settings', label: 'تنظیمات' },
];

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'عملیات انجام نشد.';
}

export const AdminClubPanel: React.FC = () => {
  const [tab, setTab] = useState<ClubTab>('overview');
  const [settings, setSettings] = useState<AdminClubSettings | null>(null);
  const [stats, setStats] = useState<AdminClubStats | null>(null);
  const [offers, setOffers] = useState<AdminClubOffer[]>([]);
  const [qrs, setQrs] = useState<AdminClubQr[]>([]);
  const [vouchers, setVouchers] = useState<AdminClubVoucher[]>([]);
  const [referrals, setReferrals] = useState<AdminClubReferral[]>([]);
  const [reviews, setReviews] = useState<AdminClubReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const [nextSettings, nextStats, nextOffers, nextQrs] = await Promise.all([
        fetchAdminClubSettings(),
        fetchAdminClubStats(),
        fetchAdminClubOffers(),
        fetchAdminClubQrCodes(),
      ]);
      setSettings(nextSettings);
      setStats(nextStats);
      setOffers(nextOffers);
      setQrs(nextQrs);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (tab === 'vouchers') {
      fetchAdminClubVouchers().then(setVouchers).catch((err) => setError(errorMessage(err)));
    }
    if (tab === 'referrals') {
      fetchAdminClubReferrals().then(setReferrals).catch((err) => setError(errorMessage(err)));
    }
    if (tab === 'reviews') {
      fetchAdminClubReviews().then(setReviews).catch((err) => setError(errorMessage(err)));
    }
  }, [tab]);

  const flash = (text: string) => {
    setNotice(text);
    setTimeout(() => setNotice(null), 3000);
  };

  const saveSettings = async (patch: Partial<AdminClubSettings>) => {
    if (!settings) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await updateAdminClubSettings({ ...patch, version: settings.version });
      setSettings(updated);
      flash('تنظیمات باشگاه ذخیره شد.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="p-10 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> در حال بارگذاری باشگاه…
      </div>
    );
  }

  return (
    <div className="space-y-4 no-print">
      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-[11px] font-bold text-emerald-800">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-[11px] font-bold text-rose-700 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5"><AlertCircle className="w-3.5 h-3.5" /> {error}</span>
          <button type="button" onClick={() => setError(null)} className="bg-transparent border-none cursor-pointer text-rose-500"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <Gift className="w-4 h-4 text-orange-600" /> باشگاه مشتریان با کیوآر
          </h3>
          <p className="text-[10px] text-slate-500 mt-0.5">
            هدیه خوش‌آمد، تولد، معرفی دوست، نظر گوگل و دستیار منو — همه از همین‌جا کنترل می‌شود.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void saveSettings({ is_enabled: !settings?.is_enabled })}
          disabled={busy || !settings}
          className={`shrink-0 px-4 py-2 rounded-xl text-xs font-black border cursor-pointer transition-colors disabled:opacity-50 ${
            settings?.is_enabled
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
              : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
          }`}
        >
          {settings?.is_enabled ? 'باشگاه فعال است' : 'باشگاه خاموش است'}
        </button>
      </div>

      <div className="flex gap-1.5 overflow-x-auto bg-slate-100 p-1 rounded-xl">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap border-none cursor-pointer transition-colors ${
              tab === item.key ? 'bg-white text-orange-700 shadow-sm' : 'bg-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && stats && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Kpi label="اسکن ۷ روز" value={stats.scans_7d} icon={<QrCode className="w-4 h-4" />} />
            <Kpi label="عضویت‌ها" value={stats.enrollments_total} icon={<Users className="w-4 h-4" />} />
            <Kpi label="ووچر فعال" value={stats.vouchers.issued} icon={<Ticket className="w-4 h-4" />} />
            <Kpi label="ووچر مصرف‌شده" value={stats.vouchers.used} icon={<Check className="w-4 h-4" />} />
            <Kpi label="رفرال در انتظار" value={stats.referrals.pending} icon={<Users className="w-4 h-4" />} />
            <Kpi label="رفرال پاداش‌گرفته" value={stats.referrals.rewarded} icon={<Gift className="w-4 h-4" />} />
            <Kpi label="نظر ثبت‌شده" value={stats.reviews.answered} icon={<Star className="w-4 h-4" />} />
            <Kpi label="میانگین امتیاز" value={stats.reviews.average_rating} icon={<Star className="w-4 h-4" />} />
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/70 p-4 text-[11px] text-slate-600 leading-relaxed">
            باشگاه به‌صورت پیش‌فرض خاموش منتشر می‌شود. پس از فعال‌سازی، مسیر <span dir="ltr" className="font-mono">/c/…</span>، باشگاه مشتریان و پیامک‌های مناسبتی فعال می‌شوند.
            پیامک بازاریابی فقط برای مشتریانی ارسال می‌شود که رضایت ثبت کرده‌اند و لغو نکرده‌اند.
          </div>
        </div>
      )}

      {tab === 'qr' && <QrSection qrs={qrs} onCreated={() => void loadAll()} onToggle={async (qr) => {
        try {
          await updateAdminClubQr(qr.id, { is_active: !qr.is_active, version: qr.version });
          setQrs((prev) => prev.map((row) => row.id === qr.id ? { ...row, is_active: !row.is_active, version: row.version + 1 } : row));
        } catch (err) {
          setError(errorMessage(err));
        }
      }} />}

      {tab === 'offers' && (
        <div className="space-y-2">
          {offers.map((offer) => (
            <OfferRow
              key={offer.id}
              offer={offer}
              onSave={async (patch) => {
                setBusy(true);
                try {
                  await updateAdminClubOffer(offer.id, { ...patch, version: offer.version });
                  flash('آفر ذخیره شد.');
                  setOffers(await fetchAdminClubOffers());
                } catch (err) {
                  setError(errorMessage(err));
                } finally {
                  setBusy(false);
                }
              }}
              busy={busy}
            />
          ))}
        </div>
      )}

      {tab === 'vouchers' && (
        <div className="bg-white rounded-2xl border border-slate-200/70 overflow-x-auto">
          <table className="w-full text-right text-[11px]">
            <thead className="bg-slate-50 text-slate-500 text-[10px]">
              <tr>
                <th className="px-3 py-2 font-bold">کد</th>
                <th className="px-3 py-2 font-bold">مشتری</th>
                <th className="px-3 py-2 font-bold">منبع</th>
                <th className="px-3 py-2 font-bold">وضعیت</th>
                <th className="px-3 py-2 font-bold">انقضا</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {vouchers.map((voucher) => (
                <tr key={voucher.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 font-mono" dir="ltr">{voucher.code}</td>
                  <td className="px-3 py-2">{voucher.customer?.name ?? '—'}<span className="block text-[9px] text-slate-400 font-mono" dir="ltr">{voucher.customer?.normalized_phone}</span></td>
                  <td className="px-3 py-2">{voucher.source}</td>
                  <td className="px-3 py-2">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">{voucher.status}</span>
                  </td>
                  <td className="px-3 py-2 text-[10px] text-slate-500">{new Date(voucher.expires_at).toLocaleDateString('fa-IR')}</td>
                  <td className="px-3 py-2">
                    {voucher.status === 'issued' && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await revokeAdminClubVoucher(voucher.id, 'admin_panel');
                            setVouchers(await fetchAdminClubVouchers());
                            flash('ووچر باطل شد.');
                          } catch (err) {
                            setError(errorMessage(err));
                          }
                        }}
                        className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 text-[10px] font-bold border border-rose-200 cursor-pointer"
                      >
                        ابطال
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {vouchers.length === 0 && (
                <tr><td colSpan={6} className="px-3 py-6 text-center text-slate-400">ووچری صادر نشده است.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'referrals' && (
        <div className="space-y-2">
          {referrals.map((referral) => (
            <div key={referral.id} className="bg-white rounded-2xl border border-slate-200/70 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-[11px]">
                <p className="font-bold text-slate-800">
                  {referral.referrer?.name ?? 'معرف'} → {referral.referee?.name ?? 'دوست'}
                </p>
                <p className="text-[10px] text-slate-400 font-mono" dir="ltr">
                  {referral.referrer?.normalized_phone} → {referral.referee?.normalized_phone}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">{referral.status}</span>
                {referral.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await qualifyAdminClubReferral(referral.id);
                          setReferrals(await fetchAdminClubReferrals());
                          flash('رفرال تأیید و پاداش صادر شد.');
                        } catch (err) {
                          setError(errorMessage(err));
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold cursor-pointer"
                    >
                      تأیید
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await rejectAdminClubReferral(referral.id, 'admin_review');
                          setReferrals(await fetchAdminClubReferrals());
                        } catch (err) {
                          setError(errorMessage(err));
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold cursor-pointer"
                    >
                      رد
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
          {referrals.length === 0 && <p className="text-center text-[11px] text-slate-400 py-6">رفرالی ثبت نشده است.</p>}
        </div>
      )}

      {tab === 'reviews' && (
        <div className="space-y-2">
          {reviews.map((review) => (
            <div key={review.id} className="bg-white rounded-2xl border border-slate-200/70 p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold text-slate-800">
                  {review.customer_name ?? 'مشتری'} · فاکتور {review.order_number ?? '—'}
                </p>
                <div className="flex items-center gap-0.5" dir="ltr">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} className={`w-3 h-3 ${review.rating && star <= review.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`} />
                  ))}
                </div>
              </div>
              {review.comment && <p className="text-[11px] text-slate-600 leading-relaxed">{review.comment}</p>}
              <p className="text-[9px] text-slate-400">
                {review.status} · {review.redirected_to_google_at ? 'به گوگل هدایت شد' : 'بدون هدایت گوگل'}
              </p>
            </div>
          ))}
          {reviews.length === 0 && <p className="text-center text-[11px] text-slate-400 py-6">درخواست نظری ثبت نشده است.</p>}
        </div>
      )}

      {tab === 'settings' && settings && (
        <div className="bg-white rounded-2xl border border-slate-200/70 p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Toggle label="هدیه خوش‌آمد" checked={settings.welcome_offer_enabled} onChange={(value) => void saveSettings({ welcome_offer_enabled: value })} />
            <Toggle label="هدیه تولد" checked={settings.birthday_offer_enabled} onChange={(value) => void saveSettings({ birthday_offer_enabled: value })} />
            <Toggle label="معرفی دوست" checked={settings.referral_enabled} onChange={(value) => void saveSettings({ referral_enabled: value })} />
            <Toggle label="درخواست نظر" checked={settings.review_request_enabled} onChange={(value) => void saveSettings({ review_request_enabled: value })} />
            <Toggle label="دستیار منو" checked={settings.menu_assistant_enabled} onChange={(value) => void saveSettings({ menu_assistant_enabled: value })} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
            <label className="space-y-1 block font-bold text-slate-600">
              لینک نظر گوگل‌مپ
              <input
                defaultValue={settings.google_review_url ?? ''}
                onBlur={(event) => {
                  const value = event.target.value.trim();
                  if (value !== (settings.google_review_url ?? '')) void saveSettings({ google_review_url: value || null });
                }}
                dir="ltr"
                placeholder="https://maps.google.com/..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[11px] outline-none focus:border-orange-400 font-mono"
              />
            </label>
            <label className="space-y-1 block font-bold text-slate-600">
              حداقل ستاره برای پیشنهاد گوگل
              <input
                type="number"
                min={1}
                max={5}
                defaultValue={settings.google_min_stars_for_redirect}
                onBlur={(event) => void saveSettings({ google_min_stars_for_redirect: Number(event.target.value) })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[11px] outline-none"
              />
            </label>
            <label className="space-y-1 block font-bold text-slate-600">
              تأخیر پیامک نظر (دقیقه)
              <input
                type="number"
                min={0}
                max={10080}
                defaultValue={settings.review_request_delay_minutes}
                onBlur={(event) => void saveSettings({ review_request_delay_minutes: Number(event.target.value) })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[11px] outline-none"
              />
            </label>
            <label className="space-y-1 block font-bold text-slate-600">
              سقف معرفی هر مشتری
              <input
                type="number"
                min={1}
                max={500}
                defaultValue={settings.referral_max_per_customer}
                onBlur={(event) => void saveSettings({ referral_max_per_customer: Number(event.target.value) })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[11px] outline-none"
              />
            </label>
          </div>
          <p className="text-[10px] text-slate-400 leading-relaxed">
            طبق سیاست گوگل، لینک نظر برای همهٔ مهمان‌ها نمایش داده می‌شود و امتیاز پایین مانع ثبت نظر در گوگل نمی‌شود؛ این تنظیم فقط پیشنهاد ظاهری است.
          </p>
        </div>
      )}
    </div>
  );
};

const Kpi: React.FC<{ label: string; value: number; icon: React.ReactNode }> = ({ label, value, icon }) => (
  <div className="bg-white rounded-2xl border border-slate-200/70 p-3">
    <div className="flex items-center justify-between text-slate-400">
      <span className="text-[10px] font-bold">{label}</span>
      {icon}
    </div>
    <p className="text-lg font-black text-slate-800 font-mono mt-1">{(value ?? 0).toLocaleString('fa-IR')}</p>
  </div>
);

const Toggle: React.FC<{ label: string; checked: boolean; onChange: (value: boolean) => void }> = ({ label, checked, onChange }) => (
  <label className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[11px] font-bold text-slate-700 cursor-pointer">
    {label}
    <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="accent-orange-600 w-4 h-4" />
  </label>
);

const OfferRow: React.FC<{
  offer: AdminClubOffer;
  busy: boolean;
  onSave: (patch: Record<string, unknown>) => void;
}> = ({ offer, busy, onSave }) => {
  const [value, setValue] = useState(String(offer.value));
  const [minSubtotal, setMinSubtotal] = useState(offer.min_subtotal ? String(offer.min_subtotal) : '');
  const [expiresDays, setExpiresDays] = useState(String(offer.expires_days));

  return (
    <div className="bg-white rounded-2xl border border-slate-200/70 p-3 grid grid-cols-1 sm:grid-cols-[1fr_repeat(3,90px)_auto] gap-2 items-end">
      <div>
        <p className="text-[11px] font-black text-slate-800">{offer.title}</p>
        <p className="text-[9px] text-slate-400">{offer.slug} · {offer.type}</p>
      </div>
      <label className="text-[9px] font-bold text-slate-500 block">
        مقدار
        <input value={value} onChange={(e) => setValue(e.target.value)} inputMode="numeric" className="w-full mt-0.5 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-[11px] outline-none" />
      </label>
      <label className="text-[9px] font-bold text-slate-500 block">
        حداقل خرید
        <input value={minSubtotal} onChange={(e) => setMinSubtotal(e.target.value)} inputMode="numeric" className="w-full mt-0.5 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-[11px] outline-none" />
      </label>
      <label className="text-[9px] font-bold text-slate-500 block">
        روز اعتبار
        <input value={expiresDays} onChange={(e) => setExpiresDays(e.target.value)} inputMode="numeric" className="w-full mt-0.5 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-[11px] outline-none" />
      </label>
      <button
        type="button"
        disabled={busy}
        onClick={() => onSave({
          value: Number(value) || 0,
          min_subtotal: minSubtotal ? Number(minSubtotal) : null,
          expires_days: Number(expiresDays) || 1,
        })}
        className="h-8 px-3 rounded-lg bg-orange-600 text-white text-[10px] font-bold border-none cursor-pointer disabled:opacity-50"
      >
        ذخیره
      </button>
    </div>
  );
};

const QrSection: React.FC<{
  qrs: AdminClubQr[];
  onCreated: () => void;
  onToggle: (qr: AdminClubQr) => void;
}> = ({ qrs, onCreated, onToggle }) => {
  const [label, setLabel] = useState('');
  const [kind, setKind] = useState<'table' | 'takeaway' | 'poster'>('table');
  const [tableNumber, setTableNumber] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async () => {
    if (!label.trim()) {
      setError('برچسب کیوآر را وارد کن.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await createAdminClubQr({ label: label.trim(), kind, table_number: tableNumber.trim() || null });
      setLabel('');
      setTableNumber('');
      onCreated();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="bg-white rounded-2xl border border-slate-200/70 p-3 grid grid-cols-1 sm:grid-cols-[1fr_120px_100px_auto] gap-2 items-end">
        <label className="text-[10px] font-bold text-slate-600 block">
          برچسب
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="مثلاً میز ۴" className="w-full mt-0.5 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-[11px] outline-none" />
        </label>
        <label className="text-[10px] font-bold text-slate-600 block">
          نوع
          <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className="w-full mt-0.5 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-[11px] outline-none">
            <option value="table">میز</option>
            <option value="takeaway">بیرون‌بر</option>
            <option value="poster">پوستر</option>
          </select>
        </label>
        <label className="text-[10px] font-bold text-slate-600 block">
          شماره میز
          <input value={tableNumber} onChange={(e) => setTableNumber(e.target.value)} placeholder="۴" className="w-full mt-0.5 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-[11px] outline-none" />
        </label>
        <button
          type="button"
          onClick={() => void create()}
          disabled={busy}
          className="h-8 px-3 rounded-lg bg-orange-600 text-white text-[10px] font-bold border-none cursor-pointer flex items-center gap-1 disabled:opacity-50"
        >
          {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />}
          ساخت
        </button>
      </div>
      {error && <p className="text-[10px] text-rose-600 font-bold">{error}</p>}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {qrs.map((qr) => (
          <div key={qr.id} className={`bg-white rounded-2xl border p-3 space-y-2 ${qr.is_active ? 'border-slate-200/70' : 'border-slate-200 opacity-60'}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-black text-slate-800">{qr.label}</p>
                <p className="text-[9px] text-slate-400">{qr.kind}{qr.table_number ? ` · میز ${qr.table_number}` : ''}</p>
              </div>
              <button
                type="button"
                onClick={() => onToggle(qr)}
                className={`px-2 py-0.5 rounded-md text-[9px] font-bold border cursor-pointer ${qr.is_active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}
              >
                {qr.is_active ? 'فعال' : 'خاموش'}
              </button>
            </div>
            <QrImage url={qr.url} />
            <div className="flex items-center gap-1.5">
              <a
                href={qr.url}
                target="_blank"
                rel="noreferrer"
                className="flex-1 text-center py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[10px] font-bold text-slate-600 no-underline"
              >
                باز کردن لینک
              </a>
              <button
                type="button"
                onClick={() => void navigator.clipboard?.writeText(qr.url)}
                className="px-2 py-1.5 rounded-lg bg-slate-900 text-white text-[10px] font-bold border-none cursor-pointer"
              >
                کپی
              </button>
            </div>
          </div>
        ))}
        {qrs.length === 0 && <p className="text-[11px] text-slate-400 col-span-full text-center py-6">هنوز کیوآری ساخته نشده است.</p>}
      </div>
    </div>
  );
};

const QrImage: React.FC<{ url: string }> = ({ url }) => {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(url, { width: 240, margin: 1, color: { dark: '#0f172a', light: '#ffffff' } })
      .then((data) => {
        if (active) setSrc(data);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [url]);

  if (failed) {
    return <p className="text-[9px] text-rose-500 text-center">تولید تصویر کیوآر ممکن نشد.</p>;
  }

  return (
    <div className="rounded-xl bg-white border border-slate-100 p-2 flex items-center justify-center min-h-[120px]">
      {src ? (
        <div className="space-y-1 w-full">
          <img src={src} alt={`کیوآر ${url}`} className="w-full max-w-[150px] mx-auto" />
          <a href={src} download={`otragh-qr-${encodeURIComponent(url)}.png`} className="flex items-center justify-center gap-1 text-[9px] font-bold text-slate-500 no-underline">
            <Download className="w-3 h-3" /> دانلود PNG
          </a>
        </div>
      ) : (
        <Loader2 className="w-4 h-4 animate-spin text-slate-300" />
      )}
    </div>
  );
};

