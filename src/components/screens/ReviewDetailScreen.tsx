import React, { useState } from 'react';
import { ArrowRight, Check, RefreshCw, Trash2 } from 'lucide-react';
import { SUBJECT_COLORS } from '../../data/seedData';
import { useStudy } from '../../store/StudyContext';
import {
  formatCountdownFa,
  formatJalaliFull,
  toPersianDigits,
} from '../../utils/jalali';
import { EmptyState } from '../common/EmptyState';
import { JalaliDatePicker } from '../common/JalaliDatePicker';
import { ConfirmDialog, ModalSheet } from '../common/ModalSheet';

interface ReviewDetailScreenProps {
  reviewId: string;
}

export const ReviewDetailScreen: React.FC<ReviewDetailScreenProps> = ({ reviewId }) => {
  const {
    data,
    goBack,
    navigate,
    completeReviewStep,
    rescheduleReview,
    updateReviewIntervals,
    deleteReview,
  } = useStudy();

  const pd = data.settings.usePersianDigits;
  const review = data.reviews.find((r) => r.id === reviewId);

  const [note, setNote] = useState('');
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [newDate, setNewDate] = useState(review?.nextDueDate || '');
  const [intervalsDraft, setIntervalsDraft] = useState(
    review ? review.intervals.join(', ') : ''
  );
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!review) {
    return (
      <EmptyState
        icon={<RefreshCw className="w-6 h-6" />}
        title="برنامه مرور یافت نشد"
        description="ممکن است این مرور حذف شده باشد."
        actionLabel="بازگشت به مرکز مرور"
        onAction={() => navigate({ name: 'reviews' })}
      />
    );
  }

  const topic = data.topics.find((t) => t.id === review.topicId);
  const subject = data.subjects.find((s) => s.id === review.subjectId);
  const c = subject ? SUBJECT_COLORS[subject.colorId] : null;
  const cd = formatCountdownFa(review.nextDueDate, pd);

  const handleSaveIntervals = () => {
    const parsed = intervalsDraft
      .split(/[،,\s]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);
    if (parsed.length > 0) {
      updateReviewIntervals(review.id, parsed);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={goBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 min-h-[40px]"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت</span>
        </button>

        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline min-h-[40px]"
        >
          <Trash2 className="w-4 h-4" />
          <span>حذف مرور</span>
        </button>
      </div>

      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-bold" style={{ color: c?.hex }}>
            {subject?.name || 'درس'}
          </p>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
            {topic?.title || 'مبحث'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {review.status === 'completed'
              ? 'تمامی مراحل مرور این دوره تکمیل شده‌اند'
              : `سررسید بعدی: ${formatJalaliFull(review.nextDueDate, pd)} (${cd.label})`}
          </p>
        </div>

        {/* Interval steps visualizer */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            مراحل چرخه مرور
          </p>
          <div className="flex flex-wrap gap-2">
            {review.intervals.map((days, idx) => {
              const done = idx < review.currentStep;
              const current = idx === review.currentStep && review.status === 'active';
              return (
                <div
                  key={`${days}-${idx}`}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border tabular-nums ${
                    done
                      ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                      : current
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  گام {toPersianDigits(idx + 1, pd)}: {toPersianDigits(days, pd)} روز
                </div>
              );
            })}
          </div>
        </div>

        {/* Complete review action */}
        {review.status === 'active' && (
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-4 space-y-3">
            <label htmlFor="rev-note" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              یادداشت این نوبت مرور (اختیاری)
            </label>
            <input
              id="rev-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثلاً نکات فراموش‌شده مرور و تثبیت شدند..."
              className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-sm"
            />
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  completeReviewStep(review.id, note.trim() || undefined);
                  setNote('');
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 px-4 text-xs sm:text-sm font-semibold min-h-[44px]"
              >
                <Check className="w-4 h-4" />
                <span>ثبت انجام این مرحله</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewDate(review.nextDueDate);
                  setRescheduleOpen(true);
                }}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 min-h-[44px]"
              >
                تغییر تاریخ سررسید
              </button>
            </div>
          </div>
        )}

        {/* Edit custom intervals */}
        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <label htmlFor="edit-intervals" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            تنظیم فواصل مرور (به روز)
          </label>
          <div className="flex gap-2">
            <input
              id="edit-intervals"
              type="text"
              dir="ltr"
              value={intervalsDraft}
              onChange={(e) => setIntervalsDraft(e.target.value)}
              className="flex-1 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-left"
            />
            <button
              type="button"
              onClick={handleSaveIntervals}
              className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold min-h-[40px]"
            >
              به‌روزرسانی فواصل
            </button>
          </div>
        </div>

        {/* History Timeline */}
        <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            تاریخچه مرورهای این مبحث
          </h2>
          {review.history.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              هنوز هیچ مروری برای این مبحث ثبت نشده است.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {review.history.map((h, i) => (
                <div key={h.id} className="py-2.5 space-y-0.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      نوبت {toPersianDigits(i + 1, pd)} · فاصله {toPersianDigits(h.intervalDays, pd)} روزه
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatJalaliFull(h.date, pd)}
                    </span>
                  </div>
                  {h.note && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">{h.note}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Reschedule Sheet */}
      <ModalSheet
        open={rescheduleOpen}
        onClose={() => setRescheduleOpen(false)}
        title="تغییر تاریخ سررسید مرور"
        footer={
          <>
            <button
              type="button"
              onClick={() => setRescheduleOpen(false)}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 min-h-[44px]"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={() => {
                if (newDate) rescheduleReview(review.id, newDate);
                setRescheduleOpen(false);
              }}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold min-h-[44px]"
            >
              ذخیره تاریخ
            </button>
          </>
        }
      >
        <JalaliDatePicker
          label="تاریخ جدید مرور"
          value={newDate}
          onChange={setNewDate}
          persianDigits={pd}
        />
      </ModalSheet>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          deleteReview(review.id);
          navigate({ name: 'reviews' });
        }}
        title="حذف برنامه مرور"
        description="آیا از حذف برنامه مرور این مبحث مطمئن هستید؟"
      />
    </div>
  );
};
