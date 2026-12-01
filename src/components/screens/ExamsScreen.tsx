import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';
import { SUBJECT_COLORS } from '../../data/seedData';
import { useStudy } from '../../store/StudyContext';
import { Exam } from '../../types/study';
import {
  addDaysISO,
  formatCountdownFa,
  formatJalaliFull,
  getTodayISO,
  toPersianDigits,
} from '../../utils/jalali';
import { EmptyState } from '../common/EmptyState';
import { JalaliDatePicker } from '../common/JalaliDatePicker';
import { ConfirmDialog, ModalSheet } from '../common/ModalSheet';

export const ExamsScreen: React.FC = () => {
  const {
    data,
    goBack,
    navigate,
    addExam,
    updateExam,
    toggleExamCompleted,
    deleteExam,
  } = useStudy();

  const pd = data.settings.usePersianDigits;
  const today = getTodayISO();

  const [tab, setTab] = useState<'upcoming' | 'completed'>('upcoming');
  const [formOpen, setFormOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [date, setDate] = useState(addDaysISO(today, 7));
  const [time, setTime] = useState('09:00');
  const [description, setDescription] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Exam | null>(null);

  const openAdd = () => {
    setEditingExam(null);
    setTitle('');
    setSubjectId(data.subjects[0]?.id || '');
    setDate(addDaysISO(today, 5));
    setTime('09:00');
    setDescription('');
    setErrorMsg('');
    setFormOpen(true);
  };

  const openEdit = (exam: Exam) => {
    setEditingExam(exam);
    setTitle(exam.title);
    setSubjectId(exam.subjectId);
    setDate(exam.date);
    setTime(exam.time || '09:00');
    setDescription(exam.description);
    setErrorMsg('');
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('عنوان آزمون را وارد کنید.');
      return;
    }
    if (!date) {
      setErrorMsg('تاریخ آزمون را مشخص کنید.');
      return;
    }
    const payload = {
      title: title.trim(),
      subjectId: subjectId || data.subjects[0]?.id || '',
      date,
      time: time || undefined,
      description: description.trim(),
      completed: editingExam ? editingExam.completed : false,
    };
    if (editingExam) {
      updateExam(editingExam.id, payload);
    } else {
      addExam(payload);
    }
    setFormOpen(false);
  };

  const examsList = useMemo(() => {
    return data.exams
      .filter((e) => (tab === 'upcoming' ? !e.completed : e.completed))
      .sort((a, b) =>
        tab === 'upcoming' ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)
      );
  }, [data.exams, tab]);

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
              آزمون‌ها و امتحانات
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {toPersianDigits(data.exams.filter((e) => !e.completed).length, pd)} آزمون پیش‌رو
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 text-xs font-semibold min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          <span>آزمون جدید</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
        {[
          { id: 'upcoming' as const, label: 'پیش‌رو' },
          { id: 'completed' as const, label: 'برگزارشده' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors min-h-[36px] ${
              tab === t.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {examsList.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="w-6 h-6" />}
          title={tab === 'upcoming' ? 'آزمون پیش‌رویی ثبت نشده' : 'آزمون برگزارشده‌ای نیست'}
          description="آزمون‌های کلاسی، میان‌ترم و آزمایشی خود را ثبت کنید تا روزشمار آن‌ها در داشبورد و تقویم نمایش داده شود."
          actionLabel="ثبت آزمون جدید"
          onAction={openAdd}
        />
      ) : (
        <div className="space-y-3">
          {examsList.map((exam) => {
            const sub = data.subjects.find((s) => s.id === exam.subjectId);
            const c = sub ? SUBJECT_COLORS[sub.colorId] : null;
            const cd = formatCountdownFa(exam.date, pd);

            return (
              <div
                key={exam.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => navigate({ name: 'exam-detail', examId: exam.id })}
                  className="text-right flex-1 min-w-0 space-y-1"
                >
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                      {exam.title}
                    </h2>
                    {!exam.completed && (
                      <>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                        <span
                          className={`text-xs font-bold tabular-nums ${
                            cd.urgency === 'overdue'
                              ? 'text-rose-600 dark:text-rose-400'
                              : cd.urgency === 'today' || cd.urgency === 'soon'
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
                    <span style={{ color: c?.hex }}>{sub?.name || 'عمومی'}</span> · {formatJalaliFull(exam.date, pd)}
                    {exam.time ? ` · ساعت ${toPersianDigits(exam.time, pd)}` : ''}
                  </p>
                  {exam.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1">
                      {exam.description}
                    </p>
                  )}
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleExamCompleted(exam.id)}
                    aria-label={exam.completed ? 'بازگردانی به پیش‌رو' : 'علامت‌گذاری به‌عنوان برگزارشده'}
                    className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                      exam.completed
                        ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{exam.completed ? 'برگزار شد' : 'اتمام آزمون'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openEdit(exam)}
                    aria-label="ویرایش آزمون"
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(exam)}
                    aria-label="حذف آزمون"
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Exam Modal */}
      <ModalSheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingExam ? 'ویرایش آزمون' : 'ثبت آزمون جدید'}
        footer={
          <>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 min-h-[44px]"
            >
              انصراف
            </button>
            <button
              type="submit"
              form="exam-form"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold min-h-[44px]"
            >
              {editingExam ? 'ذخیره تغییرات' : 'ثبت آزمون'}
            </button>
          </>
        }
      >
        <form id="exam-form" onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 rounded-xl px-3 py-2">
              {errorMsg}
            </p>
          )}

          <div className="space-y-1.5">
            <label htmlFor="ex-title" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              عنوان آزمون
            </label>
            <input
              id="ex-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setErrorMsg('');
              }}
              placeholder="مثلاً امتحان پایان‌ترم شیمی"
              className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="ex-sub" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                درس
              </label>
              <select
                id="ex-sub"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
              >
                <option value="">عمومی / چند درسی</option>
                {data.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ex-time" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                ساعت برگزاری
              </label>
              <input
                id="ex-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm"
              />
            </div>
          </div>

          <JalaliDatePicker
            label="تاریخ آزمون (شمسی)"
            value={date}
            onChange={setDate}
            persianDigits={pd}
          />

          <div className="space-y-1.5">
            <label htmlFor="ex-desc" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              بودجه‌بندی و توضیحات
            </label>
            <textarea
              id="ex-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="فصل‌های امتحانی و نکات مهم..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 text-sm"
            />
          </div>
        </form>
      </ModalSheet>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteExam(deleteTarget.id);
        }}
        title="حذف آزمون"
        description={`آیا از حذف آزمون «${deleteTarget?.title || ''}» مطمئن هستید؟`}
      />
    </div>
  );
};
