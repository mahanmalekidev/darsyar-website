import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  History,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  Square,
} from 'lucide-react';
import { SUBJECT_COLORS } from '../../data/seedData';
import { useStudy } from '../../store/StudyContext';
import { TimerPhase } from '../../types/study';
import {
  addDaysISO,
  formatDurationFa,
  getTodayISO,
  toPersianDigits,
} from '../../utils/jalali';
import { ModalSheet } from '../common/ModalSheet';

const PHASE_META: Record<TimerPhase, { label: string; accent: string; stroke: string }> = {
  focus: {
    label: 'جلسه تمرکز',
    accent: 'text-indigo-600 dark:text-indigo-400',
    stroke: '#4F46E5',
  },
  short_break: {
    label: 'استراحت کوتاه',
    accent: 'text-emerald-600 dark:text-emerald-400',
    stroke: '#059669',
  },
  long_break: {
    label: 'استراحت بلند',
    accent: 'text-blue-600 dark:text-blue-400',
    stroke: '#2563EB',
  },
};

export const FocusTimerScreen: React.FC = () => {
  const {
    data,
    timer,
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
    skipTimerPhase,
    setTimerPhase,
    updateTimerConfig,
    navigate,
  } = useStudy();

  const pd = data.settings.usePersianDigits;
  const today = getTodayISO();

  const [configOpen, setConfigOpen] = useState(false);
  const [stopConfirmOpen, setStopConfirmOpen] = useState(false);

  // Local config draft
  const [draftFocus, setDraftFocus] = useState(timer.focusMinutes);
  const [draftShort, setDraftShort] = useState(timer.shortBreakMinutes);
  const [draftLong, setDraftLong] = useState(timer.longBreakMinutes);
  const [draftCycles, setDraftCycles] = useState(timer.cyclesBeforeLongBreak);

  const openConfig = () => {
    setDraftFocus(timer.focusMinutes);
    setDraftShort(timer.shortBreakMinutes);
    setDraftLong(timer.longBreakMinutes);
    setDraftCycles(timer.cyclesBeforeLongBreak);
    setConfigOpen(true);
  };

  const saveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    updateTimerConfig({
      focusMinutes: Math.min(180, Math.max(5, Number(draftFocus) || 25)),
      shortBreakMinutes: Math.min(45, Math.max(1, Number(draftShort) || 5)),
      longBreakMinutes: Math.min(60, Math.max(5, Number(draftLong) || 15)),
      cyclesBeforeLongBreak: Math.min(8, Math.max(2, Number(draftCycles) || 4)),
    });
    setConfigOpen(false);
  };

  const totalPhaseSeconds =
    (timer.phase === 'focus'
      ? timer.focusMinutes
      : timer.phase === 'short_break'
        ? timer.shortBreakMinutes
        : timer.longBreakMinutes) * 60;

  const progress =
    totalPhaseSeconds > 0
      ? Math.min(1, Math.max(0, 1 - timer.remainingSeconds / totalPhaseSeconds))
      : 0;

  const mm = String(Math.floor(timer.remainingSeconds / 60)).padStart(2, '0');
  const ss = String(timer.remainingSeconds % 60).padStart(2, '0');

  const selectedSubject = data.subjects.find((s) => s.id === timer.subjectId);
  const availableTopics = useMemo(
    () => data.topics.filter((t) => t.subjectId === timer.subjectId),
    [data.topics, timer.subjectId]
  );

  const todayMinutes = useMemo(
    () =>
      data.sessions
        .filter((s) => s.date === today)
        .reduce((sum, s) => sum + s.durationMinutes, 0),
    [data.sessions, today]
  );

  const weekStart = addDaysISO(today, -6);
  const weekMinutes = useMemo(
    () =>
      data.sessions
        .filter((s) => s.date >= weekStart && s.date <= today)
        .reduce((sum, s) => sum + s.durationMinutes, 0),
    [data.sessions, weekStart, today]
  );

  const elapsedMinutes = Math.round((totalPhaseSeconds - timer.remainingSeconds) / 60);
  const phaseMeta = PHASE_META[timer.phase];
  const subColor = selectedSubject ? SUBJECT_COLORS[selectedSubject.colorId] : null;

  // SVG dial geometry
  const size = 276;
  const strokeWidth = 10;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const handleStopClick = () => {
    if (timer.phase === 'focus' && elapsedMinutes >= 1) {
      setStopConfirmOpen(true);
    } else {
      stopTimer(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
            زمان‌سنج تمرکز
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            دورهای تکمیل‌شده امروز: {toPersianDigits(timer.completedCycles, pd)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ name: 'study-history' })}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[42px]"
          >
            <History className="w-4 h-4" />
            <span>تاریخچه</span>
          </button>

          <button
            type="button"
            onClick={openConfig}
            disabled={timer.status === 'running'}
            aria-label="تنظیمات تایمر"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 min-h-[42px]"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>تنظیم زمان</span>
          </button>
        </div>
      </div>

      {/* Main Distinctive Focus Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 flex flex-col items-center">
          {/* Phase Segmented Selector */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 mb-6">
            {(['focus', 'short_break', 'long_break'] as TimerPhase[]).map((ph) => (
              <button
                key={ph}
                type="button"
                disabled={timer.status === 'running'}
                onClick={() => setTimerPhase(ph)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[38px] disabled:opacity-60 ${
                  timer.phase === ph
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {PHASE_META[ph].label}
              </button>
            ))}
          </div>

          {/* Circular SVG Countdown Ring */}
          <div className="relative w-[276px] h-[276px] flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox={`0 0 ${size} ${size}`}>
              <defs>
                <linearGradient id="focusRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={timer.phase === 'focus' ? '#4338CA' : phaseMeta.stroke} />
                  <stop offset="100%" stopColor={timer.phase === 'focus' ? '#2563EB' : '#10B981'} />
                </linearGradient>
              </defs>
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                className="stroke-slate-100 dark:stroke-slate-800"
                strokeWidth={strokeWidth}
              />
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="url(#focusRingGrad)"
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-500 ease-out"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
              <span className={`text-xs font-bold ${phaseMeta.accent}`}>
                {phaseMeta.label}
              </span>
              <div
                dir="ltr"
                className="mt-1.5 text-5xl sm:text-6xl font-bold font-mono-tabular tracking-tight text-slate-900 dark:text-slate-50"
              >
                {toPersianDigits(`${mm}:${ss}`, pd)}
              </div>
              {selectedSubject && timer.phase === 'focus' && (
                <p className="mt-2.5 text-xs font-medium text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
                  {selectedSubject.name}
                </p>
              )}
            </div>
          </div>

          {/* Quick Duration Presets when idle */}
          {timer.status === 'idle' && timer.phase === 'focus' && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {[15, 25, 45, 50, 60].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => updateTimerConfig({ focusMinutes: m })}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors min-h-[36px] tabular-nums ${
                    timer.focusMinutes === m
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {toPersianDigits(m, pd)} دقیقه
                </button>
              ))}
            </div>
          )}

          {/* Primary Controls */}
          <div className="mt-7 flex items-center justify-center gap-3 w-full">
            {timer.status === 'idle' && (
              <button
                type="button"
                onClick={startTimer}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3.5 text-sm font-bold shadow-md shadow-indigo-600/20 transition-all active:scale-[0.98] min-h-[50px]"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>شروع تمرکز</span>
              </button>
            )}

            {timer.status === 'running' && (
              <>
                <button
                  type="button"
                  onClick={pauseTimer}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white px-6 py-3.5 text-sm font-bold transition-colors min-h-[50px]"
                >
                  <Pause className="w-5 h-5" />
                  <span>توقف موقت</span>
                </button>
                <button
                  type="button"
                  onClick={handleStopClick}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-600 dark:text-rose-400 px-5 py-3.5 text-sm font-semibold transition-colors min-h-[50px]"
                >
                  <Square className="w-4 h-4 fill-current" />
                  <span>پایان</span>
                </button>
              </>
            )}

            {timer.status === 'paused' && (
              <>
                <button
                  type="button"
                  onClick={resumeTimer}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white px-7 py-3.5 text-sm font-bold transition-colors min-h-[50px]"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>ادامه</span>
                </button>
                <button
                  type="button"
                  onClick={handleStopClick}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 px-5 py-3.5 text-sm font-semibold transition-colors min-h-[50px]"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>اتمام / لغو</span>
                </button>
              </>
            )}

            {timer.phase !== 'focus' && (
              <button
                type="button"
                onClick={skipTimerPhase}
                className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 dark:border-slate-700 px-4 py-3.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[50px]"
              >
                <SkipForward className="w-4 h-4" />
                <span>رد کردن استراحت</span>
              </button>
            )}
          </div>
        </div>

        {/* Subject & Topic Selection + Daily/Weekly Summary */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              انتخاب درس و مبحث جلسه
            </h2>

            {data.subjects.length === 0 ? (
              <div className="space-y-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  برای دسته‌بندی بهتر جلسات مطالعه، ابتدا یک درس اضافه کنید.
                </p>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'subjects' })}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold min-h-[40px]"
                >
                  افزودن درس
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-1.5">
                  <label htmlFor="focus-subject" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    درس
                  </label>
                  <select
                    id="focus-subject"
                    disabled={timer.status === 'running'}
                    value={timer.subjectId}
                    onChange={(e) =>
                      updateTimerConfig({ subjectId: e.target.value, topicId: undefined })
                    }
                    className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                  >
                    {data.subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="focus-topic" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    مبحث (اختیاری)
                  </label>
                  <select
                    id="focus-topic"
                    disabled={timer.status === 'running'}
                    value={timer.topicId || ''}
                    onChange={(e) =>
                      updateTimerConfig({ topicId: e.target.value || undefined })
                    }
                    className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                  >
                    <option value="">مطالعه عمومی درس</option>
                    {availableTopics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>

                {subColor && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" style={{ color: subColor.hex }} />
                    <span>پس از پایان تایمر، زمان مطالعه به‌صورت خودکار برای این درس ثبت می‌شود.</span>
                  </p>
                )}
              </>
            )}
          </div>

          {/* Daily & Weekly Study Time Summary */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              خلاصه زمان مطالعه
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">امروز</p>
                <p className="mt-1 text-base font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatDurationFa(todayMinutes, pd)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">۷ روز اخیر</p>
                <p className="mt-1 text-base font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatDurationFa(weekMinutes, pd)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Timer Custom Duration Modal */}
      <ModalSheet
        open={configOpen}
        onClose={() => setConfigOpen(false)}
        title="تنظیم زمان‌های پومودورو"
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfigOpen(false)}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 min-h-[44px]"
            >
              انصراف
            </button>
            <button
              type="submit"
              form="timer-config-form"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold min-h-[44px]"
            >
              اعمال تغییرات
            </button>
          </>
        }
      >
        <form id="timer-config-form" onSubmit={saveConfig} className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="cfg-focus" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              مدت تمرکز (دقیقه)
            </label>
            <input
              id="cfg-focus"
              type="number"
              min={5}
              max={180}
              value={draftFocus}
              onChange={(e) => setDraftFocus(Number(e.target.value))}
              className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="cfg-short" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              استراحت کوتاه (دقیقه)
            </label>
            <input
              id="cfg-short"
              type="number"
              min={1}
              max={45}
              value={draftShort}
              onChange={(e) => setDraftShort(Number(e.target.value))}
              className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="cfg-long" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              استراحت بلند (دقیقه)
            </label>
            <input
              id="cfg-long"
              type="number"
              min={5}
              max={60}
              value={draftLong}
              onChange={(e) => setDraftLong(Number(e.target.value))}
              className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="cfg-cycles" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              تعداد دور تا استراحت بلند
            </label>
            <input
              id="cfg-cycles"
              type="number"
              min={2}
              max={8}
              value={draftCycles}
              onChange={(e) => setDraftCycles(Number(e.target.value))}
              className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
            />
          </div>
        </form>
      </ModalSheet>

      {/* Stop & Save Early Modal */}
      <ModalSheet
        open={stopConfirmOpen}
        onClose={() => setStopConfirmOpen(false)}
        title="پایان زودهنگام جلسه"
        maxWidthClass="sm:max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setStopConfirmOpen(false);
                stopTimer(false);
              }}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 min-h-[44px]"
            >
              لغو بدون ذخیره
            </button>
            <button
              type="button"
              onClick={() => {
                setStopConfirmOpen(false);
                stopTimer(true);
              }}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold min-h-[44px]"
            >
              ذخیره {formatDurationFa(elapsedMinutes, pd)}
            </button>
          </>
        }
      >
        <p className="text-sm leading-7 text-slate-600 dark:text-slate-300">
          تا این لحظه{' '}
          <strong className="text-slate-900 dark:text-slate-100 tabular-nums">
            {formatDurationFa(elapsedMinutes, pd)}
          </strong>{' '}
          مطالعه کرده‌اید. آیا می‌خواهید این زمان در تاریخچه مطالعه شما ثبت شود؟
        </p>
      </ModalSheet>
    </div>
  );
};
