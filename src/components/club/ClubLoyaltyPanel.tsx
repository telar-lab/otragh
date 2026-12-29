import React, { useCallback, useEffect, useState } from 'react';
import { Cake, Check, Copy, Gift, Loader2, Share2, Ticket, Users } from 'lucide-react';
import {
  enrollInClub,
  fetchClubMe,
  fetchMarketingConsentDocument,
  updateClubBirthDate,
  updateClubConsent,
  type ClubMe,
  type ClubVoucherPayload,
  type LegalDocumentPayload,
} from '../../api/club';
import { clubVoucherSourceLabel, clubVoucherStatusLabel, formatClubCountdown } from '../../club';

export const ClubLoyaltyPanel: React.FC = () => {
  const [me, setMe] = useState<ClubMe | null>(null);
  const [marketingConsentDocument, setMarketingConsentDocument] = useState<LegalDocumentPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [referralCopied, setReferralCopied] = useState(false);
  const [birthDate, setBirthDate] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [data, consentDocument] = await Promise.all([
        fetchClubMe(),
        fetchMarketingConsentDocument().catch(() => null),
      ]);
      setMe(data);
      setMarketingConsentDocument(consentDocument);
      setBirthDate(data.birth_date ?? '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'بارگذاری باشگاه انجام نشد.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      return false;
    }
  };

  const handleJoin = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await enrollInClub({});
      setNotice(result.voucher ? 'هدیه خوش‌آمد برای تو فعال شد.' : 'عضویتت از قبل ثبت شده بود.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'عضویت انجام نشد.');
    } finally {
      setBusy(false);
    }
  };

  const handleConsent = async (accepted: boolean) => {
    setBusy(true);
    try {
      await updateClubConsent(accepted);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت رضایت انجام نشد.');
    } finally {
      setBusy(false);
    }
  };

  const handleBirthDate = async () => {
    if (!birthDate) return;
    setBusy(true);
    try {
      await updateClubBirthDate(birthDate);
      setNotice('تاریخ تولد ثبت شد؛ هدیه تولد برایت فعال می‌شود.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت تاریخ تولد انجام نشد.');
    } finally {
      setBusy(false);
    }
  };

  const shareReferral = async () => {
    if (!me) return;
    const text = `با لینک من به باشگاه اتراق بپیوند و هدیه بگیر: ${me.referral_url}`;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'باشگاه مشتریان اتراق', text, url: me.referral_url });
        return;
      } catch {
        // fall through to copy
      }
    }
    const ok = await copy(text);
    setReferralCopied(ok);
    setTimeout(() => setReferralCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> در حال بارگذاری باشگاه…
      </div>
    );
  }

  if (!me) {
    return <p className="p-4 text-xs text-rose-600 font-bold">{error ?? 'باشگاه در دسترس نیست.'}</p>;
  }

  const activeVouchers = me.vouchers.filter((voucher) => voucher.status === 'issued');
  const pastVouchers = me.vouchers.filter((voucher) => voucher.status !== 'issued');

  return (
    <div className="space-y-4 text-right">
      {!me.enabled && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-[11px] text-amber-800 leading-relaxed">
          باشگاه مشتریان هنوز برای فروشگاه فعال نشده است. به‌زودی می‌توانی هدیه‌ها را دریافت کنی.
        </div>
      )}

      {notice && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-[11px] text-emerald-800 font-bold">
          {notice}
        </div>
      )}
      {error && <p className="text-[11px] text-rose-600 font-bold">{error}</p>}

      <div className="bg-gradient-to-l from-orange-500 to-rose-500 text-white rounded-3xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[11px] font-bold text-white/85">
            <Gift className="w-4 h-4" /> باشگاه مشتریان اتراق
          </div>
          <span className="text-[10px] bg-white/15 px-2 py-0.5 rounded-lg">
            {me.referrals.total.toLocaleString('fa-IR')} دعوت ثبت‌شده
          </span>
        </div>
        <p className="text-lg font-black">
          {activeVouchers.length > 0
            ? `${activeVouchers.length.toLocaleString('fa-IR')} هدیهٔ فعال داری`
            : 'برای دریافت هدیه عضو باشگاه شو'}
        </p>
        <p className="text-[11px] text-white/80 leading-relaxed">
          هدیه خوش‌آمد، تخفیف تولد و پاداش معرفی دوست، همه در همین حساب.
        </p>
        {activeVouchers.length === 0 && me.enabled && (
          <button
            type="button"
            onClick={() => void handleJoin()}
            disabled={busy}
            className="w-full py-2.5 rounded-xl bg-white text-orange-700 text-xs font-black cursor-pointer border-none disabled:opacity-60"
          >
            عضویت در باشگاه و دریافت هدیه
          </button>
        )}
      </div>

      <section className="space-y-2">
        <h4 className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
          <Ticket className="w-4 h-4 text-orange-600" /> ووچرهای من
        </h4>
        {me.vouchers.length === 0 ? (
          <p className="text-[11px] text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-4 text-center">
            هنوز ووچری نداری. با عضویت یا سفارش، هدیه دریافت می‌کنی.
          </p>
        ) : (
          <div className="space-y-2">
            {[...activeVouchers, ...pastVouchers].map((voucher) => (
              <VoucherRow
                key={voucher.code}
                voucher={voucher}
                copied={copiedCode === voucher.code}
                onCopy={async () => {
                  const ok = await copy(voucher.code);
                  if (ok) {
                    setCopiedCode(voucher.code);
                    setTimeout(() => setCopiedCode(null), 2000);
                  }
                }}
              />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-2">
        <h4 className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
          <Users className="w-4 h-4 text-orange-600" /> معرفی دوست
        </h4>
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
          <p className="text-[11px] text-slate-600 leading-relaxed">
            لینک اختصاصی‌ات را برای دوستت بفرست. بعد از اولین سفارش موفق او، هر دو تخفیف می‌گیرید.
          </p>
          <div className="flex items-center gap-2">
            <input
              readOnly
              value={me.referral_url}
              dir="ltr"
              className="flex-1 min-w-0 bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-[10px] font-mono text-slate-600 outline-none"
            />
            <button
              type="button"
              onClick={() => void shareReferral()}
              className="shrink-0 px-3 py-2 rounded-xl bg-brand-primary text-white text-[11px] font-bold cursor-pointer border-none flex items-center gap-1"
            >
              {referralCopied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
              {referralCopied ? 'کپی شد' : 'ارسال'}
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <MiniStat label="در انتظار" value={me.referrals.pending} />
            <MiniStat label="تأییدشده" value={me.referrals.qualified} />
            <MiniStat label="پاداش‌گرفته" value={me.referrals.rewarded} />
          </div>
        </div>
      </section>

      <section className="space-y-2">
        <h4 className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
          <Cake className="w-4 h-4 text-orange-600" /> تولد و پیامک
        </h4>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
          <div className="flex items-end gap-2">
            <label className="flex-1 text-[10px] font-bold text-slate-600 space-y-1 block">
              تاریخ تولد (میلادی)
              <input
                type="date"
                value={birthDate}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(event) => setBirthDate(event.target.value)}
                disabled={Boolean(me.birth_date)}
                className="w-full bg-slate-50 border border-slate-200 disabled:text-slate-400 rounded-xl px-2.5 py-2 text-xs outline-none"
              />
            </label>
            {!me.birth_date && (
              <button
                type="button"
                onClick={() => void handleBirthDate()}
                disabled={busy || !birthDate}
                className="px-3 py-2 rounded-xl bg-slate-900 text-white text-[11px] font-bold cursor-pointer border-none disabled:opacity-50"
              >
                ثبت
              </button>
            )}
          </div>
          <label className="flex items-start gap-2 text-[11px] text-slate-600 leading-relaxed cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(
                marketingConsentDocument
                && me.sms_marketing.consent_at !== null
                && me.sms_marketing.opt_out_at === null
                && me.sms_marketing.consent_document_version === marketingConsentDocument.version
              )}
              onChange={(event) => void handleConsent(event.target.checked)}
              disabled={busy || !marketingConsentDocument}
              className="mt-0.5 accent-orange-600"
            />
            <span>
              می‌خواهم پیام‌های مناسبتی و پیشنهادهای باشگاه را با پیامک دریافت کنم. هر زمان بخواهم می‌توانم لغو کنم.
            </span>
          </label>
          {marketingConsentDocument ? (
            <details className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-[10px] text-slate-600 leading-relaxed">
              <summary className="font-extrabold cursor-pointer">
                مشاهده متن رضایت‌نامه «{marketingConsentDocument.title}» · نسخه {marketingConsentDocument.version.toLocaleString('fa-IR')}
              </summary>
              <p className="mt-2 whitespace-pre-wrap">{marketingConsentDocument.body}</p>
            </details>
          ) : (
            <p className="text-[10px] text-amber-700">متن رسمی رضایت پیامک فعلاً در دسترس نیست؛ تا زمان انتشار آن امکان فعال‌سازی پیامک وجود ندارد.</p>
          )}
          {marketingConsentDocument
            && me.sms_marketing.consent_at !== null
            && me.sms_marketing.opt_out_at === null
            && me.sms_marketing.consent_document_version !== marketingConsentDocument.version && (
              <p className="text-[10px] text-amber-700 font-bold">نسخه جدید رضایت‌نامه منتشر شده است؛ برای ادامه دریافت پیامک باید نسخه فعلی را دوباره تأیید کنی.</p>
            )}
          {me.sms_marketing.opt_out_at && (
            <p className="text-[10px] text-slate-400">پیامک بازاریابی برای حساب تو غیرفعال است.</p>
          )}
        </div>
      </section>

      <p className="text-[10px] text-slate-400 leading-relaxed text-center pb-2">
        کد ووچر شخصی است و فقط یک‌بار قابل استفاده است. کد را در مرحلهٔ پرداخت در قسمت تخفیف وارد کن.
      </p>
    </div>
  );
};

const VoucherRow: React.FC<{ voucher: ClubVoucherPayload; copied: boolean; onCopy: () => void }> = ({ voucher, copied, onCopy }) => {
  const active = voucher.status === 'issued';
  return (
    <div
      className={`rounded-2xl border p-3 flex items-center justify-between gap-3 ${
        active ? 'border-orange-200 bg-orange-50/50' : 'border-slate-200 bg-slate-50 opacity-70'
      }`}
    >
      <div className="min-w-0 space-y-0.5">
        <p className="text-[11px] font-black text-slate-800">{clubVoucherSourceLabel(voucher.source)}</p>
        <p className="text-[10px] text-slate-500 font-mono" dir="ltr">{voucher.code}</p>
        <p className="text-[9px] text-slate-400">
          {clubVoucherStatusLabel(voucher.status)}
          {active ? ` · ${formatClubCountdown(voucher.expires_at)}` : ''}
        </p>
      </div>
      {active ? (
        <button
          type="button"
          onClick={onCopy}
          className="shrink-0 px-2.5 py-1.5 rounded-lg bg-white border border-orange-200 text-orange-700 text-[10px] font-bold cursor-pointer flex items-center gap-1"
        >
          {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          {copied ? 'کپی شد' : 'کپی'}
        </button>
      ) : (
        <span className="text-[9px] text-slate-400 shrink-0">{clubVoucherStatusLabel(voucher.status)}</span>
      )}
    </div>
  );
};

const MiniStat: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div className="bg-white border border-slate-200 rounded-xl py-2">
    <p className="text-sm font-black text-slate-800 font-mono">{value.toLocaleString('fa-IR')}</p>
    <p className="text-[9px] text-slate-400 font-bold">{label}</p>
  </div>
);
