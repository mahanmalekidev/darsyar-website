import React, { useMemo, useState } from 'react';
import { BookOpen, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { SUBJECT_COLORS, SUBJECT_ICONS } from '../../data/seedData';
import { useStudy } from '../../store/StudyContext';
import { Subject, SubjectColorId, SubjectIconId } from '../../types/study';
import { formatDurationFa, toPersianDigits } from '../../utils/jalali';
import { EmptyState } from '../common/EmptyState';
import { ConfirmDialog, ModalSheet } from '../common/ModalSheet';
import { SubjectIcon } from '../common/SubjectIcon';

export const SubjectsScreen: React.FC = () => {
  const { data, navigate, addSubject, updateSubject, deleteSubject } = useStudy();
  const pd = data.settings.usePersianDigits;
  const [query, setQuery] = useState('');

  // Modal state for Add/Edit Subject (Screen 5)
  const [formOpen, setFormOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [colorId, setColorId] = useState<SubjectColorId>('indigo');
  const [iconId, setIconId] = useState<SubjectIconId>('book');
  const [errorMsg, setErrorMsg] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<Subject | null>(null);

  const openAdd = () => {
    setEditingSubject(null);
    setName('');
    setDescription('');
    setColorId('indigo');
    setIconId('book');
    setErrorMsg('');
    setFormOpen(true);
  };

  const openEdit = (sub: Subject) => {
    setEditingSubject(sub);
    setName(sub.name);
    setDescription(sub.description);
    setColorId(sub.colorId);
    setIconId(sub.iconId);
    setErrorMsg('');
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setErrorMsg('نام درس را وارد کنید.');
      return;
    }
    if (editingSubject) {
      updateSubject(editingSubject.id, {
        name: trimmed,
        description: description.trim(),
        colorId,
        iconId,
      });
    } else {
      addSubject({
        name: trimmed,
        description: description.trim(),
        colorId,
        iconId,
      });
    }
    setFormOpen(false);
  };

  const filteredSubjects = useMemo(() => {
    const q = query.trim();
    if (!q) return data.subjects;
    return data.subjects.filter(
      (s) => s.name.includes(q) || s.description.includes(q)
    );
  }, [data.subjects, query]);

  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
            درس‌ها و سرفصل‌ها
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {toPersianDigits(data.subjects.length, pd)} درس ثبت‌شده
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          <span>درس جدید</span>
        </button>
      </div>

      {/* Search bar */}
      {data.subjects.length > 0 && (
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجوی نام درس یا توضیحات..."
            className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pr-10 pl-4 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      )}

      {/* List */}
      {filteredSubjects.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-6 h-6" />}
          title={query ? 'درسی با این عنوان پیدا نشد' : 'فهرست درس‌ها خالی است'}
          description={
            query
              ? 'عبارت جستجو را تغییر دهید یا یک درس جدید بسازید.'
              : 'درس‌های خود را اضافه کنید و برای هر کدام فصل‌ها و مباحث را ثبت نمایید.'
          }
          actionLabel="افزودن اولین درس"
          onAction={openAdd}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredSubjects.map((sub) => {
            const c = SUBJECT_COLORS[sub.colorId];
            const chaptersCount = data.chapters.filter((ch) => ch.subjectId === sub.id).length;
            const subTopics = data.topics.filter((t) => t.subjectId === sub.id);
            const completed = subTopics.filter((t) => t.status === 'completed').length;
            const inProgress = subTopics.filter((t) => t.status === 'in_progress').length;
            const pct =
              subTopics.length > 0
                ? Math.min(100, Math.round(((completed + inProgress * 0.4) / subTopics.length) * 100))
                : 0;
            const studyMinutes = data.sessions
              .filter((s) => s.subjectId === sub.id)
              .reduce((acc, s) => acc + s.durationMinutes, 0);

            return (
              <div
                key={sub.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-4 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => navigate({ name: 'subject-detail', subjectId: sub.id })}
                    className="flex items-start gap-3 text-right flex-1 min-w-0"
                  >
                    <div
                      className={`w-11 h-11 rounded-xl ${c.bgSoft} ${c.text} flex items-center justify-center shrink-0`}
                    >
                      <SubjectIcon iconId={sub.iconId} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                        {sub.name}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {toPersianDigits(chaptersCount, pd)} فصل · {toPersianDigits(subTopics.length, pd)} مبحث · {formatDurationFa(studyMinutes, pd)}
                      </p>
                      {sub.description && (
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-5">
                          {sub.description}
                        </p>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(sub)}
                      aria-label={`ویرایش ${sub.name}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(sub)}
                      aria-label={`حذف ${sub.name}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigate({ name: 'subject-detail', subjectId: sub.id })}
                  className="w-full text-right space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">پیشرفت مباحث</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                      {toPersianDigits(pct, pd)}٪
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      style={{ width: `${pct}%`, backgroundColor: c.hex }}
                      className="h-full rounded-full transition-all"
                    />
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Subject Sheet */}
      <ModalSheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingSubject ? 'ویرایش درس' : 'افزودن درس جدید'}
        footer={
          <>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[44px]"
            >
              انصراف
            </button>
            <button
              type="submit"
              form="subject-form"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold min-h-[44px]"
            >
              {editingSubject ? 'ذخیره تغییرات' : 'ایجاد درس'}
            </button>
          </>
        }
      >
        <form id="subject-form" onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 rounded-xl px-3 py-2">
              {errorMsg}
            </p>
          )}

          <div className="space-y-1.5">
            <label htmlFor="sub-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              نام درس
            </label>
            <input
              id="sub-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrorMsg('');
              }}
              placeholder="مثلاً فیزیک یازدهم"
              className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="sub-desc" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              توضیحات (اختیاری)
            </label>
            <textarea
              id="sub-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="سرفصل‌های اصلی یا هدف مطالعه این درس..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              رنگ اختصاصی
            </span>
            <div className="grid grid-cols-4 gap-2">
              {(Object.keys(SUBJECT_COLORS) as SubjectColorId[]).map((cid) => {
                const cm = SUBJECT_COLORS[cid];
                const selected = colorId === cid;
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => setColorId(cid)}
                    className={`h-11 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-medium transition-colors ${
                      selected
                        ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: cm.hex }}
                    />
                    <span className="truncate">{cm.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              آیکون درس
            </span>
            <div className="grid grid-cols-4 gap-2">
              {SUBJECT_ICONS.map((ic) => {
                const selected = iconId === ic.id;
                return (
                  <button
                    key={ic.id}
                    type="button"
                    onClick={() => setIconId(ic.id)}
                    className={`h-11 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-medium transition-colors ${
                      selected
                        ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <SubjectIcon iconId={ic.id} className="w-4 h-4 shrink-0" />
                    <span className="truncate">{ic.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </form>
      </ModalSheet>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteSubject(deleteTarget.id);
        }}
        title="حذف درس"
        description={`آیا از حذف «${deleteTarget?.name || ''}» مطمئن هستید؟ تمامی فصل‌ها، مباحث، آزمون‌ها، مرورها و جلسات مطالعه مربوط به این درس نیز حذف خواهند شد.`}
      />
    </div>
  );
};
