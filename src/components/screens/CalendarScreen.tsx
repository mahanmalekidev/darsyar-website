import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
} from 'lucide-react';
import { useStudy } from '../../store/StudyContext';
import {
  JALALI_MONTHS,
  PERSIAN_WEEKDAYS_SHORT,
  formatJalaliFull,
  getJalaliMonthGrid,
  getTodayISO,
  isoToJalaali,
  toPersianDigits,
} from '../../utils/jalali';
import { ModalSheet } from '../common/ModalSheet';

export const CalendarScreen: React.FC = () => {
  const { data, goBack, navigate, addEvent, deleteEvent } = useStudy();
  const pd = data.settings.usePersianDigits;
  const todayISO = getTodayISO();
  const todayJ = isoToJalaali(todayISO);

  const [viewYear, setViewYear] = useState(todayJ.jy);
  const [viewMonth, setViewMonth] = useState(todayJ.jm);
  const [selectedISO, setSelectedISO] = useState(todayISO);

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [eventTitle, setEventTitle] = useState('');
  const [eventNote, setEventNote] = useState('');

  const cells = useMemo(() => getJalaliMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  // Index all items by ISO date
  const itemsByDate = useMemo(() => {
    const map: Record<
      string,
      {
        exams: typeof data.exams;
        reviews: typeof data.reviews;
        tasks: typeof data.tasks;
        events: typeof data.events;
      }
    > = {};

    const ensure = (iso: string) => {
      if (!map[iso]) map[iso] = { exams: [], reviews: [], tasks: [], events: [] };
      return map[iso];
    };

    data.exams.forEach((e) => ensure(e.date).exams.push(e));
    data.reviews.filter((r) => r.status === 'active').forEach((r) => ensure(r.nextDueDate).reviews.push(r));
    data.tasks.filter((t) => t.dueDate).forEach((t) => ensure(t.dueDate!).tasks.push(t));
    data.events.forEach((ev) => ensure(ev.date).events.push(ev));

    return map;
  }, [data.exams, data.reviews, data.tasks, data.events]);

  const goPrevMonth = () => {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const jumpToToday = () => {
    setViewYear(todayJ.jy);
    setViewMonth(todayJ.jm);
    setSelectedISO(todayISO);
  };

  const selectedItems = itemsByDate[selectedISO] || {
    exams: [],
    reviews: [],
    tasks: [],
    events: [],
  };

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim()) return;
    addEvent({
      title: eventTitle.trim(),
      date: selectedISO,
      note: eventNote.trim() || undefined,
    });
    setEventTitle('');
    setEventNote('');
    setEventModalOpen(false);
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
              تقویم تحصیلی جلالی
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              نمایش آزمون‌ها، مرورها، سررسید تکالیف و رویدادها
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={jumpToToday}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[40px]"
        >
          امروز
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Jalali Month Grid */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="ماه قبل"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
              {JALALI_MONTHS[viewMonth - 1]} {toPersianDigits(viewYear, pd)}
            </h2>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="ماه بعد"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {PERSIAN_WEEKDAYS_SHORT.map((wd) => (
              <div key={wd} className="py-1.5 text-xs font-semibold text-slate-400 dark:text-slate-500">
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell) => {
              const dayData = itemsByDate[cell.iso];
              const isSelected = cell.iso === selectedISO;
              const isToday = cell.iso === todayISO;
              const hasExam = (dayData?.exams.length || 0) > 0;
              const hasReview = (dayData?.reviews.length || 0) > 0;
              const hasTask = (dayData?.tasks.length || 0) > 0;
              const hasEvent = (dayData?.events.length || 0) > 0;

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedISO(cell.iso)}
                  className={`min-h-[48px] rounded-xl p-1 flex flex-col items-center justify-center gap-1 transition-colors ${
                    isSelected
                      ? 'bg-indigo-600 text-white'
                      : isToday
                        ? 'border border-indigo-500 text-indigo-700 dark:text-indigo-300 font-bold'
                        : cell.inCurrentMonth
                          ? 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200'
                          : 'text-slate-300 dark:text-slate-600'
                  }`}
                >
                  <span className="text-xs font-semibold tabular-nums">
                    {toPersianDigits(cell.jd, pd)}
                  </span>
                  <div className="flex items-center gap-0.5 h-1.5">
                    {hasExam && <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-rose-500'}`} />}
                    {hasReview && <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-indigo-200' : 'bg-violet-500'}`} />}
                    {hasTask && <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-emerald-200' : 'bg-emerald-500'}`} />}
                    {hasEvent && <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-amber-200' : 'bg-amber-500'}`} />}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500" /> آزمون
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-violet-500" /> مرور
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> تکلیف
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500" /> رویداد تحصیلی
            </span>
          </div>
        </div>

        {/* Selected Day Details */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">رویدادهای روز انتخاب‌شده</p>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                {formatJalaliFull(selectedISO, pd)}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setEventModalOpen(true)}
              className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 text-xs font-semibold min-h-[38px]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>رویداد</span>
            </button>
          </div>

          {selectedItems.exams.length === 0 &&
          selectedItems.reviews.length === 0 &&
          selectedItems.tasks.length === 0 &&
          selectedItems.events.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <CalendarIcon className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                برای این تاریخ آزمون، مرور یا کار زمان‌بندی‌شده‌ای ثبت نشده است.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {selectedItems.exams.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => navigate({ name: 'exam-detail', examId: ex.id })}
                  className="w-full text-right rounded-xl border border-rose-200/70 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/20 p-3 space-y-0.5"
                >
                  <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">آزمون</p>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{ex.title}</p>
                </button>
              ))}

              {selectedItems.reviews.map((rv) => {
                const top = data.topics.find((t) => t.id === rv.topicId);
                return (
                  <button
                    key={rv.id}
                    type="button"
                    onClick={() => navigate({ name: 'review-detail', reviewId: rv.id })}
                    className="w-full text-right rounded-xl border border-violet-200/70 dark:border-violet-900/50 bg-violet-50/50 dark:bg-violet-950/20 p-3 space-y-0.5"
                  >
                    <p className="text-[11px] font-semibold text-violet-600 dark:text-violet-400">مرور زمان‌بندی‌شده</p>
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {top?.title || 'مبحث'}
                    </p>
                  </button>
                );
              })}

              {selectedItems.tasks.map((tk) => (
                <button
                  key={tk.id}
                  type="button"
                  onClick={() => navigate({ name: 'tasks' })}
                  className="w-full text-right rounded-xl border border-emerald-200/70 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 p-3 space-y-0.5"
                >
                  <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    سررسید تکلیف {tk.completed ? '(انجام‌شده)' : ''}
                  </p>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{tk.title}</p>
                </button>
              ))}

              {selectedItems.events.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl border border-amber-200/70 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 p-3 flex items-start justify-between gap-2"
                >
                  <div>
                    <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">رویداد تحصیلی</p>
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{ev.title}</p>
                    {ev.note && (
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">{ev.note}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteEvent(ev.id)}
                    aria-label="حذف رویداد"
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add Academic Event Modal */}
      <ModalSheet
        open={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        title={`افزودن رویداد در ${formatJalaliFull(selectedISO, pd)}`}
        footer={
          <>
            <button
              type="button"
              onClick={() => setEventModalOpen(false)}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 min-h-[44px]"
            >
              انصراف
            </button>
            <button
              type="submit"
              form="add-event-form"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold min-h-[44px]"
            >
              ثبت رویداد
            </button>
          </>
        }
      >
        <form id="add-event-form" onSubmit={handleAddEvent} className="space-y-3">
          <div>
            <label htmlFor="ev-title" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              عنوان رویداد
            </label>
            <input
              id="ev-title"
              type="text"
              required
              value={eventTitle}
              onChange={(e) => setEventTitle(e.target.value)}
              placeholder="مثلاً جلسه مشاوره یا تحویل پروژه"
              className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="ev-note" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              توضیحات (اختیاری)
            </label>
            <input
              id="ev-note"
              type="text"
              value={eventNote}
              onChange={(e) => setEventNote(e.target.value)}
              placeholder="ساعت یا محل برگزاری..."
              className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm"
            />
          </div>
        </form>
      </ModalSheet>
    </div>
  );
};
