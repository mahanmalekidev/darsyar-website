import React, { useMemo } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock,
  Play,
  RefreshCw,
} from 'lucide-react';
import { SUBJECT_COLORS } from '../../data/seedData';
import { useStudy } from '../../store/StudyContext';
import {
  PERSIAN_WEEKDAYS_SHORT,
  addDaysISO,
  formatCountdownFa,
  formatDurationFa,
  formatJalaliFull,
  formatJalaliShort,
  getPersianWeekdayIndex,
  getTodayISO,
  toPersianDigits,
} from '../../utils/jalali';
import { SubjectIcon } from '../common/SubjectIcon';
import { EmptyState } from '../common/EmptyState';

export const DashboardScreen: React.FC = () => {
  const { data, timer, navigate, startFocusForSubject } = useStudy();
  const pd = data.settings.usePersianDigits;
  const today = getTodayISO();

  const todayMinutes = useMemo(
    () =>
      data.sessions
        .filter((s) => s.date === today)
        .reduce((acc, s) => acc + s.durationMinutes, 0),
    [data.sessions, today]
  );

  // Last 7 days study minutes
  const weekDays = useMemo(() => {
    const arr: { iso: string; shortDay: string; minutes: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const iso = addDaysISO(today, -i);
      const wdIdx = getPersianWeekdayIndex(iso);
      const minutes = data.sessions
        .filter((s) => s.date === iso)
        .reduce((acc, s) => acc + s.durationMinutes, 0);
      arr.push({ iso, shortDay: PERSIAN_WEEKDAYS_SHORT[wdIdx], minutes });
    }
    return arr;
  }, [data.sessions, today]);

  const weekMinutes = useMemo(
    () => weekDays.reduce((acc, d) => acc + d.minutes, 0),
    [weekDays]
  );

  const maxBarMinutes = Math.max(60, ...weekDays.map((d) => d.minutes));

  const completedTasksCount = data.tasks.filter((t) => t.completed).length;
  const pendingTasksCount = data.tasks.filter((t) => !t.completed).length;

  const upcomingExams = useMemo(
    () =>
      data.exams
        .filter((e) => !e.completed && e.date >= today)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 3),
    [data.exams, today]
  );

  const dueReviews = useMemo(
    () =>
      data.reviews
        .filter((r) => r.status === 'active' && r.nextDueDate <= today)
        .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate)),
    [data.reviews, today]
  );

  const subjectSummaries = useMemo(() => {
    return data.subjects.map((sub) => {
      const subTopics = data.topics.filter((t) => t.subjectId === sub.id);
      const completed = subTopics.filter((t) => t.status === 'completed').length;
      const inProgress = subTopics.filter((t) => t.status === 'in_progress').length;
      const pct = subTopics.length > 0 ? Math.round(((completed + inProgress * 0.4) / subTopics.length) * 100) : 0;
      const lastSession = data.sessions.find((s) => s.subjectId === sub.id);
      const totalMins = data.sessions
        .filter((s) => s.subjectId === sub.id)
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      return {
        subject: sub,
        totalTopics: subTopics.length,
        completedTopics: completed,
        pct: Math.min(100, pct),
        lastSessionDate: lastSession?.date,
        totalMins,
      };
    });
  }, [data.subjects, data.topics, data.sessions]);

  const recentSubjects = useMemo(() => {
    const seen = new Set<string>();
    const list: typeof subjectSummaries = [];
    for (const s of data.sessions) {
      if (!seen.has(s.subjectId)) {
        seen.add(s.subjectId);
        const found = subjectSummaries.find((x) => x.subject.id === s.subjectId);
        if (found) list.push(found);
      }
      if (list.length >= 3) break;
    }
    return list;
  }, [data.sessions, subjectSummaries]);

  // Overall syllabus progress
  const totalTopics = data.topics.length;
  const completedTopics = data.topics.filter((t) => t.status === 'completed').length;
  const overallProgressPct =
    totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  const dailyGoal = Math.max(30, data.settings.studyGoalDailyMinutes || 180);
  const dailyGoalPct = Math.min(100, Math.round((todayMinutes / dailyGoal) * 100));

  const ringRadius = 30;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCirc - (dailyGoalPct / 100) * ringCirc;

  return (
    <div className="space-y-6">
      {/* Greeting & Dominant Quick Focus Anchor */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 bg-gradient-to-bl from-indigo-600 via-indigo-600 to-blue-600 text-white p-5 sm:p-6 flex flex-col justify-between shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs text-indigo-100">
                {formatJalaliFull(today, pd)}
              </p>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                سلام {data.settings.studentName}
              </h1>
              <p className="text-xs sm:text-sm text-indigo-100/90 leading-6">
                {timer.status === 'running'
                  ? 'یک جلسه تمرکز هم‌اکنون در حال اجراست.'
                  : dueReviews.length > 0
                    ? `${toPersianDigits(dueReviews.length, pd)} مرور در انتظار و ${toPersianDigits(pendingTasksCount, pd)} کار باقی‌مانده دارید.`
                    : 'آماده ثبت یک جلسه تمرکز جدید هستید؟'}
              </p>
            </div>

            {/* Daily Goal SVG Ring */}
            <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 76 76">
                <circle
                  cx="38"
                  cy="38"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="6"
                />
                <circle
                  cx="38"
                  cy="38"
                  r={ringRadius}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringDashOffset}
                />
              </svg>
              <span className="absolute text-xs font-bold tabular-nums">
                {toPersianDigits(dailyGoalPct, pd)}٪
              </span>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/15">
            <div className="text-xs text-indigo-100 tabular-nums">
              امروز: <strong className="text-white font-bold">{formatDurationFa(todayMinutes, pd)}</strong>{' '}
              از هدف {formatDurationFa(dailyGoal, pd)}
            </div>
            <button
              type="button"
              onClick={() => navigate({ name: 'focus' })}
              className="inline-flex items-center gap-2 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 px-4 py-2.5 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{timer.status === 'running' ? 'مشاهده تایمر فعال' : 'شروع جلسه مطالعه'}</span>
            </button>
          </div>
        </div>

        {/* 3 Core KPI Summary Cards */}
        <div className="lg:col-span-5 grid grid-cols-3 lg:grid-cols-1 gap-3">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-2">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">مطالعه امروز</p>
              <p className="mt-1 text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
                {formatDurationFa(todayMinutes, pd)}
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 dark:bg-indigo-400/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-2">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">جمع ۷ روز اخیر</p>
              <p className="mt-1 text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
                {formatDurationFa(weekMinutes, pd)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ name: 'statistics' })}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline self-start lg:self-center min-h-[36px]"
            >
              آمار کامل
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-2">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">کارهای تکمیل‌شده</p>
              <p className="mt-1 text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
                {toPersianDigits(completedTasksCount, pd)}{' '}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  از {toPersianDigits(data.tasks.length, pd)}
                </span>
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 dark:bg-emerald-400/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
        </div>
      </section>

      {/* Weekly Chart & Overall Progress + Review Reminders */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                روند مطالعه هفته اخیر
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                پیشرفت کلی سرفصل‌ها: {toPersianDigits(overallProgressPct, pd)}٪ ({toPersianDigits(completedTopics, pd)} از {toPersianDigits(totalTopics, pd)} مبحث)
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ name: 'study-history' })}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline min-h-[36px] px-2"
            >
              تاریخچه جلسات
            </button>
          </div>

          {/* Weekly Bar Visualization */}
          <div className="grid grid-cols-7 gap-2 items-end h-36 pt-3">
            {weekDays.map((day) => {
              const heightPct = Math.max(6, Math.round((day.minutes / maxBarMinutes) * 100));
              const isToday = day.iso === today;
              return (
                <div key={day.iso} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {day.minutes > 0 ? toPersianDigits(day.minutes, pd) : '—'}
                  </span>
                  <div className="w-full max-w-[32px] flex-1 flex items-end">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full rounded-t-lg transition-all ${
                        isToday
                          ? 'bg-indigo-600 dark:bg-indigo-500'
                          : day.minutes > 0
                            ? 'bg-indigo-200 dark:bg-indigo-800/70'
                            : 'bg-slate-100 dark:bg-slate-800'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-xs ${
                      isToday
                        ? 'font-bold text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {day.shortDay}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Review Reminders & Upcoming Exams */}
        <div className="lg:col-span-5 space-y-4">
          {/* Review Reminders Card */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  یادآور مرورها
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate({ name: 'reviews' })}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline min-h-[36px] px-1"
              >
                مرکز مرور
              </button>
            </div>

            {dueReviews.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                همه مرورهای امروز انجام شده‌اند. آفرین!
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {dueReviews.slice(0, 3).map((rev) => {
                  const topic = data.topics.find((t) => t.id === rev.topicId);
                  const subject = data.subjects.find((s) => s.id === rev.subjectId);
                  const cd = formatCountdownFa(rev.nextDueDate, pd);
                  return (
                    <button
                      key={rev.id}
                      type="button"
                      onClick={() => navigate({ name: 'review-detail', reviewId: rev.id })}
                      className="w-full py-2.5 flex items-center justify-between gap-3 text-right hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg px-1.5 transition-colors min-h-[48px]"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {topic?.title || 'مبحث'}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {subject?.name || 'درس'} · گام {toPersianDigits(rev.currentStep + 1, pd)} از {toPersianDigits(rev.intervals.length, pd)}
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-semibold shrink-0 ${
                          cd.urgency === 'overdue'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {cd.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Upcoming Exams Card */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  آزمون‌های پیش‌رو
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate({ name: 'exams' })}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline min-h-[36px] px-1"
              >
                همه آزمون‌ها
              </button>
            </div>

            {upcomingExams.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                آزمون نزدیکی ثبت نشده است.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {upcomingExams.map((exam) => {
                  const sub = data.subjects.find((s) => s.id === exam.subjectId);
                  const cd = formatCountdownFa(exam.date, pd);
                  return (
                    <button
                      key={exam.id}
                      type="button"
                      onClick={() => navigate({ name: 'exam-detail', examId: exam.id })}
                      className="w-full py-2.5 flex items-center justify-between gap-3 text-right hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg px-1.5 transition-colors min-h-[48px]"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {exam.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {sub?.name || 'عمومی'} · {formatJalaliShort(exam.date, pd)}
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-bold shrink-0 tabular-nums ${
                          cd.urgency === 'today' || cd.urgency === 'soon'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-indigo-600 dark:text-indigo-400'
                        }`}
                      >
                        {cd.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Recently Studied & Subjects Overview */}
      <section className="space-y-4">
        {recentSubjects.length > 0 && (
          <div className="space-y-2.5">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              درس‌های اخیراً مطالعه‌شده
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {recentSubjects.map(({ subject, totalMins, pct }) => {
                const c = SUBJECT_COLORS[subject.colorId];
                return (
                  <div
                    key={subject.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => navigate({ name: 'subject-detail', subjectId: subject.id })}
                      className="flex items-center gap-3 min-w-0 text-right flex-1 min-h-[44px]"
                    >
                      <div className={`w-10 h-10 rounded-xl ${c.bgSoft} ${c.text} flex items-center justify-center shrink-0`}>
                        <SubjectIcon iconId={subject.iconId} className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {subject.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {formatDurationFa(totalMins, pd)} · {toPersianDigits(pct, pd)}٪
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => startFocusForSubject(subject.id)}
                      aria-label={`شروع مطالعه ${subject.name}`}
                      className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-600 hover:text-white text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors shrink-0"
                    >
                      <Play className="w-4 h-4 fill-current" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              نمای کلی درس‌ها
            </h2>
            <button
              type="button"
              onClick={() => navigate({ name: 'subjects' })}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline min-h-[36px]"
            >
              <span>مدیریت درس‌ها</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          {subjectSummaries.length === 0 ? (
            <EmptyState
              icon={<Clock className="w-6 h-6" />}
              title="هنوز درسی اضافه نشده است"
              description="برای شروع برنامه‌ریزی مطالعه، اولین درس خود را بسازید."
              actionLabel="افزودن درس"
              onAction={() => navigate({ name: 'subjects' })}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {subjectSummaries.map(({ subject, totalTopics: tCount, completedTopics: cCount, pct }) => {
                const c = SUBJECT_COLORS[subject.colorId];
                return (
                  <button
                    key={subject.id}
                    type="button"
                    onClick={() => navigate({ name: 'subject-detail', subjectId: subject.id })}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-right hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-9 h-9 rounded-xl ${c.bgSoft} ${c.text} flex items-center justify-center shrink-0`}>
                          <SubjectIcon iconId={subject.iconId} className="w-4 h-4" />
                        </div>
                        <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {subject.name}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
                        {toPersianDigits(pct, pd)}٪
                      </span>
                    </div>

                    <div className="mt-3 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        style={{ width: `${pct}%`, backgroundColor: c.hex }}
                        className="h-full rounded-full transition-all"
                      />
                    </div>

                    <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {toPersianDigits(cCount, pd)} از {toPersianDigits(tCount, pd)} مبحث تکمیل‌شده
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
