import React, { useState } from 'react';
import { ArrowRight, CalendarClock, CheckCircle2, Play, Trash2 } from 'lucide-react';
import { SUBJECT_COLORS } from '../../data/seedData';
import { useStudy } from '../../store/StudyContext';
import { formatCountdownFa, formatJalaliFull, toPersianDigits } from '../../utils/jalali';
import { EmptyState } from '../common/EmptyState';
import { ConfirmDialog } from '../common/ModalSheet';

interface ExamDetailScreenProps {
  examId: string;
}

export const ExamDetailScreen: React.FC<ExamDetailScreenProps> = ({ examId }) => {
  const {
    data,
    goBack,
    navigate,
    toggleExamCompleted,
    deleteExam,
    startFocusForSubject,
  } = useStudy();

  const pd = data.settings.usePersianDigits;
  const exam = data.exams.find((e) => e.id === examId);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!exam) {
    return (
      <EmptyState
        icon={<CalendarClock className="w-6 h-6" />}
        title="آزمون یافت نشد"
        description="ممکن است این آزمون حذف شده باشد."
        actionLabel="بازگشت به فهرست آزمون‌ها"
        onAction={() => navigate({ name: 'exams' })}
      />
    );
  }

  const sub = data.subjects.find((s) => s.id === exam.subjectId);
  const c = sub ? SUBJECT_COLORS[sub.colorId] : null;
  const cd = formatCountdownFa(exam.date, pd);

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
          <span>حذف آزمون</span>
        </button>
      </div>

      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-bold" style={{ color: c?.hex }}>
              {sub?.name || 'آزمون عمومی'}
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-50">
              {exam.title}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {formatJalaliFull(exam.date, pd)}
              {exam.time ? ` · ساعت ${toPersianDigits(exam.time, pd)}` : ''}
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 px-4 py-3 text-center min-w-[110px]">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">وضعیت</p>
            <p
              className={`mt-1 text-sm font-extrabold tabular-nums ${
                exam.completed
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : cd.urgency === 'overdue'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-indigo-600 dark:text-indigo-400'
              }`}
            >
              {exam.completed ? 'برگزارشده' : cd.label}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-4 space-y-1.5">
          <h2 className="text-xs font-bold text-slate-700 dark:text-slate-300">
            بودجه‌بندی و توضیحات
          </h2>
          <p className="text-sm leading-7 text-slate-700 dark:text-slate-200">
            {exam.description || 'توضیحاتی برای این آزمون ثبت نشده است.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={() => toggleExamCompleted(exam.id)}
            className={`flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 rounded-xl py-3 px-4 text-xs sm:text-sm font-semibold transition-colors min-h-[46px] ${
              exam.completed
                ? 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{exam.completed ? 'بازگردانی به آزمون‌های پیش‌رو' : 'علامت‌گذاری به‌عنوان برگزارشده'}</span>
          </button>

          {sub && !exam.completed && (
            <button
              type="button"
              onClick={() => startFocusForSubject(sub.id)}
              className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white py-3 px-4 text-xs sm:text-sm font-semibold min-h-[46px]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>مطالعه برای این آزمون</span>
            </button>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          deleteExam(exam.id);
          navigate({ name: 'exams' });
        }}
        title="حذف آزمون"
        description={`آیا از حذف «${exam.title}» مطمئن هستید؟`}
      />
    </div>
  );
};
