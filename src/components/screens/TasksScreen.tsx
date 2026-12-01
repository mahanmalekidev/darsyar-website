import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Edit3,
  ListChecks,
  Plus,
  Trash2,
} from 'lucide-react';
import { SUBJECT_COLORS } from '../../data/seedData';
import { useStudy } from '../../store/StudyContext';
import { TaskItem, TaskPriority } from '../../types/study';
import {
  addDaysISO,
  formatCountdownFa,
  formatJalaliShort,
  getTodayISO,
  toPersianDigits,
} from '../../utils/jalali';
import { EmptyState } from '../common/EmptyState';
import { JalaliDatePicker } from '../common/JalaliDatePicker';
import { ConfirmDialog, ModalSheet } from '../common/ModalSheet';

const PRIORITY_META: Record<
  TaskPriority,
  { label: string; colorClass: string }
> = {
  high: { label: 'اولویت بالا', colorClass: 'text-rose-600 dark:text-rose-400' },
  medium: { label: 'اولویت متوسط', colorClass: 'text-amber-600 dark:text-amber-400' },
  low: { label: 'اولویت عادی', colorClass: 'text-slate-500 dark:text-slate-400' },
};

export const TasksScreen: React.FC = () => {
  const { data, addTask, updateTask, toggleTask, deleteTask } = useStudy();
  const pd = data.settings.usePersianDigits;
  const today = getTodayISO();

  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('pending');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [deadlineFilter, setDeadlineFilter] = useState<'all' | 'today' | 'week' | 'overdue'>('all');

  // Add/Edit Task Modal (Screen 17)
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [dueDate, setDueDate] = useState(today);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [errorMsg, setErrorMsg] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<TaskItem | null>(null);

  const openAdd = () => {
    setEditingTask(null);
    setTitle('');
    setDescription('');
    setSubjectId(data.subjects[0]?.id || '');
    setDueDate(today);
    setPriority('medium');
    setErrorMsg('');
    setFormOpen(true);
  };

  const openEdit = (task: TaskItem) => {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description);
    setSubjectId(task.subjectId || '');
    setDueDate(task.dueDate || '');
    setPriority(task.priority);
    setErrorMsg('');
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('عنوان کار را وارد کنید.');
      return;
    }
    const payload = {
      title: title.trim(),
      description: description.trim(),
      subjectId: subjectId || undefined,
      dueDate: dueDate || undefined,
      priority,
    };
    if (editingTask) {
      updateTask(editingTask.id, payload);
    } else {
      addTask(payload);
    }
    setFormOpen(false);
  };

  const filteredTasks = useMemo(() => {
    const weekEnd = addDaysISO(today, 7);
    return data.tasks
      .filter((t) => {
        if (statusFilter === 'pending' && t.completed) return false;
        if (statusFilter === 'completed' && !t.completed) return false;
        if (subjectFilter !== 'all' && t.subjectId !== subjectFilter) return false;
        if (deadlineFilter === 'today' && t.dueDate !== today) return false;
        if (deadlineFilter === 'week' && (!t.dueDate || t.dueDate < today || t.dueDate > weekEnd))
          return false;
        if (deadlineFilter === 'overdue' && (!t.dueDate || t.dueDate >= today || t.completed))
          return false;
        return true;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        const pOrder: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 };
        if (pOrder[a.priority] !== pOrder[b.priority]) {
          return pOrder[a.priority] - pOrder[b.priority];
        }
        return (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31');
      });
  }, [data.tasks, statusFilter, subjectFilter, deadlineFilter, today]);

  const pendingCount = data.tasks.filter((t) => !t.completed).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
            مدیریت کارها و تکالیف
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {toPersianDigits(pendingCount, pd)} کار در انتظار انجام
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          <span>کار جدید</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Status segmented tabs */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
          {[
            { id: 'pending' as const, label: 'در انتظار' },
            { id: 'completed' as const, label: 'تکمیل‌شده' },
            { id: 'all' as const, label: 'همه' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                statusFilter === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Subject filter */}
        <select
          aria-label="فیلتر بر اساس درس"
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 text-xs font-medium text-slate-700 dark:text-slate-200"
        >
          <option value="all">همه درس‌ها</option>
          {data.subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        {/* Deadline filter */}
        <select
          aria-label="فیلتر بر اساس سررسید"
          value={deadlineFilter}
          onChange={(e) => setDeadlineFilter(e.target.value as typeof deadlineFilter)}
          className="h-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 text-xs font-medium text-slate-700 dark:text-slate-200"
        >
          <option value="all">همه زمان‌ها</option>
          <option value="today">سررسید امروز</option>
          <option value="week">۷ روز آینده</option>
          <option value="overdue">عقب‌افتاده</option>
        </select>
      </div>

      {/* Tasks list */}
      {filteredTasks.length === 0 ? (
        <EmptyState
          icon={<ListChecks className="w-6 h-6" />}
          title="تکلیفی در این بخش نیست"
          description="تکالیف تمرینی، تست‌زنی یا خلاصه‌نویسی خود را اضافه کنید تا هیچ مهلتی را از دست ندهید."
          actionLabel="افزودن کار جدید"
          onAction={openAdd}
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          {filteredTasks.map((task) => {
            const sub = data.subjects.find((s) => s.id === task.subjectId);
            const subColor = sub ? SUBJECT_COLORS[sub.colorId] : null;
            const pMeta = PRIORITY_META[task.priority];
            const countdown = task.dueDate ? formatCountdownFa(task.dueDate, pd) : null;

            return (
              <div
                key={task.id}
                className="p-4 flex items-start justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
              >
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    aria-label={task.completed ? 'بازگردانی به در انتظار' : 'تکمیل کار'}
                    className="min-h-[44px] min-w-[44px] -m-2 flex items-center justify-center shrink-0"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600 hover:text-indigo-600" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1 space-y-1">
                    <p
                      className={`text-sm font-semibold ${
                        task.completed
                          ? 'text-slate-400 dark:text-slate-500 line-through'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-5">
                        {task.description}
                      </p>
                    )}

                    {/* Clean unboxed metadata row */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                      {sub && (
                        <>
                          <span className="inline-flex items-center gap-1 font-medium" style={{ color: subColor?.hex }}>
                            {sub.name}
                          </span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span className={`inline-flex items-center gap-1 font-medium ${pMeta.colorClass}`}>
                        {task.priority === 'high' && <AlertTriangle className="w-3 h-3" />}
                        {pMeta.label}
                      </span>
                      {task.dueDate && countdown && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`tabular-nums ${
                              !task.completed && countdown.urgency === 'overdue'
                                ? 'text-rose-600 dark:text-rose-400 font-semibold'
                                : !task.completed && countdown.urgency === 'today'
                                  ? 'text-amber-600 dark:text-amber-400 font-semibold'
                                  : ''
                            }`}
                          >
                            {formatJalaliShort(task.dueDate, pd)} ({countdown.label})
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(task)}
                    aria-label={`ویرایش ${task.title}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(task)}
                    aria-label={`حذف ${task.title}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Task Sheet */}
      <ModalSheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingTask ? 'ویرایش کار' : 'افزودن کار جدید'}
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
              form="task-form"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold min-h-[44px]"
            >
              {editingTask ? 'ذخیره تغییرات' : 'ثبت کار'}
            </button>
          </>
        }
      >
        <form id="task-form" onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 rounded-xl px-3 py-2">
              {errorMsg}
            </p>
          )}

          <div className="space-y-1.5">
            <label htmlFor="task-title" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              عنوان کار
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setErrorMsg('');
              }}
              placeholder="مثلاً حل تمرین‌های فصل دوم"
              className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="task-desc" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              توضیحات (اختیاری)
            </label>
            <textarea
              id="task-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="جزئیات بیشتر..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="task-sub" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                درس مرتبط
              </label>
              <select
                id="task-sub"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="">بدون درس خاص</option>
                {data.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                اولویت
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['high', 'medium', 'low'] as TaskPriority[]).map((pr) => (
                  <button
                    key={pr}
                    type="button"
                    onClick={() => setPriority(pr)}
                    className={`h-11 rounded-xl border text-xs font-semibold transition-colors ${
                      priority === pr
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {pr === 'high' ? 'بالا' : pr === 'medium' ? 'متوسط' : 'عادی'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <JalaliDatePicker
            label="مهلت انجام (شمسی)"
            value={dueDate}
            onChange={setDueDate}
            persianDigits={pd}
            allowClear
          />
        </form>
      </ModalSheet>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteTask(deleteTarget.id);
        }}
        title="حذف کار"
        description={`آیا از حذف «${deleteTarget?.title || ''}» مطمئن هستید؟`}
      />
    </div>
  );
};
