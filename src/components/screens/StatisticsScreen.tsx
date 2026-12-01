import React, { useMemo, useState } from 'react';
import { ArrowRight, BarChart3, CheckCircle2, Clock, History } from 'lucide-react';
import { SUBJECT_COLORS } from '../../data/seedData';
import { useStudy } from '../../store/StudyContext';
import {
  PERSIAN_WEEKDAYS_SHORT,
  addDaysISO,
  formatDurationFa,
  formatJalaliShort,
  getPersianWeekdayIndex,
  getTodayISO,
  toPersianDigits,
} from '../../utils/jalali';

export const StatisticsScreen: React.FC = () => {
  const { data, goBack, navigate } = useStudy();
  const pd = data.settings.usePersianDigits;
  const today = getTodayISO();

  const [range, setRange] = useState<'week' | 'month'>('week');

  const totalMinutes = useMemo(
    () => data.sessions.reduce((acc, s) => acc + s.durationMinutes, 0),
    [data.sessions]
  );

  // Active study days for realistic daily average
  const avgDailyMinutes = useMemo(() => {
    const windowDays = range === 'week' ? 7 : 30;
    const start = addDaysISO(today, -(windowDays - 1));
    const windowTotal = data.sessions
      .filter((s) => s.date >= start && s.date <= today)
      .reduce((acc, s) => acc + s.durationMinutes, 0);
    return Math.round(windowTotal / windowDays);
  }, [data.sessions, range, today]);

  const chartSeries = useMemo(() => {
    if (range === 'week') {
      return Array.from({ length: 7 }, (_, idx) => {
        const offset = idx - 6;
        const iso = addDaysISO(today, offset);
        const mins = data.sessions
          .filter((s) => s.date === iso)
          .reduce((sum, s) => sum + s.durationMinutes, 0);
        return {
          key: iso,
          label: PERSIAN_WEEKDAYS_SHORT[getPersianWeekdayIndex(iso)],
          tooltip: `${formatJalaliShort(iso, pd)}: ${formatDurationFa(mins, pd)}`,
          minutes: mins,
        };
      });
    }
    // 30-day range grouped in 10 buckets of 3 days or 4 weeks — let's show 15 recent days or 4 weekly buckets for clean mobile legibility, or 30 bars!
    return Array.from({ length: 14 }, (_, idx) => {
      const offset = idx - 13;
      const iso = addDaysISO(today, offset);
      const mins = data.sessions
        .filter((s) => s.date === iso)
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      return {
        key: iso,
        label: idx % 2 === 0 ? formatJalaliShort(iso, pd).split(' ')[0] : '',
        tooltip: `${formatJalaliShort(iso, pd)}: ${formatDurationFa(mins, pd)}`,
        minutes: mins,
      };
    });
  }, [data.sessions, range, today, pd]);

  const maxMinutes = Math.max(60, ...chartSeries.map((c) => c.minutes));

  const studyBySubject = useMemo(() => {
    return data.subjects
      .map((sub) => {
        const mins = data.sessions
          .filter((s) => s.subjectId === sub.id)
          .reduce((sum, s) => sum + s.durationMinutes, 0);
        const subTopics = data.topics.filter((t) => t.subjectId === sub.id);
        const done = subTopics.filter((t) => t.status === 'completed').length;
        const completionPct =
          subTopics.length > 0 ? Math.round((done / subTopics.length) * 100) : 0;
        return { subject: sub, mins, completionPct, totalTopics: subTopics.length, done };
      })
      .sort((a, b) => b.mins - a.mins);
  }, [data.subjects, data.sessions, data.topics]);

  const completedTasks = data.tasks.filter((t) => t.completed).length;
  const pendingTasks = data.tasks.filter((t) => !t.completed).length;
  const totalTasks = data.tasks.length;
  const taskCompletionPct =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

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
              آمار و عملکرد مطالعه
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              تحلیل زمان مطالعه، پیشرفت درس‌ها و وضعیت کارها
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate({ name: 'study-history' })}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 min-h-[40px]"
        >
          <History className="w-4 h-4" />
          <span>تاریخچه جلسات</span>
        </button>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">مجموع کل مطالعه</p>
            <p className="mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
              {formatDurationFa(totalMinutes, pd)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 dark:bg-indigo-400/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              میانگین روزانه ({range === 'week' ? '۷ روز' : '۳۰ روز'})
            </p>
            <p className="mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
              {formatDurationFa(avgDailyMinutes, pd)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 dark:bg-blue-400/15 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <BarChart3 className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">کارهای انجام‌شده در مقابل مانده</p>
            <p className="mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
              {toPersianDigits(completedTasks, pd)} / {toPersianDigits(pendingTasks, pd)}{' '}
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                ({toPersianDigits(taskCompletionPct, pd)}٪)
              </span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 dark:bg-emerald-400/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Study Time Bar Chart */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              نمودار زمان مطالعه
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              بر حسب دقیقه مطالعه ثبت‌شده در روز
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setRange('week')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold min-h-[34px] ${
                range === 'week'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              هفتگی (۷ روز)
            </button>
            <button
              type="button"
              onClick={() => setRange('month')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold min-h-[34px] ${
                range === 'month'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              دو هفته اخیر
            </button>
          </div>
        </div>

        <div
          className="grid gap-1.5 sm:gap-2 items-end h-44 pt-4"
          style={{ gridTemplateColumns: `repeat(${chartSeries.length}, minmax(0, 1fr))` }}
        >
          {chartSeries.map((bar) => {
            const hPct = Math.max(5, Math.round((bar.minutes / maxMinutes) * 100));
            return (
              <div
                key={bar.key}
                title={bar.tooltip}
                className="flex flex-col items-center gap-1.5 h-full justify-end group"
              >
                <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {bar.minutes > 0 ? toPersianDigits(bar.minutes, pd) : ''}
                </span>
                <div className="w-full max-w-[34px] flex-1 flex items-end">
                  <div
                    style={{ height: `${hPct}%` }}
                    className={`w-full rounded-t-lg transition-all ${
                      bar.key === today
                        ? 'bg-indigo-600 dark:bg-indigo-500'
                        : bar.minutes > 0
                          ? 'bg-indigo-300 dark:bg-indigo-700 group-hover:bg-indigo-500'
                          : 'bg-slate-100 dark:bg-slate-800'
                    }`}
                  />
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 h-4 tabular-nums">
                  {bar.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Study Time by Subject & Completion Percentages */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            سهم مطالعه به تفکیک درس
          </h2>
          {studyBySubject.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              هنوز درسی ثبت نشده است.
            </p>
          ) : (
            <div className="space-y-3.5">
              {studyBySubject.map(({ subject, mins }) => {
                const c = SUBJECT_COLORS[subject.colorId];
                const sharePct = totalMinutes > 0 ? Math.round((mins / totalMinutes) * 100) : 0;
                return (
                  <div key={subject.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {subject.name}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                        {formatDurationFa(mins, pd)} ({toPersianDigits(sharePct, pd)}٪)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        style={{ width: `${sharePct}%`, backgroundColor: c.hex }}
                        className="h-full rounded-full"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            درصد تکمیل سرفصل هر درس
          </h2>
          {studyBySubject.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              هنوز درسی ثبت نشده است.
            </p>
          ) : (
            <div className="space-y-3.5">
              {studyBySubject.map(({ subject, completionPct, done, totalTopics }) => {
                const c = SUBJECT_COLORS[subject.colorId];
                return (
                  <div key={subject.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {subject.name}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                        {toPersianDigits(done, pd)} از {toPersianDigits(totalTopics, pd)} ({toPersianDigits(completionPct, pd)}٪)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        style={{ width: `${completionPct}%`, backgroundColor: c.hex }}
                        className="h-full rounded-full"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
