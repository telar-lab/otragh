import React, { useEffect, useState } from 'react';
import { Check, ExternalLink, Loader2, Star } from 'lucide-react';
import {
  fetchClubReview,
  markClubGoogleRedirect,
  submitClubReview,
  type ClubReviewPayload,
  type ClubReviewSubmitResult,
} from '../../api/club';
import logoImage from '../../assets/images/otragh.jpg';

interface ClubReviewPageProps {
  token: string;
  onGoMenu: () => void;
}

export const ClubReviewPage: React.FC<ClubReviewPageProps> = ({ token, onGoMenu }) => {
  const [loading, setLoading] = useState(true);
  const [review, setReview] = useState<ClubReviewPayload | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<ClubReviewSubmitResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchClubReview(token)
      .then((data) => {
        setReview(data);
        if (data.rating) {
          setRating(data.rating);
          setResult({
            status: data.status,
            rating: data.rating,
            google_review_url: data.google_review_url,
            redirect_recommended: data.redirect_recommended,
          });
        }
      })
      .catch(() => setError('این لینک نظرخواهی معتبر نیست یا منقضی شده است.'))
      .finally(() => setLoading(false));
  }, [token]);

  const handleSubmit = async () => {
    if (rating < 1) {
      setError('لطفاً یک امتیاز انتخاب کن.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      setResult(await submitClubReview(token, rating, comment));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت نظر انجام نشد.');
    } finally {
      setSubmitting(false);
    }
  };

  const openGoogle = async () => {
    if (!result?.google_review_url) return;
    try {
      await markClubGoogleRedirect(token);
    } catch {
      // Tracking failure must never block the guest from leaving a review.
    }
    window.open(result.google_review_url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 via-white to-slate-50" dir="rtl">
      <div className="max-w-md mx-auto px-4 py-8 space-y-5">
        <div className="flex items-center gap-3">
          <img src={logoImage} alt="اتراق" className="w-11 h-11 rounded-2xl object-cover border border-orange-200" />
          <div>
            <p className="text-[11px] font-bold text-orange-600">اتراق ساری</p>
            <h1 className="text-base font-black text-slate-900">نظرت برای ما ارزشمند است</h1>
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> در حال بارگذاری…
          </div>
        ) : !review && error ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-3">
            <p className="text-sm font-black text-slate-800">{error}</p>
            <button
              type="button"
              onClick={onGoMenu}
              className="px-4 py-2.5 bg-brand-primary text-white rounded-xl text-xs font-bold cursor-pointer border-none"
            >
              بازگشت به منو
            </button>
          </div>
        ) : result ? (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4 text-center">
            <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <Check className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">ممنون که نظرت را گفتی</h2>
              <p className="text-xs text-slate-500 mt-1">
                {result.rating >= 4
                  ? 'خوشحالیم که تجربهٔ خوبی داشتی. اگر دوست داشتی، نظرت را در گوگل هم ثبت کن.'
                  : 'بازخوردت مستقیم به تیم ما رسید و پیگیری می‌کنیم.'}
              </p>
            </div>
            <div className="flex items-center justify-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`w-5 h-5 ${star <= result.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`}
                />
              ))}
            </div>
            {result.google_review_url && (
              <button
                type="button"
                onClick={() => void openGoogle()}
                className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-black cursor-pointer border-none flex items-center justify-center gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                ثبت نظر در گوگل‌مپ
              </button>
            )}
            <button
              type="button"
              onClick={onGoMenu}
              className="w-full py-2 text-slate-500 text-xs font-bold bg-transparent border-none cursor-pointer"
            >
              بازگشت به منو
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-5">
            <div className="space-y-1">
              <p className="text-xs text-slate-500 leading-relaxed">تجربهٔ سفارش اخیرت چطور بود؟</p>
            </div>
            <div className="flex items-center justify-center gap-2" dir="ltr">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={`${star} ستاره`}
                  onClick={() => setRating(star)}
                  className="p-1 bg-transparent border-none cursor-pointer"
                >
                  <Star className={`w-8 h-8 ${star <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`} />
                </button>
              ))}
            </div>
            <textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="اگر نکته‌ای هست بنویس (اختیاری)"
              className="w-full rounded-2xl border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 p-3 text-xs outline-none resize-none"
            />
            {error && <p className="text-xs text-rose-600 font-bold">{error}</p>}
            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={submitting}
              className="w-full py-3 bg-brand-primary hover:bg-brand-primary/95 disabled:opacity-60 text-white rounded-xl text-sm font-black cursor-pointer border-none flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              ثبت نظر
            </button>
            <p className="text-[10px] text-slate-400 text-center leading-relaxed">
              لینک نظر گوگل برای همهٔ مهمان‌ها در دسترس است؛ نظرت هرچه باشد، ثبت آن در گوگل آزاد است.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
