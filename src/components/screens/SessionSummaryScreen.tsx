import React, { useState } from 'react';
import { CheckCircle2, RefreshCw, RotateCcw } from 'lucide-react';
import { SUBJECT_COLORS } from '../../data/seedData';
import { useStudy } from '../../store/StudyContext';
import { formatDurationFa, formatJalaliFull, formatTimePersian } from '../../utils/jalali';
import { EmptyState } from '../common/EmptyState';

interface SessionSummaryScreenProps {
  sessionId: string;
}

export const SessionSummaryScreen: React.FC<SessionSummaryScreenProps> = ({ sessionId }) => {
  const { data, updateSessionNote, navigate, scheduleReview } = useStudy();
  const pd = data.settings.usePersianDigits;
  const session = data.sessions.find((s) => s.id === sessionId);
  const [note, setNote] = useState(session?.note || '');
  const [reviewAdded, setReviewAdded] = useState(false);

  if (!session) {
    return (
      <EmptyState
        icon={<CheckCircle2 className="w-6 h-6" />}
        title="جلسه یافت نشد"
        description="اطلاعات این جلسه در تاریخچه موجود نیست."
        actionLabel="بازگشت به تایمر"
        onAction={() => navigate({ name: 'focus' })}
      />
    );
  }

  const subject = data.subjects.find((s) => s.id === session.subjectId);
  const topic = data.topics.find((t) => t.id === session.topicId);
  const c = subject ? SUBJECT_COLORS[subject.colorId] : null;

  const handleSaveNote = () => {
    updateSessionNote(session.id, note.trim());
  };

  const handleQuickReview = () => {
    if (!topic || !subject) return;
    scheduleReview({
      topicId: topic.id,
      subjectId: subject.id,
      intervals: [1, 3, 7, 14, 30],
    });
    setReviewAdded(true);
  };

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/12 dark:bg-emerald-400/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>

        <div className="space-y-1">
          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            جلسه مطالعه با موفقیت ثبت شد
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
            {formatDurationFa(session.durationMinutes, pd)}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {formatJalaliFull(session.date, pd)} · {formatTimePersian(session.startedAt, pd)} تا {formatTimePersian(session.endedAt, pd)}
          </p>
        </div>

        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-4 text-right space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">درس و مبحث</p>
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100" style={{ color: c?.hex }}>
            {subject?.name || 'مطالعه عمومی'}
          </p>
          {topic && (
            <p className="text-xs text-slate-600 dark:text-slate-300">
              مبحث: {topic.title}
            </p>
          )}
        </div>

        <div className="text-right space-y-2">
          <label htmlFor="ses-note" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            یادداشت جلسه (اختیاری)
          </label>
          <div className="flex gap-2">
            <input
              id="ses-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثلاً تعداد تست‌های حل‌شده یا نکات کلیدی..."
              className="flex-1 h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={handleSaveNote}
              className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold shrink-0 min-h-[44px]"
            >
              ذخیره
            </button>
          </div>
        </div>

        {topic && !reviewAdded && (
          <button
            type="button"
            onClick={handleQuickReview}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/70 dark:bg-violet-950/30 text-violet-700 dark:text-violet-300 py-3 text-xs font-semibold hover:bg-violet-100 dark:hover:bg-violet-950/50 min-h-[44px]"
          >
            <RefreshCw className="w-4 h-4" />
            <span>زمان‌بندی مرور فاصله‌دار برای «{topic.title}»</span>
          </button>
        )}

        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate({ name: 'focus' })}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white py-3 text-xs sm:text-sm font-semibold min-h-[46px]"
          >
            <RotateCcw className="w-4 h-4" />
            <span>بازگشت به تایمر</span>
          </button>
          <button
            type="button"
            onClick={() => navigate({ name: 'home' })}
            className="rounded-xl border border-slate-200 dark:border-slate-700 py-3 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[46px]"
          >
            رفتن به خانه
          </button>
        </div>
      </div>
    </div>
  );
};
