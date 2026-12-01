import React, { useMemo, useState } from 'react';
import { ArrowRight, Clock, Trash2 } from 'lucide-react';
import { SUBJECT_COLORS } from '../../data/seedData';
import { useStudy } from '../../store/StudyContext';
import { StudySession } from '../../types/study';
import {
  addDaysISO,
  formatDurationFa,
  formatJalaliDate,
  formatTimePersian,
  getTodayISO,
  toPersianDigits,
} from '../../utils/jalali';
import { EmptyState } from '../common/EmptyState';
import { ConfirmDialog } from '../common/ModalSheet';

export const StudyHistoryScreen: React.FC = () => {
  const { data, goBack, deleteSession, navigate } = useStudy();
  const pd = data.settings.usePersianDigits;
  const today = getTodayISO();
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState<StudySession | null>(null);

  const filtered = useMemo(() => {
    return data.sessions
      .filter((s) => subjectFilter === 'all' || s.subjectId === subjectFilter)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  }, [data.sessions, subjectFilter]);

  const todayTotal = useMemo(
    () =>
      filtered
        .filter((s) => s.date === today)
        .reduce((acc, s) => acc + s.durationMinutes, 0),
    [filtered, today]
  );

  const weekStart = addDaysISO(today, -6);
  const weekTotal = useMemo(
    () =>
      filtered
        .filter((s) => s.date >= weekStart && s.date <= today)
        .reduce((acc, s) => acc + s.durationMinutes, 0),
    [filtered, weekStart, today]
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={goBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 min-h-[40px]"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت</span>
        </button>
        <h1 className="text-lg font-extrabold text-slate-900 dark:text-slate-50">
          تاریخچه جلسات مطالعه
        </h1>
        <div className="w-12" />
      </div>

      {/* Summary & Subject Filter */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">مجموع امروز</p>
          <p className="mt-1 text-base font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatDurationFa(todayTotal, pd)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">مجموع ۷ روز اخیر</p>
          <p className="mt-1 text-base font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatDurationFa(weekTotal, pd)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center">
          <select
            aria-label="فیلتر درس"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-medium text-slate-800 dark:text-slate-100"
          >
            <option value="all">همه درس‌ها ({toPersianDigits(data.sessions.length, pd)} جلسه)</option>
            {data.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Clock className="w-6 h-6" />}
          title="جلسه مطالعه‌ای ثبت نشده است"
          description="با شروع تایمر تمرکز، جلسات مطالعه شما به‌صورت خودکار در اینجا ذخیره می‌شوند."
          actionLabel="شروع جلسه تمرکز"
          onAction={() => navigate({ name: 'focus' })}
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
          {filtered.map((ses) => {
            const sub = data.subjects.find((s) => s.id === ses.subjectId);
            const topic = data.topics.find((t) => t.id === ses.topicId);
            const c = sub ? SUBJECT_COLORS[sub.colorId] : null;
            return (
              <div
                key={ses.id}
                className="p-4 flex items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100" style={{ color: c?.hex }}>
                      {sub?.name || 'مطالعه عمومی'}
                    </span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                      {formatDurationFa(ses.durationMinutes, pd)}
                    </span>
                  </div>
                  {topic && (
                    <p className="text-xs text-slate-700 dark:text-slate-300">
                      مبحث: {topic.title}
                    </p>
                  )}
                  {ses.note && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-5">
                      {ses.note}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                    {formatJalaliDate(ses.date, pd)} · {formatTimePersian(ses.startedAt, pd)} تا {formatTimePersian(ses.endedAt, pd)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setDeleteTarget(ses)}
                  aria-label="حذف جلسه"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteSession(deleteTarget.id);
        }}
        title="حذف جلسه مطالعه"
        description="آیا از حذف این رکورد مطالعه مطمئن هستید؟ زمان این جلسه از آمار کل کسر خواهد شد."
      />
    </div>
  );
};
