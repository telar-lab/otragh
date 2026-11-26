import React, { useState } from 'react';
import { Check, ExternalLink, Loader2, X } from 'lucide-react';
import { reviewAdminCardToCardSubmission, type CardToCardSubmissionRecord } from '../api/payments';
import { ApiError } from '../api/client';
import { formatPersianOrderDateTime } from '../utils';
import { formatMoney, type MoneyUnit } from '../utils/currency';

interface AdminCardToCardReviewPanelProps {
  submissions: CardToCardSubmissionRecord[];
  displayUnit: MoneyUnit;
  onRefresh: () => Promise<void>;
  onNotify?: (message: string, type: 'success' | 'error') => void;
}

const statusLabel: Record<CardToCardSubmissionRecord['status'], string> = {
  pending_review: 'در انتظار بررسی',
  approved: 'تأیید شده',
  rejected: 'رد شده',
  review_required: 'نیازمند بررسی',
  cancelled: 'لغو شده',
};

export const AdminCardToCardReviewPanel: React.FC<AdminCardToCardReviewPanelProps> = ({
  submissions,
  displayUnit,
  onRefresh,
  onNotify,
}) => {
  const [reasons, setReasons] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);

  const handleReview = async (submission: CardToCardSubmissionRecord, decision: 'approve' | 'reject') => {
    const reason = (reasons[submission.id] ?? '').trim();
    if (reason.length < 10) {
      onNotify?.('برای ثبت نتیجه بررسی، حداقل ۱۰ کاراکتر توضیح وارد کنید.', 'error');
      return;
    }

    setBusyId(submission.id);
    try {
      await reviewAdminCardToCardSubmission(submission.id, { decision, reason });
      onNotify?.(decision === 'approve' ? 'پرداخت کارت‌به‌کارت تأیید و فاکتور تسویه شد.' : 'درخواست کارت‌به‌کارت رد شد.', 'success');
      await onRefresh();
    } catch (error) {
      onNotify?.(error instanceof ApiError ? error.message : 'ثبت نتیجه بررسی ناموفق بود.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  if (submissions.length === 0) return null;

  return (
    <section className="border border-slate-200 rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h5 className="text-xs font-black text-slate-900">درخواست‌های کارت‌به‌کارت</h5>
        <span className="text-[10px] text-slate-500">{submissions.length} مورد</span>
      </div>

      {submissions.map((submission) => (
        <article key={submission.id} className="border border-slate-200 rounded-xl p-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-1">
              <p className="text-xs font-black text-slate-900">{formatMoney(submission.amount, displayUnit)}</p>
              <p className="text-[10px] text-slate-500">
                شناسه واریز: <span dir="ltr" className="font-mono">{submission.transfer_reference}</span>
              </p>
              <p className="text-[10px] text-slate-500">ثبت: {formatPersianOrderDateTime(submission.submitted_at)}</p>
            </div>
            <span className={`rounded-lg px-2 py-1 text-[10px] font-black ${submission.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : submission.status === 'rejected' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800'}`}>
              {statusLabel[submission.status]}
            </span>
          </div>

          <a
            href={submission.receipt_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-primary no-underline"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            مشاهده رسید واریز
          </a>

          {submission.status === 'pending_review' && (
            <div className="space-y-2">
              <label className="block text-[10px] font-bold text-slate-600">
                توضیح بررسی (الزامی)
                <textarea
                  value={reasons[submission.id] ?? ''}
                  onChange={(event) => setReasons((current) => ({ ...current, [submission.id]: event.target.value }))}
                  rows={2}
                  maxLength={500}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  placeholder="تطبیق رسید با گردش حساب و مبلغ فاکتور..."
                />
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busyId === submission.id}
                  onClick={() => void handleReview(submission, 'approve')}
                  className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-black text-white disabled:opacity-50 inline-flex items-center justify-center gap-1"
                >
                  {busyId === submission.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  تأیید و تسویه
                </button>
                <button
                  type="button"
                  disabled={busyId === submission.id}
                  onClick={() => void handleReview(submission, 'reject')}
                  className="flex-1 rounded-lg bg-rose-600 px-3 py-2 text-xs font-black text-white disabled:opacity-50 inline-flex items-center justify-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  رد درخواست
                </button>
              </div>
            </div>
          )}

          {submission.review_reason && (
            <p className="text-[10px] text-slate-600 border-t border-slate-100 pt-2">
              توضیح بررسی: {submission.review_reason}
            </p>
          )}
        </article>
      ))}
    </section>
  );
};
