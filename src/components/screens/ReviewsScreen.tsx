import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { DEFAULT_REVIEW_PRESETS, SUBJECT_COLORS } from '../../data/seedData';
import { useStudy } from '../../store/StudyContext';
import {
  formatCountdownFa,
  formatJalaliShort,
  getTodayISO,
  toPersianDigits,
} from '../../utils/jalali';
import { EmptyState } from '../common/EmptyState';
import { ModalSheet } from '../common/ModalSheet';

export const ReviewsScreen: React.FC = () => {
  const { data, goBack, navigate, completeReviewStep, scheduleReview } = useStudy();
  const pd = data.settings.usePersianDigits;
  const today = getTodayISO();

  const [filter, setFilter] = useState<'due' | 'upcoming' | 'completed'>('due');
  const [addOpen, setAddOpen] = useState(false);
  const [selectedTopicId, setSelectedTopicId] = useState(data.topics[0]?.id || '');
  const [intervalsInput, setIntervalsInput] = useState('1, 3, 7, 14, 30');
  const [startImmediate, setStartImmediate] = useState(true);

  const overdueOrToday = useMemo(
    () =>
      data.reviews
        .filter((r) => r.status === 'active' && r.nextDueDate <= today)
        .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate)),
    [data.reviews, today]
  );

  const upcoming = useMemo(
    () =>
      data.reviews
        .filter((r) => r.status === 'active' && r.nextDueDate > today)
        .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate)),
    [data.reviews, today]
  );

  const completed = useMemo(
    () => data.reviews.filter((r) => r.status === 'completed'),
    [data.reviews]
  );

  const activeList =
    filter === 'due' ? overdueOrToday : filter === 'upcoming' ? upcoming : completed;

  const handleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    const topic = data.topics.find((t) => t.id === selectedTopicId);
    if (!topic) return;
    const parsed = intervalsInput
      .split(/[،,\s]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);
    scheduleReview({
      topicId: topic.id,
      subjectId: topic.subjectId,
      intervals: parsed.length > 0 ? parsed : [1, 3, 7, 14],
      startInDays: startImmediate ? 0 : undefined,
    });
    setAddOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={goBack}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="بازگشت"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
              مرکز مرور فاصله‌دار
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {toPersianDigits(overdueOrToday.length, pd)} مرور موعد رسیده · {toPersianDigits(upcoming.length, pd)} مرور پیش‌رو
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setSelectedTopicId(data.topics[0]?.id || '');
            setAddOpen(true);
          }}
          disabled={data.topics.length === 0}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-4 py-2.5 text-xs font-semibold min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          <span>زمان‌بندی مرور</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
        {[
          { id: 'due' as const, label: `امروز و عقب‌افتاده (${toPersianDigits(overdueOrToday.length, pd)})` },
          { id: 'upcoming' as const, label: `پیش‌رو (${toPersianDigits(upcoming.length, pd)})` },
          { id: 'completed' as const, label: `تکمیل‌شده (${toPersianDigits(completed.length, pd)})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
              filter === t.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeList.length === 0 ? (
        <EmptyState
          icon={<RefreshCw className="w-6 h-6" />}
          title={
            filter === 'due'
              ? 'مرور موعد رسیده‌ای ندارید'
              : filter === 'upcoming'
                ? 'مروری در روزهای آینده زمان‌بندی نشده'
                : 'هنوز دوره مروری کامل نشده است'
          }
          description="برای هر مبحث از درس‌های خود فواصل مرور دلخواه (مثل ۱، ۳، ۷، ۱۴ و ۳۰ روز) تنظیم کنید."
          actionLabel={data.topics.length > 0 ? 'زمان‌بندی مرور جدید' : 'افزودن درس و مبحث'}
          onAction={() =>
            data.topics.length > 0 ? setAddOpen(true) : navigate({ name: 'subjects' })
          }
        />
      ) : (
        <div className="space-y-3">
          {activeList.map((rev) => {
            const topic = data.topics.find((t) => t.id === rev.topicId);
            const sub = data.subjects.find((s) => s.id === rev.subjectId);
            const c = sub ? SUBJECT_COLORS[sub.colorId] : null;
            const cd = formatCountdownFa(rev.nextDueDate, pd);

            return (
              <div
                key={rev.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => navigate({ name: 'review-detail', reviewId: rev.id })}
                  className="text-right flex-1 min-w-0 space-y-1"
                >
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                      {topic?.title || 'مبحث'}
                    </h2>
                    {rev.status === 'active' && (
                      <>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                        <span
                          className={`text-xs font-bold tabular-nums ${
                            cd.urgency === 'overdue'
                              ? 'text-rose-600 dark:text-rose-400'
                              : cd.urgency === 'today'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-indigo-600 dark:text-indigo-400'
                          }`}
                        >
                          {cd.label}
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span style={{ color: c?.hex }}>{sub?.name || 'درس'}</span> · مرحله {toPersianDigits(Math.min(rev.currentStep + 1, rev.intervals.length), pd)} از {toPersianDigits(rev.intervals.length, pd)} · سررسید: {formatJalaliShort(rev.nextDueDate, pd)}
                  </p>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                    فواصل: {rev.intervals.map((d) => toPersianDigits(d, pd)).join('، ')} روز
                  </p>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  {rev.status === 'active' && (
                    <button
                      type="button"
                      onClick={() => completeReviewStep(rev.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-semibold min-h-[42px]"
                    >
                      <Check className="w-4 h-4" />
                      <span>انجام مرور</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate({ name: 'review-detail', reviewId: rev.id })}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[42px]"
                  >
                    جزئیات
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Schedule New Review Modal */}
      <ModalSheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="زمان‌بندی مرور جدید"
        footer={
          <>
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 min-h-[44px]"
            >
              انصراف
            </button>
            <button
              type="submit"
              form="new-review-form"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold min-h-[44px]"
            >
              ثبت مرور
            </button>
          </>
        }
      >
        <form id="new-review-form" onSubmit={handleSchedule} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="rev-topic" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              انتخاب مبحث
            </label>
            <select
              id="rev-topic"
              value={selectedTopicId}
              onChange={(e) => setSelectedTopicId(e.target.value)}
              className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
            >
              {data.topics.map((t) => {
                const sub = data.subjects.find((s) => s.id === t.subjectId);
                return (
                  <option key={t.id} value={t.id}>
                    {sub?.name ? `${sub.name} — ` : ''}{t.title}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              الگوهای پیشنهادی فاصله مرور
            </span>
            <div className="space-y-1.5">
              {DEFAULT_REVIEW_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setIntervalsInput(p.intervals.join(', '))}
                  className="w-full text-right px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-500 text-xs font-medium min-h-[42px]"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="rev-custom-int" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              فواصل دلخواه (به روز، با کاما جدا کنید)
            </label>
            <input
              id="rev-custom-int"
              type="text"
              dir="ltr"
              value={intervalsInput}
              onChange={(e) => setIntervalsInput(e.target.value)}
              className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-left"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer min-h-[36px]">
            <input
              type="checkbox"
              checked={startImmediate}
              onChange={(e) => setStartImmediate(e.target.checked)}
              className="w-4 h-4 rounded accent-indigo-600"
            />
            <span>اولین نوبت مرور همین امروز باشد</span>
          </label>
        </form>
      </ModalSheet>
    </div>
  );
};
