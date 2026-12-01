import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  FolderPlus,
  Play,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { DEFAULT_REVIEW_PRESETS, SUBJECT_COLORS } from '../../data/seedData';
import { useStudy } from '../../store/StudyContext';
import { Topic, TopicStatus } from '../../types/study';
import { formatDurationFa, formatJalaliShort, toPersianDigits } from '../../utils/jalali';
import { EmptyState } from '../common/EmptyState';
import { ConfirmDialog, ModalSheet } from '../common/ModalSheet';
import { SubjectIcon } from '../common/SubjectIcon';

interface SubjectDetailScreenProps {
  subjectId: string;
}

const STATUS_LABELS: Record<TopicStatus, string> = {
  not_started: 'شروع نشده',
  in_progress: 'در حال مطالعه',
  completed: 'تکمیل شده',
};

export const SubjectDetailScreen: React.FC<SubjectDetailScreenProps> = ({ subjectId }) => {
  const {
    data,
    goBack,
    navigate,
    addChapter,
    deleteChapter,
    addTopic,
    setTopicStatus,
    deleteTopic,
    startFocusForSubject,
    scheduleReview,
  } = useStudy();

  const pd = data.settings.usePersianDigits;
  const subject = data.subjects.find((s) => s.id === subjectId);

  const [chapterModalOpen, setChapterModalOpen] = useState(false);
  const [chapterTitle, setChapterTitle] = useState('');

  const [topicModalChapterId, setTopicModalChapterId] = useState<string | null>(null);
  const [topicTitle, setTopicTitle] = useState('');
  const [topicNotes, setTopicNotes] = useState('');

  const [reviewTopic, setReviewTopic] = useState<Topic | null>(null);
  const [customIntervalsText, setCustomIntervalsText] = useState('1, 3, 7, 14, 30');
  const [startToday, setStartToday] = useState(false);

  const [deleteChapterId, setDeleteChapterId] = useState<string | null>(null);
  const [deleteTopicItem, setDeleteTopicItem] = useState<Topic | null>(null);

  const chapters = useMemo(
    () =>
      data.chapters
        .filter((c) => c.subjectId === subjectId)
        .sort((a, b) => a.order - b.order),
    [data.chapters, subjectId]
  );

  const topics = useMemo(
    () => data.topics.filter((t) => t.subjectId === subjectId),
    [data.topics, subjectId]
  );

  const totalStudyMinutes = useMemo(
    () =>
      data.sessions
        .filter((s) => s.subjectId === subjectId)
        .reduce((sum, s) => sum + s.durationMinutes, 0),
    [data.sessions, subjectId]
  );

  const subjectExams = useMemo(
    () => data.exams.filter((e) => e.subjectId === subjectId && !e.completed),
    [data.exams, subjectId]
  );

  if (!subject) {
    return (
      <EmptyState
        icon={<Clock className="w-6 h-6" />}
        title="درس یافت نشد"
        description="ممکن است این درس حذف شده باشد."
        actionLabel="بازگشت به درس‌ها"
        onAction={() => navigate({ name: 'subjects' })}
      />
    );
  }

  const c = SUBJECT_COLORS[subject.colorId];
  const completedCount = topics.filter((t) => t.status === 'completed').length;
  const inProgressCount = topics.filter((t) => t.status === 'in_progress').length;
  const completionPct =
    topics.length > 0
      ? Math.min(100, Math.round(((completedCount + inProgressCount * 0.4) / topics.length) * 100))
      : 0;

  const handleAddChapter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chapterTitle.trim()) return;
    addChapter(subject.id, chapterTitle.trim());
    setChapterTitle('');
    setChapterModalOpen(false);
  };

  const handleAddTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicModalChapterId || !topicTitle.trim()) return;
    addTopic(subject.id, topicModalChapterId, topicTitle.trim(), topicNotes.trim() || undefined);
    setTopicTitle('');
    setTopicNotes('');
    setTopicModalChapterId(null);
  };

  const handleScheduleReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTopic) return;
    const parsed = customIntervalsText
      .split(/[،,\s]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);
    scheduleReview({
      topicId: reviewTopic.id,
      subjectId: subject.id,
      intervals: parsed.length > 0 ? parsed : [1, 3, 7, 14],
      startInDays: startToday ? 0 : undefined,
    });
    setReviewTopic(null);
  };

  const cycleTopicStatus = (topic: Topic) => {
    const order: TopicStatus[] = ['not_started', 'in_progress', 'completed'];
    const next = order[(order.indexOf(topic.status) + 1) % order.length];
    setTopicStatus(topic.id, next);
  };

  return (
    <div className="space-y-5">
      {/* Top breadcrumb back */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={goBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 min-h-[40px]"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت</span>
        </button>

        <button
          type="button"
          onClick={() => startFocusForSubject(subject.id)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs font-semibold transition-colors min-h-[40px]"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>شروع تمرکز این درس</span>
        </button>
      </div>

      {/* Subject Hero Summary Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex items-start gap-3.5">
          <div className={`w-12 h-12 rounded-2xl ${c.bgSoft} ${c.text} flex items-center justify-center shrink-0`}>
            <SubjectIcon iconId={subject.iconId} className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
              {subject.name}
            </h1>
            {subject.description && (
              <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-6">
                {subject.description}
              </p>
            )}
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              مجموع مطالعه: {formatDurationFa(totalStudyMinutes, pd)} · {toPersianDigits(completedCount, pd)} از {toPersianDigits(topics.length, pd)} مبحث تکمیل‌شده · {toPersianDigits(subjectExams.length, pd)} آزمون پیش‌رو
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">درصد پیشرفت کل درس</span>
            <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {toPersianDigits(completionPct, pd)}٪
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              style={{ width: `${completionPct}%`, backgroundColor: c.hex }}
              className="h-full rounded-full transition-all"
            />
          </div>
        </div>

        {subjectExams.length > 0 && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-300">
            {subjectExams.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => navigate({ name: 'exam-detail', examId: ex.id })}
                className="hover:text-indigo-600 dark:hover:text-indigo-400 underline underline-offset-4"
              >
                {ex.title} ({formatJalaliShort(ex.date, pd)})
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Chapters & Topic Management Header */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
          فصل‌ها و مباحث
        </h2>
        <button
          type="button"
          onClick={() => setChapterModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors min-h-[40px]"
        >
          <FolderPlus className="w-4 h-4" />
          <span>افزودن فصل</span>
        </button>
      </div>

      {/* Chapters List */}
      {chapters.length === 0 ? (
        <EmptyState
          icon={<FolderPlus className="w-6 h-6" />}
          title="هنوز فصلی تعریف نشده است"
          description="فصل‌های کتاب یا سرفصل‌های درسی را بسازید و مباحث هر فصل را ثبت کنید."
          actionLabel="افزودن اولین فصل"
          onAction={() => setChapterModalOpen(true)}
        />
      ) : (
        <div className="space-y-4">
          {chapters.map((chapter) => {
            const chapterTopics = topics.filter((t) => t.chapterId === chapter.id);
            const chDone = chapterTopics.filter((t) => t.status === 'completed').length;

            return (
              <div
                key={chapter.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
              >
                <div className="px-4 py-3.5 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {chapter.title}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {toPersianDigits(chDone, pd)} از {toPersianDigits(chapterTopics.length, pd)} مبحث تکمیل‌شده
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setTopicModalChapterId(chapter.id)}
                      className="inline-flex items-center gap-1 rounded-xl bg-indigo-600/10 dark:bg-indigo-400/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-600/20 px-3 py-1.5 text-xs font-semibold min-h-[38px]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>مبحث</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteChapterId(chapter.id)}
                      aria-label={`حذف ${chapter.title}`}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {chapterTopics.length === 0 ? (
                  <div className="px-4 py-5 text-center text-xs text-slate-500 dark:text-slate-400">
                    این فصل هنوز مبحثی ندارد.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {chapterTopics.map((topic) => (
                      <div
                        key={topic.id}
                        className="px-4 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5"
                      >
                        <button
                          type="button"
                          onClick={() => cycleTopicStatus(topic)}
                          className="flex items-center gap-3 text-right flex-1 min-w-[200px] min-h-[44px]"
                        >
                          {topic.status === 'completed' ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          ) : topic.status === 'in_progress' ? (
                            <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                          ) : (
                            <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-medium ${
                                topic.status === 'completed'
                                  ? 'text-slate-500 dark:text-slate-400 line-through'
                                  : 'text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              {topic.title}
                            </p>
                            <p
                              className={`text-[11px] font-medium ${
                                topic.status === 'completed'
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : topic.status === 'in_progress'
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-slate-400 dark:text-slate-500'
                              }`}
                            >
                              {STATUS_LABELS[topic.status]}
                            </p>
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <select
                            aria-label={`وضعیت ${topic.title}`}
                            value={topic.status}
                            onChange={(e) => setTopicStatus(topic.id, e.target.value as TopicStatus)}
                            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-xs text-slate-700 dark:text-slate-200"
                          >
                            <option value="not_started">شروع نشده</option>
                            <option value="in_progress">در حال مطالعه</option>
                            <option value="completed">تکمیل شده</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => startFocusForSubject(subject.id, topic.id)}
                            title="شروع تمرکز برای این مبحث"
                            aria-label="شروع تمرکز"
                            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                          >
                            <Play className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setReviewTopic(topic)}
                            title="زمان‌بندی مرور"
                            aria-label="زمان‌بندی مرور"
                            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-violet-600 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/40"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteTopicItem(topic)}
                            aria-label={`حذف ${topic.title}`}
                            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add Chapter Modal */}
      <ModalSheet
        open={chapterModalOpen}
        onClose={() => setChapterModalOpen(false)}
        title="افزودن فصل جدید"
        footer={
          <>
            <button
              type="button"
              onClick={() => setChapterModalOpen(false)}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 min-h-[44px]"
            >
              انصراف
            </button>
            <button
              type="submit"
              form="add-chapter-form"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold min-h-[44px]"
            >
              افزودن
            </button>
          </>
        }
      >
        <form id="add-chapter-form" onSubmit={handleAddChapter} className="space-y-3">
          <label htmlFor="ch-title" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            عنوان فصل
          </label>
          <input
            id="ch-title"
            type="text"
            required
            value={chapterTitle}
            onChange={(e) => setChapterTitle(e.target.value)}
            placeholder="مثلاً فصل ۴: کاربردهای انتگرال"
            className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </form>
      </ModalSheet>

      {/* Add Topic Modal */}
      <ModalSheet
        open={!!topicModalChapterId}
        onClose={() => setTopicModalChapterId(null)}
        title="افزودن مبحث جدید"
        footer={
          <>
            <button
              type="button"
              onClick={() => setTopicModalChapterId(null)}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 min-h-[44px]"
            >
              انصراف
            </button>
            <button
              type="submit"
              form="add-topic-form"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold min-h-[44px]"
            >
              ثبت مبحث
            </button>
          </>
        }
      >
        <form id="add-topic-form" onSubmit={handleAddTopic} className="space-y-3">
          <div>
            <label htmlFor="top-title" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              عنوان مبحث
            </label>
            <input
              id="top-title"
              type="text"
              required
              value={topicTitle}
              onChange={(e) => setTopicTitle(e.target.value)}
              placeholder="مثلاً انتگرال جزء به جزء"
              className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label htmlFor="top-note" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              یادداشت کوتاه (اختیاری)
            </label>
            <input
              id="top-note"
              type="text"
              value={topicNotes}
              onChange={(e) => setTopicNotes(e.target.value)}
              placeholder="نکته مهم یا صفحه کتاب..."
              className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </form>
      </ModalSheet>

      {/* Schedule Review Modal */}
      <ModalSheet
        open={!!reviewTopic}
        onClose={() => setReviewTopic(null)}
        title={`زمان‌بندی مرور: ${reviewTopic?.title || ''}`}
        footer={
          <>
            <button
              type="button"
              onClick={() => setReviewTopic(null)}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 min-h-[44px]"
            >
              انصراف
            </button>
            <button
              type="submit"
              form="schedule-review-form"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold min-h-[44px]"
            >
              ثبت برنامه مرور
            </button>
          </>
        }
      >
        <form id="schedule-review-form" onSubmit={handleScheduleReview} className="space-y-4">
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              الگوهای آماده فاصله مرور (روز)
            </span>
            <div className="space-y-2">
              {DEFAULT_REVIEW_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setCustomIntervalsText(preset.intervals.join(', '))}
                  className="w-full text-right px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-500 text-xs font-medium text-slate-700 dark:text-slate-200 min-h-[44px]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="rev-intervals" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              فواصل دلخواه (به روز، با کاما جدا کنید)
            </label>
            <input
              id="rev-intervals"
              type="text"
              dir="ltr"
              value={customIntervalsText}
              onChange={(e) => setCustomIntervalsText(e.target.value)}
              className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-left text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer min-h-[36px]">
            <input
              type="checkbox"
              checked={startToday}
              onChange={(e) => setStartToday(e.target.checked)}
              className="w-4 h-4 rounded accent-indigo-600"
            />
            <span>اولین مرور همین امروز در یادآورها نمایش داده شود</span>
          </label>
        </form>
      </ModalSheet>

      <ConfirmDialog
        open={!!deleteChapterId}
        onClose={() => setDeleteChapterId(null)}
        onConfirm={() => {
          if (deleteChapterId) deleteChapter(deleteChapterId);
        }}
        title="حذف فصل"
        description="آیا از حذف این فصل و تمام مباحث داخل آن مطمئن هستید؟"
      />

      <ConfirmDialog
        open={!!deleteTopicItem}
        onClose={() => setDeleteTopicItem(null)}
        onConfirm={() => {
          if (deleteTopicItem) deleteTopic(deleteTopicItem.id);
        }}
        title="حذف مبحث"
        description={`آیا از حذف مبحث «${deleteTopicItem?.title || ''}» مطمئن هستید؟`}
      />
    </div>
  );
};
