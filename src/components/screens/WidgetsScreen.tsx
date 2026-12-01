import React from 'react';
import { ArrowRight, CalendarClock, Clock, Play, RefreshCw } from 'lucide-react';
import { useStudy } from '../../store/StudyContext';
import {
  formatCountdownFa,
  formatDurationFa,
  formatJalaliShort,
  getTodayISO,
  toPersianDigits,
} from '../../utils/jalali';

export const WidgetsScreen: React.FC = () => {
  const { data, goBack, navigate } = useStudy();
  const pd = data.settings.usePersianDigits;
  const today = getTodayISO();

  const todayMinutes = data.sessions
    .filter((s) => s.date === today)
    .reduce((acc, s) => acc + s.durationMinutes, 0);

  const nextExam = data.exams
    .filter((e) => !e.completed && e.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  const pendingReviews = data.reviews.filter(
    (r) => r.status === 'active' && r.nextDueDate <= today
  );

  const dailyGoal = Math.max(30, data.settings.studyGoalDailyMinutes || 180);
  const pct = Math.min(100, Math.round((todayMinutes / dailyGoal) * 100));

  return (
    <div className="space-y-5">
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
            پیش‌نمایش ویجت‌های صفحه اصلی اندروید
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            نمایش زنده اطلاعات شما در قالب ویجت‌های متریال ۳ (با لمس هر ویجت به بخش مربوطه بروید)
          </p>
        </div>
      </div>

      {/* Simulated Android Launcher Grid */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-950 p-5 sm:p-7">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl mx-auto">
          {/* Widget 1: Today's Study Time */}
          <button
            type="button"
            onClick={() => navigate({ name: 'home' })}
            className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 text-right shadow-sm hover:border-indigo-400 transition-colors flex items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                مطالعه امروز
              </span>
              <p className="text-lg font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
                {formatDurationFa(todayMinutes, pd)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {toPersianDigits(pct, pd)}٪ از هدف روزانه
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6" />
            </div>
          </button>

          {/* Widget 2: Quick Focus Timer Launch */}
          <button
            type="button"
            onClick={() => navigate({ name: 'focus' })}
            className="rounded-3xl bg-gradient-to-bl from-indigo-600 to-blue-600 text-white p-5 text-right shadow-sm hover:opacity-95 transition-opacity flex items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <span className="text-[11px] font-medium text-indigo-100">
                دسترسی سریع پومودورو
              </span>
              <p className="text-lg font-extrabold">شروع جلسه تمرکز</p>
              <p className="text-xs text-indigo-100 tabular-nums">
                دور استاندارد {toPersianDigits(data.settings.defaultFocusMinutes, pd)} دقیقه‌ای
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-white text-indigo-700 flex items-center justify-center shrink-0">
              <Play className="w-6 h-6 fill-current" />
            </div>
          </button>

          {/* Widget 3: Upcoming Exam */}
          <button
            type="button"
            onClick={() => navigate({ name: 'exams' })}
            className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 text-right shadow-sm hover:border-indigo-400 transition-colors flex items-center justify-between gap-4"
          >
            <div className="space-y-1 min-w-0">
              <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                آزمون پیش‌رو
              </span>
              <p className="text-sm font-extrabold text-slate-900 dark:text-slate-50 truncate">
                {nextExam ? nextExam.title : 'آزمون نزدیکی ثبت نشده'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {nextExam
                  ? `${formatJalaliShort(nextExam.date, pd)} · ${formatCountdownFa(nextExam.date, pd).label}`
                  : 'برای افزودن آزمون لمس کنید'}
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-amber-500/12 dark:bg-amber-400/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <CalendarClock className="w-6 h-6" />
            </div>
          </button>

          {/* Widget 4: Pending Reviews */}
          <button
            type="button"
            onClick={() => navigate({ name: 'reviews' })}
            className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 text-right shadow-sm hover:border-indigo-400 transition-colors flex items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-violet-600 dark:text-violet-400">
                مرورهای در انتظار
              </span>
              <p className="text-lg font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
                {toPersianDigits(pendingReviews.length, pd)} مبحث
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {pendingReviews.length > 0 ? 'آماده مرور امروز' : 'همه مرورها انجام شده'}
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-violet-500/12 dark:bg-violet-400/15 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
              <RefreshCw className="w-6 h-6" />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
