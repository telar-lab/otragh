import React, { useEffect, useState } from 'react';
import { Check, Copy, Gift, Loader2, QrCode, Sparkles, Users } from 'lucide-react';
import { User } from '../../types';
import { enrollInClub, fetchClubConfig, fetchClubQr, type ClubConfig, type ClubEnrollmentResult, type ClubQrPayload } from '../../api/club';
import { clubMinSubtotalLabel, clubOfferSummary, formatClubCountdown } from '../../club';
import logoImage from '../../assets/images/otragh.jpg';

interface ClubLandingPageProps {
  token: string;
  currentUser: User | null;
  onLogin: () => void;
  onGoMenu: () => void;
}

export const ClubLandingPage: React.FC<ClubLandingPageProps> = ({ token, currentUser, onLogin, onGoMenu }) => {
  const [config, setConfig] = useState<ClubConfig | null>(null);
  const [qr, setQr] = useState<ClubQrPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ClubEnrollmentResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchClubConfig()
      .then(async (cfg) => {
        if (cancelled) return;
        setConfig(cfg);
        if (!cfg.enabled) return;
        try {
          const found = await fetchClubQr(token);
          if (!cancelled) setQr(found);
        } catch {
          // Not a printed QR token: /c/{token} doubles as the personal referral link.
          if (!cancelled) setQr(null);
        }
      })
      .catch(() => {
        if (!cancelled) setError('ارتباط با سرور برقرار نشد. دوباره تلاش کن.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleEnroll = async () => {
    if (!currentUser) {
      onLogin();
      return;
    }
    setEnrolling(true);
    setError(null);
    try {
      const data = await enrollInClub({
        qr_token: qr ? token : null,
        ref_token: qr ? null : token,
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'فعال‌سازی هدیه انجام نشد.');
    } finally {
      setEnrolling(false);
    }
  };

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard failures
    }
  };

  const welcome = qr?.welcome ?? config?.welcome ?? null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 via-white to-slate-50" dir="rtl">
      <div className="max-w-lg mx-auto px-4 py-8 space-y-5">
        <div className="flex items-center gap-3">
          <img src={logoImage} alt="اتراق" className="w-12 h-12 rounded-2xl object-cover border border-orange-200" />
          <div>
            <p className="text-[11px] font-bold text-orange-600">باشگاه مشتریان اتراق</p>
            <h1 className="text-lg font-black text-slate-900">خوش آمدی 🎉</h1>
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> در حال بارگذاری…
          </div>
        ) : !config?.enabled ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-2">
            <QrCode className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-black text-slate-800">باشگاه مشتریان فعلاً فعال نیست</p>
            <p className="text-xs text-slate-500">می‌توانی همین حالا از منو سفارش بدهی.</p>
            <button
              type="button"
              onClick={onGoMenu}
              className="mt-2 px-4 py-2.5 bg-brand-primary hover:bg-brand-primary/95 text-white rounded-xl text-xs font-bold cursor-pointer border-none"
            >
              مشاهده منو
            </button>
          </div>
        ) : result ? (
          <div className="bg-white rounded-3xl border border-emerald-200 shadow-sm p-6 space-y-4 text-center">
            <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <Check className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">
                {result.voucher ? 'هدیه‌ات فعال شد!' : 'عضویتت ثبت شد'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {result.voucher
                  ? 'کد زیر فقط برای خودت است و یک‌بار قابل استفاده است.'
                  : 'هدیه خوش‌آمد قبلاً برای تو صادر شده بود.'}
              </p>
            </div>

            {result.voucher && (
              <div className="rounded-2xl border-2 border-dashed border-orange-300 bg-orange-50/60 p-4 space-y-2">
                <p className="text-[11px] font-bold text-orange-700">{clubOfferSummary(welcome)}</p>
                <p className="text-2xl font-black tracking-widest text-slate-900 font-mono" dir="ltr">
                  {result.voucher.code}
                </p>
                <p className="text-[10px] text-slate-500">{formatClubCountdown(result.voucher.expires_at)}</p>
                {welcome?.min_subtotal ? (
                  <p className="text-[10px] text-slate-500">{clubMinSubtotalLabel(welcome)}</p>
                ) : null}
                <button
                  type="button"
                  onClick={() => void copyCode(result.voucher!.code)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-orange-200 text-orange-700 text-[11px] font-bold cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'کپی شد' : 'کپی کد'}
                </button>
              </div>
            )}

            {result.table_number && (
              <p className="text-xs font-bold text-slate-600">میز شمارهٔ {result.table_number}</p>
            )}

            <button
              type="button"
              onClick={onGoMenu}
              className="w-full py-3 bg-brand-primary hover:bg-brand-primary/95 text-white rounded-xl text-sm font-black cursor-pointer border-none"
            >
              شروع سفارش از منو
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="bg-gradient-to-l from-orange-500 to-rose-500 text-white p-6 space-y-2">
              <div className="flex items-center gap-2 text-white/90 text-[11px] font-bold">
                {qr ? <QrCode className="w-4 h-4" /> : <Users className="w-4 h-4" />}
                {qr ? `اسکن ${qr.kind === 'table' ? 'میز' : 'باشگاه'}` : 'دعوت دوست'}
                {qr?.table_number ? ` · میز ${qr.table_number}` : ''}
              </div>
              <h2 className="text-xl font-black leading-snug">
                {welcome ? welcome.title : 'به باشگاه مشتریان اتراق بپیوند'}
              </h2>
              <p className="text-xs text-white/85 leading-relaxed">
                {welcome?.description ?? 'با عضویت در باشگاه، هدیه خوش‌آمد و پیشنهادهای ویژه دریافت می‌کنی.'}
              </p>
            </div>

            <div className="p-6 space-y-4">
              <div className="rounded-2xl bg-orange-50 border border-orange-100 p-4 flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-orange-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-black text-slate-900">{clubOfferSummary(welcome) || 'هدیه ویژه عضویت'}</p>
                  <p className="text-[11px] text-slate-600">{clubMinSubtotalLabel(welcome)}</p>
                </div>
              </div>

              {error && <p className="text-xs text-rose-600 font-bold">{error}</p>}

              <button
                type="button"
                onClick={() => void handleEnroll()}
                disabled={enrolling}
                className="w-full py-3 bg-brand-primary hover:bg-brand-primary/95 disabled:opacity-60 text-white rounded-xl text-sm font-black cursor-pointer border-none flex items-center justify-center gap-2"
              >
                {enrolling ? <Loader2 className="w-4 h-4 animate-spin" /> : <Gift className="w-4 h-4" />}
                {currentUser ? 'فعال‌سازی هدیه و شروع سفارش' : 'ورود / ثبت‌نام و دریافت هدیه'}
              </button>
              <p className="text-[10px] text-slate-400 text-center leading-relaxed">
                با فعال‌سازی، فقط در صورت تیک رضایت پیامک، پیام‌های مناسبتی دریافت می‌کنی.
              </p>
              <button
                type="button"
                onClick={onGoMenu}
                className="w-full py-2 text-slate-500 text-xs font-bold bg-transparent border-none cursor-pointer"
              >
                فعلاً فقط منو را ببین
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
