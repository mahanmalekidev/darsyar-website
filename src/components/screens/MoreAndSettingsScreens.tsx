import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Bell,
  Calendar,
  CalendarClock,
  ChevronLeft,
  DatabaseBackup,
  Download,
  History,
  LayoutGrid,
  Monitor,
  Moon,
  Palette,
  RefreshCw,
  RotateCcw,
  Settings,
  Sun,
  Upload,
} from 'lucide-react';
import { useStudy } from '../../store/StudyContext';
import { ThemeMode } from '../../types/study';
import { BackupValidationResult, exportBackupFile, validateBackupJson } from '../../utils/backup';
import { toPersianDigits } from '../../utils/jalali';
import { requestNotificationPermission, sendLocalNotification } from '../../utils/soundAndNotify';
import { ConfirmDialog } from '../common/ModalSheet';
import { PWAInstallButton } from '../common/PWAInstallBanner';

// 5th Tab: More Hub
export const MoreHubScreen: React.FC = () => {
  const { data, navigate } = useStudy();
  const pd = data.settings.usePersianDigits;

  const pendingReviewsCount = data.reviews.filter((r) => r.status === 'active').length;
  const upcomingExamsCount = data.exams.filter((e) => !e.completed).length;

  const studyModules = [
    {
      title: 'آزمون‌ها و امتحانات',
      subtitle: `${toPersianDigits(upcomingExamsCount, pd)} آزمون پیش‌رو و روزشمار`,
      icon: <CalendarClock className="w-5 h-5" />,
      color: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10',
      onClick: () => navigate({ name: 'exams' }),
    },
    {
      title: 'مرکز مرور فاصله‌دار',
      subtitle: `${toPersianDigits(pendingReviewsCount, pd)} برنامه مرور فعال`,
      icon: <RefreshCw className="w-5 h-5" />,
      color: 'text-violet-600 dark:text-violet-400 bg-violet-500/10',
      onClick: () => navigate({ name: 'reviews' }),
    },
    {
      title: 'آمار و عملکرد مطالعه',
      subtitle: 'نمودارهای هفتگی و سهم هر درس',
      icon: <BarChart3 className="w-5 h-5" />,
      color: 'text-blue-600 dark:text-blue-400 bg-blue-500/10',
      onClick: () => navigate({ name: 'statistics' }),
    },
    {
      title: 'تقویم جلالی',
      subtitle: 'نمایش ماهانه آزمون‌ها، مرورها و کارها',
      icon: <Calendar className="w-5 h-5" />,
      color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10',
      onClick: () => navigate({ name: 'calendar' }),
    },
    {
      title: 'تاریخچه جلسات مطالعه',
      subtitle: `${toPersianDigits(data.sessions.length, pd)} جلسه ثبت‌شده`,
      icon: <History className="w-5 h-5" />,
      color: 'text-amber-600 dark:text-amber-400 bg-amber-500/10',
      onClick: () => navigate({ name: 'study-history' }),
    },
    {
      title: 'ویجت‌های صفحه اصلی',
      subtitle: 'پیش‌نمایش ویجت‌های اندروید',
      icon: <LayoutGrid className="w-5 h-5" />,
      color: 'text-teal-600 dark:text-teal-400 bg-teal-500/10',
      onClick: () => navigate({ name: 'widgets' }),
    },
  ];

  const settingsModules = [
    {
      title: 'تنظیمات اعلان‌ها و یادآورها',
      icon: <Bell className="w-5 h-5" />,
      onClick: () => navigate({ name: 'settings-notifications' }),
    },
    {
      title: 'تنظیمات ظاهر و تم',
      icon: <Palette className="w-5 h-5" />,
      onClick: () => navigate({ name: 'settings-appearance' }),
    },
    {
      title: 'پشتیبان‌گیری و بازیابی محلی',
      icon: <DatabaseBackup className="w-5 h-5" />,
      onClick: () => navigate({ name: 'settings-backup' }),
    },
    {
      title: 'تنظیمات عمومی',
      icon: <Settings className="w-5 h-5" />,
      onClick: () => navigate({ name: 'settings-general' }),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
          امکانات و تنظیمات
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          دسترسی کامل به ابزارهای مطالعاتی، آمار، تقویم و پشتیبان‌گیری
        </p>
      </div>

      <PWAInstallButton variant="card" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {studyModules.map((item) => (
          <button
            key={item.title}
            type="button"
            onClick={item.onClick}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3 text-right hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors min-h-[72px]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.color}`}>
                {item.icon}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                  {item.title}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {item.subtitle}
                </p>
              </div>
            </div>
            <ChevronLeft className="w-4 h-4 text-slate-400 shrink-0" />
          </button>
        ))}
      </div>

      <div className="space-y-2">
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">تنظیمات</h2>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          {settingsModules.map((item) => (
            <button
              key={item.title}
              type="button"
              onClick={item.onClick}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-right hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors min-h-[56px]"
            >
              <div className="flex items-center gap-3">
                <span className="text-slate-500 dark:text-slate-400">{item.icon}</span>
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {item.title}
                </span>
              </div>
              <ChevronLeft className="w-4 h-4 text-slate-400" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

// Screen 19: Notification Settings
export const NotificationSettingsScreen: React.FC = () => {
  const { data, goBack, updateNotificationSettings, showToast } = useStudy();
  const notif = data.settings.notifications;
  const pd = data.settings.usePersianDigits;
  const [permStatus, setPermStatus] = useState<string>(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );

  const handleTestNotification = async () => {
    const res = await requestNotificationPermission();
    setPermStatus(res);
    if (res === 'granted') {
      sendLocalNotification('یادآور آزمایشی دانش‌یار', 'اعلان‌های محلی برنامه به درستی فعال هستند.');
      showToast('اعلان آزمایشی ارسال شد.', 'success');
    } else if (res === 'denied') {
      showToast('دسترسی اعلان در مرورگر مسدود شده است.', 'warning');
    } else {
      showToast('پشتیبانی از اعلان مرورگر در دسترس نیست.', 'info');
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={goBack}
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="بازگشت"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
        <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
          تنظیمات اعلان‌ها و یادآورها
        </h1>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
        <label className="p-4 flex items-center justify-between gap-3 cursor-pointer min-h-[64px]">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">یادآور آزمون‌های پیش‌رو</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">اطلاع‌رسانی پیش از تاریخ برگزاری آزمون</p>
          </div>
          <input
            type="checkbox"
            checked={notif.examsEnabled}
            onChange={(e) => updateNotificationSettings({ examsEnabled: e.target.checked })}
            className="w-5 h-5 accent-indigo-600 rounded"
          />
        </label>

        {notif.examsEnabled && (
          <div className="p-4 flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              زمان یادآوری پیش از آزمون
            </span>
            <select
              value={notif.examDaysBefore}
              onChange={(e) => updateNotificationSettings({ examDaysBefore: Number(e.target.value) })}
              className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
            >
              {[1, 2, 3, 5, 7].map((d) => (
                <option key={d} value={d}>
                  {toPersianDigits(d, pd)} روز قبل
                </option>
              ))}
            </select>
          </div>
        )}

        <label className="p-4 flex items-center justify-between gap-3 cursor-pointer min-h-[64px]">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">یادآور مرور مباحث</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">اعلان هنگام رسیدن موعد مرور فاصله‌دار</p>
          </div>
          <input
            type="checkbox"
            checked={notif.reviewsEnabled}
            onChange={(e) => updateNotificationSettings({ reviewsEnabled: e.target.checked })}
            className="w-5 h-5 accent-indigo-600 rounded"
          />
        </label>

        <label className="p-4 flex items-center justify-between gap-3 cursor-pointer min-h-[64px]">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">یادآور مهلت کارها و تکالیف</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">یادآوری در روز سررسید کارهای انجام‌نشده</p>
          </div>
          <input
            type="checkbox"
            checked={notif.tasksEnabled}
            onChange={(e) => updateNotificationSettings({ tasksEnabled: e.target.checked })}
            className="w-5 h-5 accent-indigo-600 rounded"
          />
        </label>

        <label className="p-4 flex items-center justify-between gap-3 cursor-pointer min-h-[64px]">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">یادآور روزانه جلسه مطالعه</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">ارسال یادآور در ساعت مشخص هر روز</p>
          </div>
          <input
            type="checkbox"
            checked={notif.studyReminderEnabled}
            onChange={(e) => updateNotificationSettings({ studyReminderEnabled: e.target.checked })}
            className="w-5 h-5 accent-indigo-600 rounded"
          />
        </label>

        {notif.studyReminderEnabled && (
          <div className="p-4 flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              ساعت یادآور روزانه
            </span>
            <input
              type="time"
              value={notif.studyReminderTime}
              onChange={(e) => updateNotificationSettings({ studyReminderTime: e.target.value })}
              className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
            />
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            وضعیت مجوز اعلان سیستم:{' '}
            {permStatus === 'granted' ? 'فعال' : permStatus === 'denied' ? 'مسدود' : 'در انتظار اجازه'}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            برای دریافت اعلان پایان تایمر تمرکز، مجوز را تایید کنید.
          </p>
        </div>
        <button
          type="button"
          onClick={handleTestNotification}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold min-h-[42px]"
        >
          تست اعلان محلی
        </button>
      </div>
    </div>
  );
};

// Screen 20: Appearance Settings
export const AppearanceSettingsScreen: React.FC = () => {
  const { data, goBack, updateSettings } = useStudy();
  const themes: { id: ThemeMode; label: string; desc: string; icon: React.ReactNode }[] = [
    { id: 'light', label: 'حالت روشن', desc: 'پس‌زمینه سفید و خنثی مناسب مطالعه روزانه', icon: <Sun className="w-5 h-5" /> },
    { id: 'dark', label: 'حالت تیره', desc: 'سطوح ذغالی و سرمه‌ای تیره مناسب شب', icon: <Moon className="w-5 h-5" /> },
    { id: 'system', label: 'هماهنگ با سیستم', desc: 'تنظیم خودکار بر اساس ظاهر دستگاه', icon: <Monitor className="w-5 h-5" /> },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={goBack}
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="بازگشت"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
        <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
          تنظیمات ظاهر
        </h1>
      </div>

      <div className="space-y-3">
        {themes.map((t) => {
          const active = data.settings.themeMode === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => updateSettings({ themeMode: t.id })}
              className={`w-full rounded-2xl border p-4 flex items-center justify-between gap-3 text-right transition-colors ${
                active
                  ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/35'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${active ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}>
                  {t.icon}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{t.label}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t.desc}</p>
                </div>
              </div>
              <span className={`text-xs font-semibold ${active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}`}>
                {active ? 'فعال' : 'انتخاب'}
              </span>
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <label className="flex items-center justify-between gap-3 cursor-pointer min-h-[44px]">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">نمایش اعداد فارسی</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              تبدیل ارقام آمار و تقویم به فرمت فارسی (۱۲۳ در برابر 123)
            </p>
          </div>
          <input
            type="checkbox"
            checked={data.settings.usePersianDigits}
            onChange={(e) => updateSettings({ usePersianDigits: e.target.checked })}
            className="w-5 h-5 accent-indigo-600 rounded"
          />
        </label>
      </div>
    </div>
  );
};

// Screen 21: Backup & Restore
export const BackupRestoreScreen: React.FC = () => {
  const { data, goBack, restoreBackupData, resetToSampleData, clearAllData, showToast } = useStudy();
  const pd = data.settings.usePersianDigits;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [validation, setValidation] = useState<BackupValidationResult | null>(null);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'sample' | 'clear' | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = validateBackupJson(text);
      setValidation(result);
      if (!result.valid) {
        showToast(result.error || 'فایل پشتیبان معتبر نیست.', 'error');
      }
    } catch {
      setValidation({ valid: false, error: 'خواندن فایل با خطا مواجه شد.' });
    }
    e.target.value = '';
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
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
            پشتیبان‌گیری و بازیابی محلی
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            تمامی داده‌ها به‌صورت آفلاین روی دستگاه شما نگهداری می‌شوند.
          </p>
        </div>
      </div>

      {/* Export */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          خروجی گرفتن از داده‌ها
        </h2>
        <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">
          تمامی درس‌ها، مباحث، جلسات مطالعه، تکالیف، آزمون‌ها، مرورها و تنظیمات در یک فایل JSON استاندارد ذخیره می‌شوند.
        </p>
        <button
          type="button"
          onClick={() => {
            exportBackupFile(data);
            showToast('فایل پشتیبان دانلود شد.', 'success');
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 text-xs sm:text-sm font-semibold min-h-[44px]"
        >
          <Download className="w-4 h-4" />
          <span>ایجاد و دانلود فایل پشتیبان</span>
        </button>
      </div>

      {/* Import & Validate */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          بازیابی از فایل پشتیبان
        </h2>
        <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">
          فایل پشتیبان قبل از اعمال بررسی و اعتبارسنجی می‌شود تا از آسیب به اطلاعات جلوگیری گردد.
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 px-5 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 min-h-[44px]"
        >
          <Upload className="w-4 h-4" />
          <span>انتخاب فایل پشتیبان (.json)</span>
        </button>

        {validation && !validation.valid && (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 p-3 text-xs text-rose-700 dark:text-rose-300">
            {validation.error}
          </div>
        )}

        {validation && validation.valid && validation.summary && (
          <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 p-4 space-y-3">
            <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
              فایل پشتیبان معتبر است و آماده بازیابی می‌باشد:
            </p>
            <p className="text-xs text-slate-700 dark:text-slate-300 tabular-nums">
              {toPersianDigits(validation.summary.subjectsCount, pd)} درس · {toPersianDigits(validation.summary.topicsCount, pd)} مبحث · {toPersianDigits(validation.summary.sessionsCount, pd)} جلسه مطالعه · {toPersianDigits(validation.summary.tasksCount, pd)} کار · {toPersianDigits(validation.summary.examsCount, pd)} آزمون
            </p>
            <button
              type="button"
              onClick={() => setConfirmRestore(true)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold min-h-[42px]"
            >
              تایید و بازیابی داده‌ها
            </button>
          </div>
        )}
      </div>

      {/* Data Reset */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          بازنشانی داده‌ها
        </h2>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setConfirmAction('sample')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[42px]"
          >
            <RotateCcw className="w-4 h-4" />
            <span>بارگذاری مجدد داده‌های نمونه</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmAction('clear')}
            className="rounded-xl border border-rose-200 dark:border-rose-900 px-4 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 min-h-[42px]"
          >
            پاک‌سازی کامل داده‌ها
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmRestore}
        onClose={() => setConfirmRestore(false)}
        onConfirm={() => {
          if (validation?.data) {
            restoreBackupData(validation.data);
            setValidation(null);
          }
        }}
        title="بازیابی اطلاعات"
        description="با بازیابی این فایل، داده‌های فعلی برنامه جایگزین خواهند شد. آیا ادامه می‌دهید؟"
        confirmLabel="بله، بازیابی شود"
        danger={false}
      />

      <ConfirmDialog
        open={confirmAction !== null}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => {
          if (confirmAction === 'sample') resetToSampleData();
          if (confirmAction === 'clear') clearAllData();
        }}
        title={confirmAction === 'sample' ? 'بازگردانی داده‌های نمونه' : 'پاک‌سازی تمامی داده‌ها'}
        description={
          confirmAction === 'sample'
            ? 'اطلاعات فعلی با داده‌های نمونه اولیه جایگزین می‌شوند.'
            : 'تمامی درس‌ها، جلسات مطالعه، کارها و آزمون‌ها حذف خواهند شد و قابل بازگشت نیستند.'
        }
        confirmLabel="تایید"
        danger={confirmAction === 'clear'}
      />
    </div>
  );
};

// Screen 22: General Settings
export const GeneralSettingsScreen: React.FC = () => {
  const { data, goBack, updateSettings, reopenOnboarding, showToast } = useStudy();
  const [name, setName] = useState(data.settings.studentName);
  const [goal, setGoal] = useState(data.settings.studyGoalDailyMinutes);
  const [focusMin, setFocusMin] = useState(data.settings.defaultFocusMinutes);
  const [shortMin, setShortMin] = useState(data.settings.defaultShortBreakMinutes);
  const [longMin, setLongMin] = useState(data.settings.defaultLongBreakMinutes);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      studentName: name.trim() || 'دانش‌آموز',
      studyGoalDailyMinutes: Math.max(30, Math.min(720, Number(goal) || 180)),
      defaultFocusMinutes: Math.max(5, Math.min(180, Number(focusMin) || 25)),
      defaultShortBreakMinutes: Math.max(1, Math.min(45, Number(shortMin) || 5)),
      defaultLongBreakMinutes: Math.max(5, Math.min(60, Number(longMin) || 15)),
    });
    showToast('تنظیمات عمومی ذخیره شد.', 'success');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={goBack}
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="بازگشت"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
        <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
          تنظیمات عمومی
        </h1>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <div className="space-y-1.5">
          <label htmlFor="gen-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            نام کاربر
          </label>
          <input
            id="gen-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="gen-goal" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              هدف مطالعه روزانه (دقیقه)
            </label>
            <input
              id="gen-goal"
              type="number"
              min={30}
              max={720}
              value={goal}
              onChange={(e) => setGoal(Number(e.target.value))}
              className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="gen-focus" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              مدت پیش‌فرض تمرکز (دقیقه)
            </label>
            <input
              id="gen-focus"
              type="number"
              min={5}
              max={180}
              value={focusMin}
              onChange={(e) => setFocusMin(Number(e.target.value))}
              className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="gen-short" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              استراحت کوتاه پیش‌فرض (دقیقه)
            </label>
            <input
              id="gen-short"
              type="number"
              min={1}
              max={45}
              value={shortMin}
              onChange={(e) => setShortMin(Number(e.target.value))}
              className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="gen-long" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              استراحت بلند پیش‌فرض (دقیقه)
            </label>
            <input
              id="gen-long"
              type="number"
              min={5}
              max={60}
              value={longMin}
              onChange={(e) => setLongMin(Number(e.target.value))}
              className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm"
            />
          </div>
        </div>

        <label className="flex items-center justify-between gap-3 pt-2 cursor-pointer min-h-[40px]">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            پخش صدای ملایم هنگام پایان تایمر
          </span>
          <input
            type="checkbox"
            checked={data.settings.soundEnabled}
            onChange={(e) => updateSettings({ soundEnabled: e.target.checked })}
            className="w-5 h-5 accent-indigo-600 rounded"
          />
        </label>

        <div className="pt-2 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={reopenOnboarding}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline min-h-[40px]"
          >
            نمایش دوباره راهنمای شروع
          </button>

          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold min-h-[44px]"
          >
            ذخیره تنظیمات
          </button>
        </div>
      </form>
    </div>
  );
};
